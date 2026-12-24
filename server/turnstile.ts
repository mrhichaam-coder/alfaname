import type { Request } from 'express';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 8000;
const MAX_TOKEN_LENGTH = 2048;

export interface TurnstileSiteverifyResponse {
  success: boolean;
  challenge_ts?: string;
  hostname?: string;
  'error-codes'?: string[];
  action?: string;
  cdata?: string;
}

export type TurnstileVerifyResult =
  | { ok: true }
  | { ok: false; status: 400 | 403 | 503; error: string; errorCodes?: string[] };

export function extractRemoteIp(req: Pick<Request, 'headers' | 'ip' | 'socket'>): string | undefined {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp && firstIp.length <= 64) return firstIp;
  } else if (Array.isArray(forwarded) && forwarded.length > 0) {
    const firstIp = String(forwarded[0]).split(',')[0]?.trim();
    if (firstIp && firstIp.length <= 64) return firstIp;
  }
  const fallback = req.ip || req.socket?.remoteAddress;
  if (typeof fallback === 'string' && fallback.trim().length > 0 && fallback.length <= 64) {
    return fallback.trim();
  }
  return undefined;
}

export async function verifyTurnstileToken(params: {
  token: unknown;
  remoteIp?: string;
  secretKey?: string;
  fetchImpl?: typeof fetch;
}): Promise<TurnstileVerifyResult> {
  const secret = (params.secretKey ?? process.env.TURNSTILE_SECRET_KEY ?? '').trim();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: 'Security verification is not configured on the server.',
    };
  }

  const rawToken = typeof params.token === 'string' ? params.token.trim() : '';
  if (!rawToken || rawToken.length > MAX_TOKEN_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: 'Please complete the Turnstile verification check before generating domains.',
    };
  }

  const formBody = new URLSearchParams({
    secret,
    response: rawToken,
  });
  if (params.remoteIp) {
    formBody.set('remoteip', params.remoteIp);
  }

  const fetchFn = params.fetchImpl ?? fetch;
  try {
    const res = await fetchFn(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formBody.toString(),
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    });

    if (!res.ok) {
      return {
        ok: false,
        status: 403,
        error: 'Security verification could not be completed. Please retry the check.',
      };
    }

    const data = (await res.json()) as Partial<TurnstileSiteverifyResponse> | null;
    if (!data || data.success !== true) {
      return {
        ok: false,
        status: 403,
        error: 'Security verification failed or expired. Please complete the check again.',
        errorCodes: Array.isArray(data?.['error-codes']) ? data['error-codes'] : undefined,
      };
    }

    return { ok: true };
  } catch {
    // Fail closed if Cloudflare Turnstile is unreachable or times out.
    return {
      ok: false,
      status: 403,
      error: 'Security verification timed out. Please complete the check and try again.',
    };
  }
}
