import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';

const SECRET_FILE_PATH = path.join(os.tmpdir(), '.alfaname-captcha-secret');
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days so humans verify once
const MIN_SOLVE_TIME_MS = 450;
const POW_PREFIX = '000'; // Lightweight browser PoW (~4k SHA-256 ops avg, <200ms)
const MAX_SPENT_CHALLENGES = 10000;
const MAX_RATE_BUCKETS = 10000;
const HUMAN_COOKIE_NAME = 'nf_human';

function loadOrCreateFallbackSecret(): Buffer {
  try {
    if (fs.existsSync(SECRET_FILE_PATH)) {
      const existing = fs.readFileSync(SECRET_FILE_PATH, 'utf8').trim();
      if (/^[a-f0-9]{64}$/i.test(existing)) {
        return Buffer.from(existing, 'hex');
      }
    }
    const generated = crypto.randomBytes(32);
    fs.writeFileSync(SECRET_FILE_PATH, generated.toString('hex'), {
      encoding: 'utf8',
      mode: 0o600,
    });
    return generated;
  } catch {
    return crypto.randomBytes(32);
  }
}

const FALLBACK_SECRET = loadOrCreateFallbackSecret();

interface ChallengePayload {
  id: string;
  p: string; // required SHA-256 hex prefix
  iat: number;
  exp: number;
  typ: 'cap';
}

interface HumanSessionPayload {
  sid: string;
  iat: number;
  exp: number;
  typ: 'hum';
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const spentChallenges = new Map<string, number>();
const rateBuckets = new Map<string, RateBucket>();

function getSigningKey(): Buffer {
  const configured = process.env.CAPTCHA_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return crypto.createHash('sha256').update(configured).digest();
  }
  return FALLBACK_SECRET;
}

function hmacSign(data: string): string {
  return crypto.createHmac('sha256', getSigningKey()).update(data).digest('base64url');
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function encodeSignedToken(payload: ChallengePayload | HumanSessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = hmacSign(body);
  return `${body}.${sig}`;
}

function decodeSignedToken<T extends ChallengePayload | HumanSessionPayload>(
  token: string | undefined | null,
  expectedType: T['typ'],
): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = hmacSign(body);
  if (!safeEqualString(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
    if (!parsed || parsed.typ !== expectedType) return null;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function pruneSpentChallenges(now: number): void {
  for (const [id, exp] of spentChallenges) {
    if (exp <= now) spentChallenges.delete(id);
  }
  if (spentChallenges.size > MAX_SPENT_CHALLENGES) {
    const excess = spentChallenges.size - MAX_SPENT_CHALLENGES;
    let removed = 0;
    for (const id of spentChallenges.keys()) {
      spentChallenges.delete(id);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

function getClientIp(req: Request): string {
  return (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 80);
}

export function checkCaptchaRateLimit(
  bucketName: string,
  req: Request,
  limit: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  if (rateBuckets.size > MAX_RATE_BUCKETS) {
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
    if (rateBuckets.size > MAX_RATE_BUCKETS) {
      rateBuckets.clear();
    }
  }
  const key = `${bucketName}:${getClientIp(req)}`;
  const current = rateBuckets.get(key);
  if (!current || current.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) {
    return false;
  }
  current.count += 1;
  return true;
}

export function createCaptchaChallenge(): {
  challengeToken: string;
  challengeId: string;
  prefix: string;
  expiresInSeconds: number;
} {
  const now = Date.now();
  const id = crypto.randomBytes(12).toString('base64url');
  const payload: ChallengePayload = {
    id,
    p: POW_PREFIX,
    iat: now,
    exp: now + CHALLENGE_TTL_MS,
    typ: 'cap',
  };

  return {
    challengeToken: encodeSignedToken(payload),
    challengeId: id,
    prefix: POW_PREFIX,
    expiresInSeconds: Math.floor(CHALLENGE_TTL_MS / 1000),
  };
}

export function verifyCaptchaAnswer(params: {
  challengeToken: string;
  nonce: string;
  interacted: boolean;
  honeypot?: string;
}): { ok: true; sessionToken: string } | { ok: false; reason: string } {
  const now = Date.now();
  pruneSpentChallenges(now);

  // Silent rejection for bots filling the hidden honeypot field
  if (params.honeypot && params.honeypot.trim().length > 0) {
    return { ok: false, reason: 'Verification failed. Please try clicking again.' };
  }

  if (!params.interacted) {
    return { ok: false, reason: 'Please click the checkbox to verify you are human.' };
  }

  const payload = decodeSignedToken<ChallengePayload>(params.challengeToken, 'cap');
  if (!payload) {
    return { ok: false, reason: 'Verification expired. Please click again.' };
  }

  if (spentChallenges.has(payload.id)) {
    return { ok: false, reason: 'This check was already used. Please click again.' };
  }

  // Mark single-use immediately to prevent replay attacks
  spentChallenges.set(payload.id, payload.exp);

  // Ensure realistic minimum delay since challenge issued
  if (now - payload.iat < MIN_SOLVE_TIME_MS) {
    return { ok: false, reason: 'Please try clicking the checkbox again.' };
  }

  // Verify lightweight SHA-256 proof-of-work
  const cleanNonce = params.nonce.trim();
  if (!/^\d{1,12}$/.test(cleanNonce)) {
    return { ok: false, reason: 'Verification proof invalid. Please try again.' };
  }
  const digest = crypto
    .createHash('sha256')
    .update(`${payload.id}:${cleanNonce}`)
    .digest('hex');
  if (!digest.startsWith(payload.p)) {
    return { ok: false, reason: 'Verification failed. Please try clicking again.' };
  }

  const sessionPayload: HumanSessionPayload = {
    sid: crypto.randomBytes(16).toString('base64url'),
    iat: now,
    exp: now + SESSION_TTL_MS,
    typ: 'hum',
  };

  return {
    ok: true,
    sessionToken: encodeSignedToken(sessionPayload),
  };
}

export function verifyHumanToken(token: string | undefined | null): boolean {
  return decodeSignedToken<HumanSessionPayload>(token, 'hum') !== null;
}

function parseCookieHeader(header: string | undefined, name: string): string | null {
  if (!header) return null;
  const pairs = header.split(';');
  for (const part of pairs) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

function isRequestHttps(req: Request): boolean {
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') {
    return true;
  }
  return Boolean(req.secure);
}

export function setHumanSessionCookie(req: Request, res: Response, token: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${HUMAN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
  ];
  const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  const fetchDest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
  const isCrossSiteContext = fetchSite === 'cross-site' || fetchDest === 'iframe';

  if (isRequestHttps(req)) {
    if (isCrossSiteContext) {
      parts.push('Secure', 'SameSite=None', 'Partitioned');
    } else {
      parts.push('Secure', 'SameSite=Lax');
    }
  } else {
    parts.push('SameSite=Lax');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function extractTokenSource(req: Request): { token: string | null; viaCookie: boolean } {
  const customHeader = req.headers['x-human-token'];
  if (typeof customHeader === 'string' && customHeader.trim()) {
    return { token: customHeader.trim(), viaCookie: false };
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return { token: authHeader.slice(7).trim(), viaCookie: false };
  }
  const cookieToken = parseCookieHeader(req.headers.cookie, HUMAN_COOKIE_NAME);
  if (cookieToken) {
    return { token: cookieToken, viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

function passesSameOriginCheck(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '')
    .toString()
    .split(',')[0]
    .trim();
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function isRequestHumanVerified(req: Request): boolean {
  const { token } = extractTokenSource(req);
  return verifyHumanToken(token);
}

export function requireHumanVerification(req: Request, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractTokenSource(req);
  if (!verifyHumanToken(token)) {
    res.status(403).json({
      error: 'Please complete the human verification check to continue.',
      code: 'CAPTCHA_REQUIRED',
    });
    return;
  }
  if (
    viaCookie &&
    (req.method === 'POST' ||
      req.method === 'PUT' ||
      req.method === 'PATCH' ||
      req.method === 'DELETE') &&
    !passesSameOriginCheck(req)
  ) {
    res.status(403).json({
      error: 'Request origin could not be verified.',
      code: 'ORIGIN_REJECTED',
    });
    return;
  }
  next();
}
