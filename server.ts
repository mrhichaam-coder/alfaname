import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dns from 'node:dns/promises';
import { GoogleGenAI } from '@google/genai';
import {
  AnalyzeRequestSchema,
  AppraiseRequestSchema,
  BulkCheckRequestSchema,
  COMPOUND_WORDLISTS,
  DeepAnalysisSchema,
  DomainIdeaSchema,
  estimateSyllables,
  GenerateRequestSchema,
  GenerationEngineOutputSchema,
  NICHE_RELATED_WORDS,
  parseCustomWordlistText,
  RANDOM_DICTIONARY_WORDS,
  RelatedWordsRequestSchema,
  VariationsRequestSchema,
  type AvailabilityStatus,
  type BulkCheckResultItem,
  type CompoundWordSource,
  type DeepAnalysis,
  type DomainIdea,
} from './shared/domainTypes.ts';
import {
  computeMarketCalibratedAppraisal,
  normalizeAppraisalDomain,
  splitDomainWithTld,
} from './shared/domainAppraisal.ts';
import { extractAppraisalKeywords } from './shared/domainKeywords.ts';
import type { ComparableSale } from './shared/comparableSales.ts';
import {
  getNameBioValuationSignals,
  getRetailStats,
  getTldStats,
  NameBioError,
  warmDefaultTldCache,
} from './server/namebio.ts';
import { fetchGoogleDomainNews } from './server/googleNews.ts';
import { z } from 'zod';
import {
  checkCaptchaRateLimit,
  createCaptchaChallenge,
  isRequestHumanVerified,
  requireHumanVerification,
  setHumanSessionCookie,
  verifyCaptchaAnswer,
} from './server/captcha.ts';
import {
  generateRobotsTxt,
  generateRssXml,
  generateSitemapXml,
  injectRouteSeoHtml,
  SITE_ORIGIN,
} from './shared/seoMetadata.ts';
import {
  buildCloudflareDomainPrompts,
  callCloudflareWorkersAi,
  CloudflareGenerateRequestSchema,
  generateDomainsWithCloudflareFallback,
  isCloudflareAiConfigured,
  type CloudflareCountryFilter,
} from './server/cloudflareAi.ts';
import { extractRemoteIp, verifyTurnstileToken } from './server/turnstile.ts';
import {
  BUYER_HOSTNAME_REGEX,
  EnrichGeoEmailsRequestSchema,
  extractGeoDomainParts,
  FindBuyersRequestSchema,
  FindGeoBuyersRequestSchema,
  normalizeBuyerDomain,
} from './shared/buyerFinderTypes.ts';
import { runOutboundBuyerResearch } from './server/buyerFinder.ts';
import {
  enrichPlacesWithEmails,
  GoogleMapsApiError,
  runGeoMapsBuyerSearch,
} from './server/geoMapsBuyers.ts';
import { getArticleQueue, getPublishedArticles, runPublishPipeline } from './server/contentPipeline.ts';

const __filename = import.meta.url ? fileURLToPath(import.meta.url) : '';
const __dirname = __filename ? path.dirname(__filename) : process.cwd();

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: 35000,
    },
  });
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function getRetryDelayMs(attempt: number): number {
  return 600 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
}

function isDailyQuotaError(error: unknown): boolean {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    message.includes('per day') ||
    message.includes('daily') ||
    /retry in \d+h/i.test(message)
  );
}

function isTransientError(error: unknown): boolean {
  if (isDailyQuotaError(error)) return false;
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  const status = (error as { status?: number; statusCode?: number })?.status
    ?? (error as { status?: number; statusCode?: number })?.statusCode;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return (
    message.includes('timeout') ||
    message.includes('temporarily unavailable') ||
    message.includes('econnreset') ||
    message.includes('fetch failed')
  );
}

function formatErrorForLog(error: unknown): string {
  const errObj = error as { status?: number; statusCode?: number; message?: string };
  const code = errObj?.status ?? errObj?.statusCode;
  const raw = error instanceof Error ? error.message : String(error);
  const singleLine = raw.replace(/\s+/g, ' ').trim().slice(0, 240);
  return code ? `[${code}] ${singleLine}` : singleLine;
}

function mapApiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; statusCode?: number; message?: string };
  const rawMessage = errObj?.message || 'Unexpected server error.';
  const lower = rawMessage.toLowerCase();

  if (lower.includes('gemini_api_key is not configured')) {
    return {
      status: 503,
      message: 'Gemini API key is not configured yet. Please add it in Settings > Secrets and try again.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || errObj?.status === 403) {
    return {
      status: 403,
      message: 'Gemini API key was rejected or lacks permission. Please verify your key in Settings > Secrets.',
    };
  }
  if (
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('exceeded your current quota') ||
    errObj?.status === 429 ||
    errObj?.statusCode === 429
  ) {
    return {
      status: 429,
      message: 'API rate limit or free-tier daily quota reached. Please wait a moment or upgrade your API key in Settings > Secrets.',
    };
  }
  if (
    errObj?.status === 503 ||
    errObj?.statusCode === 503 ||
    lower.includes('high demand') ||
    lower.includes('temporarily unavailable')
  ) {
    return {
      status: 503,
      message: 'The AI service is temporarily busy. Please try again in a moment.',
    };
  }
  if (lower.includes('not_found') || errObj?.status === 404) {
    return {
      status: 502,
      message: 'The configured AI model could not be found. Please check server configuration.',
    };
  }
  if (errObj?.status === 504 || errObj?.statusCode === 504 || lower.includes('timed out')) {
    return {
      status: 504,
      message: 'The Google Search research request timed out. Please try again.',
    };
  }
  const httpStatus = errObj?.statusCode ?? errObj?.status;
  return {
    status: httpStatus && httpStatus >= 400 && httpStatus < 600 ? httpStatus : 500,
    message: 'Unable to complete the request right now. Please try again in a moment.',
  };
}

async function callGeminiJson(params: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
}): Promise<unknown> {
  const ai = getGeminiClient();
  const modelsToTry = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError: unknown;

  for (const model of modelsToTry) {
    const maxAttempts = 1;
    for (let attempt = 0; attempt <= maxAttempts; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: params.prompt,
          system_instruction: params.systemInstruction,
          generation_config: {
            thinking_level:
              model === 'gemini-3.5-flash-lite'
                ? 'minimal'
                : params.thinkingLevel === 'minimal'
                  ? 'low'
                  : params.thinkingLevel ?? 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: params.schema,
          },
          store: false,
        });

        const outputText = interaction.output_text;
        if (!outputText || !outputText.trim()) {
          throw new Error('Model returned an empty response.');
        }

        const cleaned = stripJsonFences(outputText);
        return JSON.parse(cleaned);
      } catch (error) {
        lastError = error;
        const status = (error as { status?: number })?.status;
        if (status === 429 || isDailyQuotaError(error)) {
          // Move straight to fallback model if available, without slow retry loop
          break;
        }
        if (attempt < maxAttempts && isTransientError(error)) {
          await new Promise((resolve) => setTimeout(resolve, getRetryDelayMs(attempt)));
          continue;
        }
        throw error;
      }
    }
  }
  throw lastError ?? new Error('Failed to receive a valid response from Gemini.');
}

const DOMAIN_LIST_SCHEMA: Record<string, unknown> = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      domain: {
        type: 'string',
        description: 'Full lowercase domain name including TLD, e.g. "ledgerloom.com". No spaces or protocols.',
      },
      name: {
        type: 'string',
        description: 'Root brand name with clean display capitalization, without TLD, e.g. "LedgerLoom".',
      },
      tld: {
        type: 'string',
        description: 'The TLD with leading dot, e.g. ".com".',
      },
      style: {
        type: 'string',
        description: 'The naming style used for this domain.',
      },
      tagline: {
        type: 'string',
        description: 'A crisp 4 to 6 word brand tagline.',
      },
      rationale: {
        type: 'string',
        description: 'One short sentence explaining why this domain fits the niche and tone.',
      },
      brandabilityScore: {
        type: 'integer',
        description: 'Integer 1-100 rating memorability, spelling ease, distinctiveness, and radio-test clarity.',
      },
      seoScore: {
        type: 'integer',
        description: 'Integer 1-100 rating keyword relevance and search intent alignment.',
      },
      availabilityStatus: {
        type: 'string',
        description: 'Always return exact string "Check Availability".',
      },
    },
    required: [
      'domain',
      'name',
      'tld',
      'style',
      'tagline',
      'rationale',
      'brandabilityScore',
      'seoScore',
      'availabilityStatus',
    ],
  },
};

const NAMESTATION_ENGINE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    mode: {
      type: 'string',
      description: 'Exact mode used: "description", "two-word", or "geo".',
    },
    relatedWords: {
      type: 'array',
      items: { type: 'string' },
      description: 'Curated list of 8 to 12 related keywords or synonyms the user can click to expand their next search.',
    },
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          domain: {
            type: 'string',
            description: 'Full lowercase domain name including TLD, e.g. "examplebrand.com". No spaces or protocols.',
          },
          sld: {
            type: 'string',
            description: 'Display second-level domain label without TLD, e.g. "PeakFlow" or "AustinRoofing".',
          },
          tld: {
            type: 'string',
            description: 'The TLD with leading dot, e.g. ".com".',
          },
          strategy: {
            type: 'string',
            description: 'One of: "Compound", "Prefix", "Suffix", "Blended", "Exact-Geo", or "Short-Brandable".',
          },
          syllables: {
            type: 'integer',
            description: 'Estimated syllable count of the SLD (1 to 8).',
          },
          tagline: {
            type: 'string',
            description: 'A crisp 4 to 6 word commercial brand tagline.',
          },
          rationale: {
            type: 'string',
            description: 'One short sentence explaining why this name fits the niche and sounds memorable.',
          },
          brandabilityScore: {
            type: 'integer',
            description: 'Integer 1-100 rating memorability, spelling ease, distinctiveness, and radio-test clarity.',
          },
          seoScore: {
            type: 'integer',
            description: 'Integer 1-100 rating keyword relevance and search intent alignment.',
          },
        },
        required: [
          'domain',
          'sld',
          'tld',
          'strategy',
          'syllables',
          'tagline',
          'rationale',
          'brandabilityScore',
          'seoScore',
        ],
      },
    },
  },
  required: ['mode', 'relatedWords', 'suggestions'],
};

const DEEP_ANALYSIS_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    domain: { type: 'string' },
    radioTestScore: {
      type: 'integer',
      description: 'Integer 1-100 measuring how easily a listener spells it after hearing it once spoken aloud.',
    },
    radioTestVerdict: {
      type: 'string',
      description: '1 to 2 concise sentences explaining clarity, potential spelling traps, or audio strengths.',
    },
    pronunciationTip: {
      type: 'string',
      description: 'Clear pronunciation guidance and stress pattern.',
    },
    phoneticSpelling: {
      type: 'string',
      description: 'Simple human-readable phonetic breakdown, e.g. "LED-jer-loom".',
    },
    socialHandle: {
      type: 'string',
      description: 'Recommended primary social handle starting with @, lowercase, e.g. "@ledgerloom".',
    },
    socialPlatforms: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          platform: { type: 'string' },
          handleFormat: { type: 'string' },
          tip: { type: 'string' },
        },
        required: ['platform', 'handleFormat', 'tip'],
      },
      description: '3 to 4 platform handle format suggestions (e.g. X, Instagram, LinkedIn, GitHub or TikTok).',
    },
    brandDirections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short direction title (2-4 words).' },
          mood: { type: 'string', description: 'Brief 1-sentence visual direction vibe.' },
          fontVibe: { type: 'string', description: 'Suggested typography pairing style.' },
          palette: {
            type: 'array',
            items: { type: 'string' },
            description: 'Exactly 4 valid 6-digit hex color codes like "#0F172A".',
          },
        },
        required: ['title', 'mood', 'fontVibe', 'palette'],
      },
      description: 'Exactly 3 distinct visual brand identity directions.',
    },
    strengths: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 concise brand strengths.',
    },
    risks: {
      type: 'array',
      items: { type: 'string' },
      description: '1 to 3 realistic naming risks or considerations.',
    },
  },
  required: [
    'domain',
    'radioTestScore',
    'radioTestVerdict',
    'pronunciationTip',
    'phoneticSpelling',
    'socialHandle',
    'socialPlatforms',
    'brandDirections',
    'strengths',
      'risks',
  ],
};

function sanitizeDomainResults(
  raw: unknown,
  allowedTlds: string[],
  maxLength: number,
  options?: { allowHyphens?: boolean; allowNumbers?: boolean }
): DomainIdea[] {
  if (!Array.isArray(raw)) {
    throw new Error('Structured output was not an array.');
  }

  const allowHyphens = Boolean(options?.allowHyphens);
  const allowNumbers = Boolean(options?.allowNumbers);
  const normalizedAllowed = new Set(allowedTlds.map((t) => t.toLowerCase()));
  const seenDomains = new Set<string>();
  const validated: DomainIdea[] = [];

  for (const item of raw) {
    const parsed = DomainIdeaSchema.safeParse(item);
    if (!parsed.success) continue;

    const record = parsed.data;
    // Normalize tld to start with '.' and lowercase
    let tld = record.tld.toLowerCase().trim();
    if (!tld.startsWith('.')) tld = `.${tld}`;

    // Derive clean root label from name or domain
    let rootRaw = record.name.replace(/\.[a-z0-9-]+$/i, '').replace(/[^a-zA-Z0-9-]/g, '');
    if (rootRaw.length < 2) {
      const fromDomain = record.domain.split('.')[0]?.replace(/[^a-z0-9-]/gi, '') || '';
      rootRaw = fromDomain;
    }
    if (!allowHyphens) {
      rootRaw = rootRaw.replace(/-/g, '');
    }
    if (!allowNumbers) {
      rootRaw = rootRaw.replace(/[0-9]/g, '');
    }
    if (rootRaw.length < 2) continue;

    // Trim trailing/leading hyphens and collapse repeated hyphens
    rootRaw = rootRaw.replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
    if (rootRaw.length > maxLength + 2 || rootRaw.length < 2) {
      // Allow at most 2 chars grace only if model barely missed, otherwise skip strict outliers
      continue;
    }

    if (normalizedAllowed.size > 0 && !normalizedAllowed.has(tld)) {
      tld = allowedTlds[0].toLowerCase();
    }

    const fullDomain = `${rootRaw.toLowerCase()}${tld}`;
    if (seenDomains.has(fullDomain)) continue;
    seenDomains.add(fullDomain);

    validated.push({
      domain: fullDomain,
      name: rootRaw,
      tld,
      style: record.style,
      tagline: record.tagline,
      rationale: record.rationale,
      brandabilityScore: Math.min(100, Math.max(1, Math.round(record.brandabilityScore))),
      seoScore: Math.min(100, Math.max(1, Math.round(record.seoScore))),
      availabilityStatus: 'Check Availability',
    });
  }

  if (validated.length === 0) {
    throw new Error('No valid domain suggestions passed schema validation.');
  }

  return validated;
}

function sanitizeEngineOutput(
  raw: unknown,
  allowedTlds: string[],
  maxLength: number,
  options?: { allowHyphens?: boolean; allowNumbers?: boolean; fallbackMode?: 'description' | 'two-word' | 'geo' },
): { mode: 'description' | 'two-word' | 'geo'; relatedWords: string[]; domains: DomainIdea[] } {
  const parsed = GenerationEngineOutputSchema.safeParse(raw);
  if (!parsed.success) {
    // Graceful fallback if the model returned a plain array
    if (Array.isArray(raw)) {
      return {
        mode: options?.fallbackMode ?? 'description',
        relatedWords: [],
        domains: sanitizeDomainResults(raw, allowedTlds, maxLength, options),
      };
    }
    throw new Error('Structured generation output did not match schema.');
  }

  const allowHyphens = Boolean(options?.allowHyphens);
  const allowNumbers = Boolean(options?.allowNumbers);
  const normalizedAllowed = new Set(allowedTlds.map((t) => t.toLowerCase()));
  const seenDomains = new Set<string>();
  const validated: DomainIdea[] = [];

  for (const record of parsed.data.suggestions) {
    let tld = record.tld.toLowerCase().trim();
    if (!tld.startsWith('.')) tld = `.${tld}`;

    let sldRaw = (record.sld ?? record.name ?? '')
      .replace(/\.[a-z0-9-]+$/i, '')
      .replace(/[^a-zA-Z0-9-]/g, '');
    if (sldRaw.length < 2) {
      sldRaw = record.domain.split('.')[0]?.replace(/[^a-z0-9-]/gi, '') || '';
    }
    if (!allowHyphens) sldRaw = sldRaw.replace(/-/g, '');
    if (!allowNumbers) sldRaw = sldRaw.replace(/[0-9]/g, '');
    sldRaw = sldRaw.replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
    if (sldRaw.length < 2 || sldRaw.length > maxLength + 2) continue;

    if (normalizedAllowed.size > 0 && !normalizedAllowed.has(tld)) {
      tld = allowedTlds[0].toLowerCase();
    }

    const fullDomain = `${sldRaw.toLowerCase()}${tld}`;
    if (seenDomains.has(fullDomain)) continue;
    seenDomains.add(fullDomain);

    const strategy = (record.strategy ?? record.style ?? 'Compound').trim();
    const syllables = record.syllables ?? estimateSyllables(sldRaw);
    const brandScore = record.brandabilityScore ?? Math.max(55, Math.min(92, 92 - Math.max(0, sldRaw.length - 8) * 3));
    const seoScore = record.seoScore ?? (strategy === 'Exact-Geo' ? 88 : strategy === 'Compound' ? 76 : 64);

    validated.push({
      domain: fullDomain,
      name: sldRaw,
      tld,
      style: strategy,
      strategy,
      syllables,
      tagline: record.tagline ?? `${sldRaw} — memorable ${strategy.toLowerCase()} brand`,
      rationale: record.rationale,
      brandabilityScore: Math.min(100, Math.max(1, Math.round(brandScore))),
      seoScore: Math.min(100, Math.max(1, Math.round(seoScore))),
      availabilityStatus: 'Check Availability',
    });
  }

  if (validated.length === 0) {
    throw new Error('No valid domain suggestions passed schema validation.');
  }

  const seenWords = new Set<string>();
  const relatedWords: string[] = [];
  for (const w of parsed.data.relatedWords) {
    const cleaned = w.trim().replace(/^#/, '');
    const key = cleaned.toLowerCase();
    if (cleaned.length >= 2 && cleaned.length <= 28 && !seenWords.has(key)) {
      seenWords.add(key);
      relatedWords.push(cleaned);
    }
    if (relatedWords.length >= 12) break;
  }

  return {
    mode: parsed.data.mode ?? options?.fallbackMode ?? 'description',
    relatedWords,
    domains: validated,
  };
}

const DOMAIN_HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:[a-z]{2,24}|xn--[a-z0-9-]{2,59})$/;

// Hardcoded allowlisted authoritative RDAP base URLs verified for accurate 200/404 status.
// `.co` is intentionally excluded because rdap.registry.co returns 404 for registered domains.
const RDAP_ENDPOINTS: Record<string, string> = {
  '.com': 'https://rdap.verisign.com/com/v1/domain/',
  '.net': 'https://rdap.verisign.com/net/v1/domain/',
  '.org': 'https://rdap.publicinterestregistry.org/rdap/domain/',
  '.ai': 'https://rdap.identitydigital.services/rdap/domain/',
  '.io': 'https://rdap.identitydigital.services/rdap/domain/',
  '.app': 'https://pubapi.registry.google/rdap/domain/',
  '.shop': 'https://rdap.gmoregistry.net/rdap/domain/',
  '.xyz': 'https://rdap.centralnic.com/xyz/domain/',
  '.si': 'https://rdap.register.si/domain/',
};

interface AvailabilityResult {
  status: AvailabilityStatus;
  source: 'rdap' | 'dns' | 'none';
}

const AVAILABILITY_CACHE_TTL_MS = 5 * 60 * 1000;
const availabilityCache = new Map<string, { result: AvailabilityResult; expiresAt: number }>();

function getCachedAvailability(domain: string): AvailabilityResult | null {
  const entry = availabilityCache.get(domain);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    availabilityCache.delete(domain);
    return null;
  }
  return entry.result;
}

function setCachedAvailability(domain: string, result: AvailabilityResult): void {
  if (result.status === 'Unknown') return;
  if (availabilityCache.size > 1500) {
    const firstKey = availabilityCache.keys().next().value;
    if (firstKey) availabilityCache.delete(firstKey);
  }
  availabilityCache.set(domain, {
    result,
    expiresAt: Date.now() + AVAILABILITY_CACHE_TTL_MS,
  });
}

async function checkDnsAvailability(domain: string): Promise<AvailabilityResult> {
  try {
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=NS`,
      {
        headers: { Accept: 'application/dns-json' },
        signal: AbortSignal.timeout(3500),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        Status?: number;
        Answer?: unknown[];
      };
      if (data.Status === 0 && Array.isArray(data.Answer) && data.Answer.length > 0) {
        return { status: 'Taken', source: 'dns' };
      }
      if (data.Status === 3) {
        return { status: 'Likely Available', source: 'dns' };
      }
      if (data.Status === 0) {
        // Double-check A record when NS returned empty NOERROR
        const aRes = await fetch(
          `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=A`,
          {
            headers: { Accept: 'application/dns-json' },
            signal: AbortSignal.timeout(2500),
          }
        );
        if (aRes.ok) {
          const aData = (await aRes.json()) as { Status?: number; Answer?: unknown[] };
          if (aData.Status === 0 && Array.isArray(aData.Answer) && aData.Answer.length > 0) {
            return { status: 'Taken', source: 'dns' };
          }
        }
        return { status: 'Unknown', source: 'dns' };
      }
    }
  } catch {
    // Fall through to native DNS resolver
  }

  try {
    const ns = await dns.resolveNs(domain);
    if (ns && ns.length > 0) {
      return { status: 'Taken', source: 'dns' };
    }
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'ENOTFOUND') {
      return { status: 'Likely Available', source: 'dns' };
    }
  }

  return { status: 'Unknown', source: 'none' };
}

async function checkDomainAvailability(rawDomain: string): Promise<AvailabilityResult> {
  const domain = rawDomain.trim().toLowerCase();
  if (!DOMAIN_HOSTNAME_REGEX.test(domain)) {
    return { status: 'Unknown', source: 'none' };
  }

  const cached = getCachedAvailability(domain);
  if (cached) return cached;

  const { tld } = splitDomainWithTld(domain);
  const rdapBase = Object.hasOwn(RDAP_ENDPOINTS, tld) ? RDAP_ENDPOINTS[tld] : undefined;

  let result: AvailabilityResult = { status: 'Unknown', source: 'none' };

  if (rdapBase) {
    try {
      const res = await fetch(`${rdapBase}${encodeURIComponent(domain)}`, {
        method: 'GET',
        headers: {
          Accept: 'application/rdap+json, application/json',
          'User-Agent': 'Alfa Name/1.0',
        },
        signal: AbortSignal.timeout(4000),
      });
      if (res.status === 200) {
        result = { status: 'Taken', source: 'rdap' };
      } else if (res.status === 404) {
        result = { status: 'Available', source: 'rdap' };
      } else {
        // Rate-limited (429) or transient registry error: fall back to DNS
        result = await checkDnsAvailability(domain);
      }
    } catch {
      result = await checkDnsAvailability(domain);
    }
  } else {
    result = await checkDnsAvailability(domain);
  }

  setCachedAvailability(domain, result);
  return result;
}

async function annotateAndFilterAvailability(
  candidates: DomainIdea[],
  availableOnly: boolean
): Promise<{
  domains: DomainIdea[];
  checkedCount: number;
  takenCount: number;
  unknownCount: number;
}> {
  const results = new Array<DomainIdea | null>(candidates.length).fill(null);
  let takenCount = 0;
  let unknownCount = 0;

  const concurrency = candidates.length > 35 ? 10 : 6;
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < candidates.length) {
      const idx = nextIndex++;
      const idea = candidates[idx];
      const availability = await checkDomainAvailability(idea.domain);
      if (availability.status === 'Taken') {
        takenCount++;
      } else if (availability.status === 'Unknown') {
        unknownCount++;
      }
      results[idx] = {
        ...idea,
        availabilityStatus: availability.status,
        availabilitySource: availability.source,
      };
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, candidates.length) }, () => worker())
  );

  const annotated = results.filter((item): item is DomainIdea => item !== null);
  const domains = availableOnly
    ? annotated.filter(
        (d) => d.availabilityStatus === 'Available' || d.availabilityStatus === 'Likely Available'
      )
    : annotated;

  return {
    domains,
    checkedCount: annotated.length,
    takenCount,
    unknownCount,
  };
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

const CaptchaVerifySchema = z.object({
  challengeToken: z.string().min(10).max(1024),
  nonce: z.string().min(1).max(16),
  interacted: z.boolean(),
  website: z.string().max(200).optional(),
});

app.get('/api/captcha/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ verified: isRequestHumanVerified(req) });
});

app.get('/api/captcha/challenge', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!checkCaptchaRateLimit('challenge', req, 30, 60_000)) {
    res.status(429).json({
      error: 'Too many verification requests. Please wait a minute and try again.',
    });
    return;
  }
  const challenge = createCaptchaChallenge();
  res.json(challenge);
});

app.post('/api/captcha/verify', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!checkCaptchaRateLimit('verify', req, 15, 60_000)) {
    res.status(429).json({
      error: 'Too many verification attempts. Please wait a minute and try again.',
    });
    return;
  }
  const parsed = CaptchaVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please click the checkbox to verify.' });
    return;
  }
  const result = verifyCaptchaAnswer({
    challengeToken: parsed.data.challengeToken,
    nonce: parsed.data.nonce,
    interacted: parsed.data.interacted,
    honeypot: parsed.data.website,
  });
  if (!result.ok) {
    res.status(400).json({ verified: false, error: result.reason });
    return;
  }
  setHumanSessionCookie(req, res, result.sessionToken);
  res.json({ verified: true, token: result.sessionToken });
});

app.post('/api/generate', async (req, res) => {
  if (!checkCaptchaRateLimit('generate', req, 40, 60_000)) {
    res.status(429).json({
      error: 'Too many generation requests. Please wait a minute and try again.',
    });
    return;
  }

  // Verify Cloudflare Turnstile BEFORE invoking any AI or domain-availability APIs.
  const turnstileCheck = await verifyTurnstileToken({
    token: req.body?.turnstileToken,
    remoteIp: extractRemoteIp(req),
  });
  if (!turnstileCheck.ok) {
    res.status(turnstileCheck.status).json({
      error: turnstileCheck.error,
    });
    return;
  }

  const parsedBody = CloudflareGenerateRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Invalid generation parameters.',
    });
    return;
  }

  const input = parsedBody.data;
  try {
    const result = await generateDomainsWithCloudflareFallback(
      input,
      async (prompts) => {
        return callGeminiJson({
          systemInstruction: prompts.systemPrompt,
          prompt: prompts.userPrompt,
          schema: {
            type: 'array',
            items: { type: 'string' },
          },
          thinkingLevel: 'minimal',
        });
      },
    );

    res.json({
      domains: result.domains,
      provider: result.provider,
    });
  } catch (error) {
    console.error(`[Alfa Name /api/generate error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/domains/generate', async (req, res) => {
  if (!checkCaptchaRateLimit('domains-generate', req, 40, 60_000)) {
    res.status(429).json({
      error: 'Too many generation requests. Please wait a minute and try again.',
    });
    return;
  }
  const parsedBody = GenerateRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Invalid generation parameters.',
    });
    return;
  }

  const {
    mode,
    keyword,
    industry,
    customIndustry,
    wordOne,
    wordOneSource,
    wordOneWordlist,
    wordOneNiche,
    wordOneCustomNiche,
    wordOneConcept,
    wordOneCustomWords,
    wordOneDictHint,
    wordTwo,
    wordTwoSource,
    wordTwoWordlist,
    wordTwoNiche,
    wordTwoCustomNiche,
    wordTwoConcept,
    wordTwoCustomWords,
    wordTwoDictHint,
    wordOrder,
    geoCities,
    geoCustomCity,
    geoJobs,
    geoCustomJob,
    geoNiches,
    geoCustomNiche,
    geoOrder,
    styles,
    tlds,
    maxLength,
    count,
    excludeDomains,
    availableOnly,
    prefixWord,
    suffixWord,
    allowHyphens,
    allowNumbers,
    wordPopularity,
    shortenMode,
    languages,
  } = parsedBody.data;

  const effectiveLanguages =
    languages && languages.length > 0 ? languages : (['English'] as const);
  const languageRule = [
    effectiveLanguages.length === 1 && effectiveLanguages[0] === 'English'
      ? '- LANGUAGE: Generate all domain words and rationales in English.'
      : effectiveLanguages.length === 1 && effectiveLanguages[0] === 'Match City'
        ? '- LANGUAGE (MATCH CITY): Match each domain name\'s job/service/niche word to the local language of its city (Spain -> Spanish, Portugal -> Portuguese, Italy -> Italian, France -> French, UAE -> Arabic romanized or English, US/UK/Australia/Canada -> English). Write concise rationales in English noting the local meaning.'
        : `- MULTI-LANGUAGE MODE (${effectiveLanguages.join(', ')}): Distribute the generated combinations evenly across these languages: ${effectiveLanguages.join(', ')}. Translate/adapt service, niche, and brand words authentically into each target language (and blend cross-language compounds when natural). If "Match City" is included, match each city's local language (Spain -> Spanish, Portugal -> Portuguese, Italy -> Italian, France -> French, UAE -> romanized Arabic or English, US/UK/AU/CA -> English). Write concise rationales in English noting the language and meaning of each name.`,
    '- Use strictly ASCII Latin letters in every domain name: omit diacritics/accents (e.g., e instead of é, n instead of ñ, c instead of ç, a instead of ã) and transliterate Arabic words cleanly into natural Latin spelling (e.g., Aqar, Tibb, Khadamat, Sabaka, Sayyarat, Matam, Basha).',
  ].join('\n');

  const cleanPrefix = (prefixWord ?? '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 20);
  const cleanSuffix = (suffixWord ?? '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 20);

  const effectiveIndustry =
    industry === 'Custom' && customIndustry?.trim() ? customIndustry.trim() : industry;

  const effectiveNicheOne =
    wordOneNiche === 'Custom' && wordOneCustomNiche?.trim()
      ? wordOneCustomNiche.trim()
      : wordOneNiche || 'SaaS / Tech';

  const effectiveNicheTwo =
    wordTwoNiche === 'Custom' && wordTwoCustomNiche?.trim()
      ? wordTwoCustomNiche.trim()
      : wordTwoNiche || 'E-Commerce';

  const sampleList = (items: readonly string[], limit: number): string[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, limit);
  };

  const describeCompoundPart = (
    partLabel: 'Part 1' | 'Part 2',
    source: CompoundWordSource,
    seedWord: string | undefined,
    wordlistName: string | undefined,
    topicLabel: string,
    conceptValue: string | undefined,
    customWordsRaw: string | undefined,
    dictHint: string | undefined,
  ): { instruction: string; promptSummary: string } => {
    const seed = seedWord?.trim();
    switch (source) {
      case 'wordlist': {
        const listName = wordlistName?.trim() || 'Power Words';
        if (listName === 'Industry Niche Words') {
          const nicheWords = NICHE_RELATED_WORDS[topicLabel] ?? [];
          const picked = nicheWords.length > 0 ? sampleList(nicheWords, 12).join(', ') : '';
          return {
            instruction: `- ${partLabel} [Wordlist: Industry Niche Words — ${topicLabel}]: Draw words from the ${topicLabel} wordlist${picked ? ` (e.g., ${picked})` : ''}${seed ? `, prioritizing "${seed}"` : ''}.`,
            promptSummary: `Wordlist(${topicLabel}${seed ? `: ${seed}` : ''})`,
          };
        }
        if (listName === 'Prefixes') {
          const picked = sampleList(COMPOUND_WORDLISTS.Prefixes, 28).join(', ');
          return {
            instruction: `- ${partLabel} [Wordlist: Prefixes]: Attach a high-value domain prefix cleanly at the start of the compound (draw from: ${picked}${seed ? `; prioritize "${seed}"` : ''}). Prefer natural, pronounceable prefix+root compounds and use strategy "Prefix".`,
            promptSummary: `Wordlist(Prefixes${seed ? `: ${seed}` : ''})`,
          };
        }
        if (listName === 'Suffixes') {
          const picked = sampleList(COMPOUND_WORDLISTS.Suffixes, 28).join(', ');
          return {
            instruction: `- ${partLabel} [Wordlist: Suffixes]: Attach a high-value domain suffix cleanly at the end of the compound (draw from: ${picked}${seed ? `; prioritize "${seed}"` : ''}). Fuse it smoothly onto the root word (e.g., Cloudly, Taskify, MintHQ) and use strategy "Suffix".`,
            promptSummary: `Wordlist(Suffixes${seed ? `: ${seed}` : ''})`,
          };
        }
        const words =
          COMPOUND_WORDLISTS[listName as keyof typeof COMPOUND_WORDLISTS] ??
          COMPOUND_WORDLISTS['Power Words'];
        const picked = sampleList(words, 24).join(', ');
        return {
          instruction: `- ${partLabel} [Wordlist: ${listName}]: Choose words from or closely aligned with this wordlist: ${picked}${seed ? ` (prioritize seed "${seed}")` : ''}.`,
          promptSummary: `Wordlist(${listName}${seed ? `: ${seed}` : ''})`,
        };
      }
      case 'topic':
        return {
          instruction: `- ${partLabel} [Topic: ${topicLabel}]: Use crisp, high-value commercial words and metaphors from the "${topicLabel}" topic${seed ? ` (include variations around "${seed}")` : ''}.`,
          promptSummary: `Topic(${topicLabel}${seed ? `, seed: ${seed}` : ''})`,
        };
      case 'keyword':
        return {
          instruction: `- ${partLabel} [Exact Keyword(s)]: Anchor ${partLabel} directly on the user's keyword(s): "${seed || topicLabel}" (or tight plural/root variants).`,
          promptSummary: `Keyword(${seed || topicLabel})`,
        };
      case 'concept': {
        const concept = conceptValue?.trim() || 'Trust & Security';
        return {
          instruction: `- ${partLabel} [Concept: ${concept}]: Translate the brand concept "${concept}" into evocative, concrete domain words.`,
          promptSummary: `Concept(${concept})`,
        };
      }
      case 'custom-wordlist': {
        const parsedWords = parseCustomWordlistText(customWordsRaw);
        const picked = parsedWords.length > 36 ? sampleList(parsedWords, 36) : parsedWords;
        return {
          instruction: `- ${partLabel} [Custom Wordlist — STRICT]: Pick ${partLabel} ONLY from the user's custom wordlist: ${picked.join(', ')}.`,
          promptSummary: `CustomWordlist(${picked.slice(0, 8).join(', ')}${parsedWords.length > 8 ? '...' : ''})`,
        };
      }
      case 'dictionary':
        return {
          instruction: `- ${partLabel} [Dictionary Words]: Use clean, recognizable real English dictionary words (nouns, adjectives, or crisp verbs)${dictHint?.trim() ? ` matching hint: "${dictHint.trim()}"` : ''}.`,
          promptSummary: `DictionaryWords${dictHint?.trim() ? `(${dictHint.trim()})` : ''}`,
        };
      case 'random-dictionary': {
        const picked = sampleList(RANDOM_DICTIONARY_WORDS, 16).join(', ');
        return {
          instruction: `- ${partLabel} [Random Dictionary Word]: Pair unexpected, vivid real English dictionary words for serendipitous brand contrast (sample pool: ${picked})${dictHint?.trim() ? ` with hint "${dictHint.trim()}"` : ''}.`,
          promptSummary: `RandomDictionary(${picked.split(', ').slice(0, 5).join(', ')})`,
        };
      }
      case 'made-up':
        return {
          instruction: `- ${partLabel} [Made-Up Words]: Coin fresh, pronounceable, 4–7 letter invented brandable words (smooth alternating consonants/vowels like Zylo, Vexa, Luma, Kairo)${dictHint?.trim() ? ` — style hint: "${dictHint.trim()}"` : ''}.`,
          promptSummary: `MadeUpWords${dictHint?.trim() ? `(${dictHint.trim()})` : ''}`,
        };
      case 'none':
        return {
          instruction: `- ${partLabel} [None]: Do NOT add a ${partLabel} word. Build standalone names solely from the other active part.`,
          promptSummary: 'None',
        };
    }
  };

  const partOneSpec = describeCompoundPart(
    'Part 1',
    wordOneSource,
    wordOne,
    wordOneWordlist,
    effectiveNicheOne,
    wordOneConcept,
    wordOneCustomWords,
    wordOneDictHint,
  );
  const partTwoSpec = describeCompoundPart(
    'Part 2',
    wordTwoSource,
    wordTwo,
    wordTwoWordlist,
    effectiveNicheTwo,
    wordTwoConcept,
    wordTwoCustomWords,
    wordTwoDictHint,
  );

  const hasNonePart = wordOneSource === 'none' || wordTwoSource === 'none';

  const resolvedCities = [
    ...(geoCities ?? []),
    ...(geoCustomCity?.trim() ? [geoCustomCity.trim()] : []),
  ];
  const resolvedJobs = [
    ...(geoJobs ?? []),
    ...(geoCustomJob?.trim() ? [geoCustomJob.trim()] : []),
  ];
  const resolvedGeoNiches = [
    ...(geoNiches ?? []),
    ...(geoCustomNiche?.trim() ? [geoCustomNiche.trim()] : []),
  ];

  const allowPrefixSuffix = styles.includes('Prefix/Suffix');
  const isTwoWordMode = mode === 'two-word';
  const isGeoMode = mode === 'geo';

  const orderRule = hasNonePart
    ? '- One part is set to None: generate crisp standalone domain names from the active part only (use slight morphological forms or extension variations if needed for uniqueness, without inventing a second unrelated word).'
    : wordOrder === 'Word 1 + Word 2'
      ? '- Always place Part 1 FIRST and Part 2 SECOND (Part1 + Part2).'
      : wordOrder === 'Word 2 + Word 1'
        ? '- Always place Part 2 FIRST and Part 1 SECOND (Part2 + Part1).'
        : '- You may combine Part 1 and Part 2 in whichever order sounds most natural and brandable.';

  const geoOrderRule =
    geoOrder === 'City + Service'
      ? '- Always place the CITY name FIRST and the JOB/SERVICE/NICHE keyword SECOND (e.g., AustinPlumber.com).'
      : geoOrder === 'Service + City'
        ? '- Always place the JOB/SERVICE/NICHE keyword FIRST and the CITY name SECOND (e.g., PlumberAustin.com).'
        : '- Place the City and Job/Service/Niche in whichever order sounds most natural and commercially valuable.';

  const buildSystemInstruction = (targetCount: number, isTopUp: boolean) =>
    [
      'You are the core domain name generation engine for a professional domain discovery platform modeled after NameStation.com.',
      '### Objective',
      'Given user inputs (generation mode, core keywords/description, industry/niche, target geo/country, and optional filters), generate high-quality, brandable, and commercially viable domain name ideas organized into structured strategies—just like NameStation\'s combinatorial and keyword-driven engine.',
      '### Supported Generation Modes',
      '1. Description Mode: Extract the top 3–5 commercial core concepts and related power words from the business description. Combine them into memorable, brandable names.',
      '2. Compound Words (Two-Part) Mode: Combine Part 1 and Part 2 using each slot\'s configured source (Wordlist, Topic, Keyword, Concept, Custom Wordlist, Dictionary Words, Random Dictionary Word, Made-Up Words, or None for single-part names). Avoid awkward phrasing.',
      '3. Geo Mode: Combine the target city, region, or country (or its common abbreviation) with the exact job, service, or niche keyword (e.g., AustinRoofing, LondonPlumber, MiamiDental).',
      '### Naming & Quality Rules (NameStation Style)',
      `- Strict Length & Readability: Prefer 5–${maxLength} characters (SLD only, excluding the TLD). Strictly ${maxLength} characters or fewer. Easy to pronounce on the first read (passes the "radio test").`,
      allowHyphens
        ? '- Hyphens are allowed inside SLDs when they improve clarity (never leading or trailing hyphens).'
        : '- No hyphens in any SLD.',
      allowNumbers
        ? '- Numbers are allowed inside SLDs when natural and brandable.'
        : '- No numbers in any SLD.',
      cleanPrefix ? `- Start every SLD with the prefix "${cleanPrefix}".` : '',
      cleanSuffix ? `- End every SLD with the suffix "${cleanSuffix}".` : '',
      `- TLD Discipline: Distribute suggestions across ONLY these allowed TLDs: ${tlds.join(', ')}.`,
      '- Word Diversity: Do not repeat the same prefix or suffix more than twice across a single batch.',
      '- Commercial Intent: Prioritize names that sound like real startups, agencies, or local businesses—avoid generic spammy strings or trademarked brand names.',
      '- Related Words: Return a curated list of 8–12 related keywords/synonyms in `relatedWords` the user can click to expand their next search.',
      '- Allowed `strategy` values: "Compound", "Prefix", "Suffix", "Blended", "Exact-Geo", "Short-Brandable".',
      '- Estimate `syllables` accurately as an integer (1 to 8) for each SLD.',
      '- Return strict JSON only matching the provided schema (no markdown fences, no commentary outside the JSON).',
      languageRule,
      availableOnly
        ? '- AVAILABILITY FOCUS: Prefer fresh, coined, less-contested combinations that are more likely to be unregistered today.'
        : '',
      isTopUp
        ? '- Earlier suggestions were already registered. Dig deeper for fresh, inventive, unregistered names with strong radio-test clarity.'
        : '',
      ...(isGeoMode
        ? [
            `- ACTIVE MODE: geo. Combine cities (${resolvedCities.join(', ')}) with jobs/services (${resolvedJobs.join(', ') || 'local services'})${resolvedGeoNiches.length > 0 ? ` or niches (${resolvedGeoNiches.join(', ')})` : ''}.`,
            geoOrderRule,
            '- Use strategy "Exact-Geo" for clean city+service matches.',
            shortenMode === 'city-abbr'
              ? '- SHORTENING RULE (City Abbreviations): Mix full city names with crisp airport/metro abbreviations (e.g., ATX, NYC, LDN, LA, SF, MIA, DXB).'
              : shortenMode === 'drop-vowels'
                ? '- SHORTENING RULE (Drop vowels): Apply light vowel-drop stylization where natural and easy to read.'
                : shortenMode === 'trim-endings'
                  ? '- SHORTENING RULE (Trim endings): Clip longer service words to concise roots where natural.'
                  : '',
          ]
        : isTwoWordMode
          ? [
              '- ACTIVE MODE: two-word (Compound Words with Two Parts).',
              partOneSpec.instruction,
              partTwoSpec.instruction,
              orderRule,
              wordPopularity === 'popular'
                ? '- WORD POPULARITY: Favor widely recognized, high-demand everyday commercial English words.'
                : wordPopularity === 'unique'
                  ? '- WORD POPULARITY: Favor distinctive, rare, evocative vocabulary with low registration saturation.'
                  : wordPopularity === 'balanced'
                    ? '- WORD POPULARITY: Pair one familiar anchor word with one distinctive evocative partner.'
                    : '',
              shortenMode === 'drop-vowels'
                ? '- SHORTENING RULE (Drop vowels): Apply clean vowel drops where natural and pronounceable (e.g., Flickr/Tumblr style like Flw, Mnt, Bldr).'
                : shortenMode === 'blend-overlap'
                  ? '- SHORTENING RULE (Blend overlap): Merge shared boundary letters or syllables between Part 1 and Part 2 into tight portmanteaus.'
                  : shortenMode === 'trim-endings'
                    ? '- SHORTENING RULE (Trim endings): Clip bulky trailing syllables for punchier SLDs (e.g., Calc, Lab, Sync).'
                    : '',
            ]
          : [
              `- ACTIVE MODE: description. Favor strategies aligned with: ${styles.join(', ')}.`,
            ]),
      ...(isTwoWordMode &&
      ((wordOneSource === 'wordlist' &&
        (wordOneWordlist === 'Prefixes' || wordOneWordlist === 'Suffixes')) ||
        (wordTwoSource === 'wordlist' &&
          (wordTwoWordlist === 'Prefixes' || wordTwoWordlist === 'Suffixes')))
        ? [
            '- AFFIX WORDLIST ACTIVE: The user explicitly requested domain Prefixes or Suffixes on Part 1/Part 2—use those affixes freely across suggestions.',
          ]
        : allowPrefixSuffix || isTwoWordMode || isGeoMode
          ? [
              '- Avoid lazy filler words (Get, Try, My, Go, Use, Hey, Online, World) unless explicitly requested.',
            ]
          : [
              '- Do NOT use lazy filler prefixes or suffixes (Get, Try, My, Go, Use, Hey, Pro, HQ, Hub, Lab, Labs, Ify, Zone, Spot, Nest, Base, Co, App, Tech, Online, World).',
            ]),
      `- Generate exactly ${targetCount} unique suggestions.`,
      '- Score brandabilityScore realistically (spread based on memorability, spelling ease, syllables, and radio test).',
      '- Score seoScore realistically based on keyword relevance and search intent.',
      '- Keep tagline crisp (4–6 words) and rationale to 1 clear sentence.',
    ]
      .filter(Boolean)
      .join('\n');

  const buildPrompt = (targetCount: number, excluded: string[]) => {
    const excludeClauseLocal =
      excluded.length > 0
        ? `\n- Do NOT repeat any of these already-generated domains: ${excluded.slice(0, 80).join(', ')}.`
        : '';

    const modeValue = isGeoMode ? 'geo' : isTwoWordMode ? 'two-word' : 'description';
    const inputValue = isGeoMode
      ? [
          resolvedJobs.length > 0 ? `Services: ${resolvedJobs.join(', ')}` : '',
          resolvedGeoNiches.length > 0 ? `Niches: ${resolvedGeoNiches.join(', ')}` : '',
          `Order: ${geoOrder}`,
        ]
          .filter(Boolean)
          .join(' | ')
      : isTwoWordMode
        ? [
            `Part 1: ${partOneSpec.promptSummary}`,
            `Part 2: ${partTwoSpec.promptSummary}`,
            `Order: ${hasNonePart ? 'Single active part only' : wordOrder}`,
            keyword.trim() ? `Context: ${keyword.trim()}` : '',
          ]
            .filter(Boolean)
            .join(' | ')
        : keyword.trim();

    const nicheValue = isGeoMode
      ? resolvedGeoNiches.join(', ') || resolvedJobs.join(', ') || effectiveIndustry
      : isTwoWordMode
        ? `${partOneSpec.promptSummary} + ${partTwoSpec.promptSummary}`
        : effectiveIndustry;

    const locationValue = isGeoMode ? resolvedCities.join(', ') : 'N/A';

    return [
      '### User Request Variables',
      `- Mode: ${modeValue}`,
      `- Keywords / Description: ${inputValue}`,
      `- Niche / Category: ${nicheValue}`,
      `- Target Location (if Geo Mode): ${locationValue}`,
      `- Allowed TLDs: ${tlds.join(', ')}`,
      `- Combination Languages: ${effectiveLanguages.join(', ')}`,
      `- Maximum SLD Length: ${maxLength} characters`,
      cleanPrefix ? `- Required Prefix: ${cleanPrefix}` : '',
      cleanSuffix ? `- Required Suffix: ${cleanSuffix}` : '',
      `- Total Suggestions to Generate: ${targetCount}`,
      excludeClauseLocal,
    ]
      .filter(Boolean)
      .join('\n');
  };

  try {
    const startMs = Date.now();
    const seenExcluded = new Set<string>((excludeDomains ?? []).map((d) => d.toLowerCase()));
    const seenDomains = new Set<string>(seenExcluded);
    const availableDomains: DomainIdea[] = [];
    let collectedRelatedWords: string[] = [];
    let resolvedMode: 'description' | 'two-word' | 'geo' = mode;
    let totalChecked = 0;
    let totalTaken = 0;
    let totalUnknown = 0;

    const mergeRelatedWords = (words: string[]) => {
      const seenW = new Set(collectedRelatedWords.map((w) => w.toLowerCase()));
      for (const w of words) {
        if (!seenW.has(w.toLowerCase())) {
          seenW.add(w.toLowerCase());
          collectedRelatedWords.push(w);
        }
        if (collectedRelatedWords.length >= 12) break;
      }
    };

    let usedProvider: 'cloudflare' | 'gemini' = 'gemini';

    const runBatch = async (
      batchTarget: number,
      isTopUp: boolean,
      angleHint?: string,
    ): Promise<DomainIdea[]> => {
      if (
        !isTopUp &&
        isCloudflareAiConfigured() &&
        batchTarget <= 15 &&
        effectiveLanguages.length === 1 &&
        effectiveLanguages[0] === 'English' &&
        !cleanPrefix &&
        !cleanSuffix
      ) {
        try {
          const cfPrompts = buildCloudflareDomainPrompts({
            mode,
            query: keyword.trim() || undefined,
            part1: isTwoWordMode ? (wordOne?.trim() || effectiveNicheOne) : undefined,
            part2: isTwoWordMode ? (wordTwo?.trim() || effectiveNicheTwo) : undefined,
            country: 'All' as CloudflareCountryFilter,
            cities: isGeoMode ? resolvedCities : undefined,
            jobOrService: isGeoMode ? resolvedJobs.join(', ') || undefined : undefined,
            niche: isGeoMode ? resolvedGeoNiches.join(', ') || undefined : effectiveIndustry,
            extension: tlds[0] ?? '.com',
            maxLength,
          });
          const cfResult = await callCloudflareWorkersAi(cfPrompts, {
            mode,
            excludeDomains: Array.from(seenDomains),
          });
          if (cfResult.ideas.length > 0) {
            usedProvider = 'cloudflare';
            return cfResult.ideas;
          }
        } catch (cfError) {
          const reason =
            cfError instanceof Error ? cfError.message.slice(0, 180) : 'Cloudflare AI error';
          console.warn(`[Alfa Name /api/domains/generate] Cloudflare fallback to Gemini: ${reason}`);
        }
      }

      const sys = [
        buildSystemInstruction(batchTarget, isTopUp),
        angleHint ? `- BATCH DIVERSITY ANGLE: ${angleHint}` : '',
      ]
        .filter(Boolean)
        .join('\n');
      const raw = await callGeminiJson({
        systemInstruction: sys,
        prompt: buildPrompt(batchTarget, Array.from(seenDomains)),
        schema: NAMESTATION_ENGINE_SCHEMA,
        thinkingLevel: 'low',
      });
      const parsed = sanitizeEngineOutput(raw, tlds, maxLength, {
        allowHyphens,
        allowNumbers,
        fallbackMode: mode,
      });
      resolvedMode = parsed.mode;
      mergeRelatedWords(parsed.relatedWords);
      return parsed.domains;
    };

    // For > 30 results, split into parallel diversified batches (~25-35 each)
    // so Gemini stays fast, well within output token limits, and avoids repeats.
    const batchAngles = [
      'Focus on crisp Compound and Exact-Match commercial names starting with strong core nouns.',
      'Focus on Short-Brandable, Blended portmanteaus, and sleek invented coined names.',
      'Focus on action-oriented Prefix and modern Suffix pairings that sound like funded startups.',
      'Focus on creative metaphor, sensory imagery, and distinct lesser-used synonyms.',
    ];

    const totalCandidatesWanted = availableOnly ? Math.min(140, Math.ceil(count * 1.25) + 6) : count;
    const batchSizes: number[] = [];
    let remaining = totalCandidatesWanted;
    while (remaining > 0 && batchSizes.length < 4) {
      const size = Math.min(35, Math.max(10, remaining));
      batchSizes.push(size);
      remaining -= size;
    }

    const batchResults = await Promise.allSettled(
      batchSizes.map((size, idx) =>
        runBatch(size, false, batchSizes.length > 1 ? batchAngles[idx % batchAngles.length] : undefined),
      ),
    );

    const firstCandidates: DomainIdea[] = [];
    let firstError: unknown = null;
    for (const r of batchResults) {
      if (r.status === 'fulfilled') {
        for (const c of r.value) {
          if (!seenDomains.has(c.domain)) {
            seenDomains.add(c.domain);
            firstCandidates.push(c);
          }
        }
      } else if (!firstError) {
        firstError = r.reason;
      }
    }

    if (firstCandidates.length === 0) {
      throw firstError ?? new Error('No valid domain suggestions passed schema validation.');
    }

    const firstCheck = await annotateAndFilterAvailability(firstCandidates, availableOnly);
    availableDomains.push(...firstCheck.domains);
    totalChecked += firstCheck.checkedCount;
    totalTaken += firstCheck.takenCount;
    totalUnknown += firstCheck.unknownCount;

    // Optional top-up round if availableOnly left us short of the requested count
    const maxTimeBudgetMs = count > 30 ? 38000 : 18000;
    if (availableOnly && availableDomains.length < count && Date.now() - startMs < maxTimeBudgetMs) {
      const shortage = count - availableDomains.length;
      const topUpBatches: number[] = [];
      let remTopUp = Math.min(60, shortage + 10);
      while (remTopUp > 0 && topUpBatches.length < 2) {
        topUpBatches.push(Math.min(32, Math.max(10, remTopUp)));
        remTopUp -= 32;
      }

      const topUpSettled = await Promise.allSettled(
        topUpBatches.map((size, idx) =>
          runBatch(
            size,
            true,
            batchAngles[(idx + 2) % batchAngles.length],
          ),
        ),
      );

      const topUpCandidates: DomainIdea[] = [];
      for (const r of topUpSettled) {
        if (r.status === 'fulfilled') {
          for (const c of r.value) {
            if (!seenDomains.has(c.domain)) {
              seenDomains.add(c.domain);
              topUpCandidates.push(c);
            }
          }
        }
      }

      if (topUpCandidates.length > 0) {
        const secondCheck = await annotateAndFilterAvailability(topUpCandidates, true);
        availableDomains.push(...secondCheck.domains);
        totalChecked += secondCheck.checkedCount;
        totalTaken += secondCheck.takenCount;
        totalUnknown += secondCheck.unknownCount;
      }
    }

    const finalDomains = availableDomains.slice(0, count);
    res.json({
      mode: resolvedMode,
      provider: usedProvider,
      relatedWords: collectedRelatedWords,
      suggestions: finalDomains.map((d) => ({
        domain: d.domain,
        sld: d.name,
        tld: d.tld,
        strategy: d.strategy ?? d.style,
        syllables: d.syllables ?? estimateSyllables(d.name),
        rationale: d.rationale,
      })),
      domains: finalDomains,
      checkedCount: totalChecked,
      takenCount: totalTaken,
      unknownCount: totalUnknown,
      availableOnly,
    });
  } catch (error) {
    console.error(`[Alfa Name /generate error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/domains/variations', async (req, res) => {
  if (!checkCaptchaRateLimit('variations', req, 40, 60_000)) {
    res.status(429).json({
      error: 'Too many variation requests. Please wait a minute and try again.',
    });
    return;
  }
  const parsedBody = VariationsRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Invalid variation parameters.',
    });
    return;
  }

  const { seedDomain, seedName, seedTld, keyword, industry, tlds, maxLength, count, availableOnly, languages } =
    parsedBody.data;

  const allowedTlds = tlds && tlds.length > 0 ? tlds : [seedTld, '.com', '.ai', '.io', '.co'];
  const effectiveMaxLength = maxLength ?? 18;
  const candidateCount = availableOnly ? Math.min(20, count + 8) : count;
  const varLanguages = languages && languages.length > 0 ? languages : ['English'];

  const systemInstruction = [
    'You are Alfa Name, an expert brand naming strategist.',
    `Generate exactly ${candidateCount} close, creative variations inspired by the seed domain "${seedDomain}" (root: "${seedName}").`,
    'Explore phonetic cousins, tighter abbreviations, elevated synonyms, alternate TLD pairings, and adjacent compounds that keep the same core brand spirit.',
    varLanguages.length === 1 && varLanguages[0] === 'English'
      ? ''
      : `Generate variations across these languages: ${varLanguages.join(', ')} using strictly ASCII Latin letters (omit accents; romanize Arabic).`,
    availableOnly
      ? 'Favor fresh, inventive variations that are more likely to be unregistered today.'
      : '',
    'Do not return the exact seed domain itself.',
    `Keep every root name strictly ${effectiveMaxLength} characters or fewer.`,
    'Always set availabilityStatus to exactly "Check Availability".',
    'Avoid generic filler prefixes like Get/Try/My/Use unless naturally fitting.',
    'Return ONLY a valid JSON array matching the provided schema.',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = [
    `Seed Domain: ${seedDomain}`,
    `Seed Brand Name: ${seedName}`,
    keyword ? `Original Business Context: ${keyword}` : '',
    industry ? `Industry: ${industry}` : '',
    `Combination Languages: ${varLanguages.join(', ')}`,
    `Preferred TLDs: ${allowedTlds.join(', ')}`,
    `Generate ${candidateCount} distinct close variations.`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const raw = await callGeminiJson({
      systemInstruction,
      prompt,
      schema: DOMAIN_LIST_SCHEMA,
      thinkingLevel: 'low',
    });

    const candidates = sanitizeDomainResults(raw, allowedTlds, effectiveMaxLength).filter(
      (d) => d.domain !== seedDomain.toLowerCase()
    );
    const checked = await annotateAndFilterAvailability(candidates, availableOnly);
    res.json({
      domains: checked.domains.slice(0, count),
      seedDomain,
      checkedCount: checked.checkedCount,
      takenCount: checked.takenCount,
      unknownCount: checked.unknownCount,
      availableOnly,
    });
  } catch (error) {
    console.error(`[Alfa Name /variations error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/domains/analyze', requireHumanVerification, async (req, res) => {
  const parsedBody = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Invalid analysis request.',
    });
    return;
  }

  const { domain, name, tld, style, tagline, rationale, industry, keyword } = parsedBody.data;

  const systemInstruction = [
    'You are Alfa Name, a senior brand identity director and domain naming consultant.',
    'Provide a sharp, practical deep brandability analysis for the given domain name.',
    'For brandDirections, create exactly 3 genuinely distinct aesthetic directions (e.g., restrained editorial, crisp technical, bold expressive) with realistic, harmonious 6-digit hex codes (#RRGGBB) and thoughtful typography pairing descriptions.',
    'For socialPlatforms, provide 4 platform handle format ideas (X, Instagram, LinkedIn, TikTok or GitHub). Note clearly in tips that live handle availability must be checked directly on each platform.',
    'For radioTestScore, rate honestly (1-100) how likely a stranger is to spell the domain correctly after hearing it once on a podcast or radio.',
    'Return ONLY valid JSON matching the schema.',
  ].join('\n');

  const prompt = [
    `Domain: ${domain} (root: "${name}", TLD: "${tld}")`,
    style ? `Naming Style: ${style}` : '',
    tagline ? `Suggested Tagline: ${tagline}` : '',
    rationale ? `Initial Rationale: ${rationale}` : '',
    industry ? `Industry / Niche: ${industry}` : '',
    keyword ? `Business Context: ${keyword}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const raw = await callGeminiJson({
      systemInstruction,
      prompt,
      schema: DEEP_ANALYSIS_SCHEMA,
      thinkingLevel: 'low',
    });

    const parsed = DeepAnalysisSchema.safeParse(raw);
    if (!parsed.success) {
      console.error(
        `[Alfa Name /analyze validation error] ${parsed.error.issues.map((i) => i.path.join('.') + ': ' + i.message).join('; ')}`
      );
      res.status(502).json({
        error: 'The analysis response did not match the expected format. Please try again.',
      });
      return;
    }

    const analysis: DeepAnalysis = {
      ...parsed.data,
      domain: domain.toLowerCase(),
      socialHandle: parsed.data.socialHandle.startsWith('@')
        ? parsed.data.socialHandle
        : `@${parsed.data.socialHandle.replace(/[^a-zA-Z0-9._-]/g, '')}`,
    };

    res.json({ analysis });
  } catch (error) {
    console.error(`[Alfa Name /analyze error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/domains/related-words', async (req, res) => {
  if (!checkCaptchaRateLimit('related-words', req, 60, 60_000)) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute and try again.',
    });
    return;
  }
  const parsedBody = RelatedWordsRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Enter or select a valid niche.',
    });
    return;
  }

  const { niche, excludeWords, count } = parsedBody.data;
  const excludeList = excludeWords && excludeWords.length > 0 ? excludeWords.slice(0, 30) : [];

  const systemInstruction = [
    'You are Alfa Name, a domain naming strategist.',
    `Return a JSON array of exactly ${count} short, high-value, brandable single English words (3 to 9 letters each) strongly associated with the requested niche.`,
    'Words should combine cleanly into memorable two-word domain names (nouns, crisp verbs, or evocative modifiers).',
    'No hyphens, no spaces, no generic filler words like Get, Try, My, Pro, Hub, App, Tech, Online.',
    'Capitalize each word cleanly (e.g., "Ledger", "Vault", "Pulse").',
  ].join('\n');

  const prompt = [
    `Niche: ${niche}`,
    excludeList.length > 0 ? `Do NOT repeat these words: ${excludeList.join(', ')}` : '',
    `Return exactly ${count} single brandable words.`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const raw = await callGeminiJson({
      systemInstruction,
      prompt,
      schema: {
        type: 'array',
        items: { type: 'string' },
      },
      thinkingLevel: 'low',
    });

    if (!Array.isArray(raw)) {
      throw new Error('Expected an array of related words.');
    }

    const seen = new Set(excludeList.map((w) => w.toLowerCase()));
    const words: string[] = [];
    for (const item of raw) {
      if (typeof item !== 'string') continue;
      const clean = item.trim().replace(/[^a-zA-Z]/g, '');
      if (clean.length < 2 || clean.length > 14) continue;
      const lower = clean.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      words.push(clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase());
    }

    if (words.length === 0) {
      throw new Error('No valid related words returned.');
    }

    res.json({ words: words.slice(0, count), niche });
  } catch (error) {
    console.error(`[Alfa Name /related-words error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/domains/check-bulk', async (req, res) => {
  if (!checkCaptchaRateLimit('check-bulk', req, 60, 60_000)) {
    res.status(429).json({
      error: 'Too many availability checks. Please wait a minute and try again.',
    });
    return;
  }
  const parsedBody = BulkCheckRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Provide between 1 and 50 domains to check.',
    });
    return;
  }

  const seen = new Set<string>();
  const validDomains: string[] = [];
  let skippedInvalidCount = 0;

  for (const raw of parsedBody.data.domains) {
    const normalized = raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/\s+/g, '');
    if (!DOMAIN_HOSTNAME_REGEX.test(normalized)) {
      skippedInvalidCount++;
      continue;
    }
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    validDomains.push(normalized);
  }

  if (validDomains.length === 0) {
    res.status(400).json({
      error: 'No valid domain names found. Use format like "example.com".',
    });
    return;
  }

  const results = new Array<BulkCheckResultItem>(validDomains.length);
  let availableCount = 0;
  let takenCount = 0;
  let unknownCount = 0;

  const concurrency = 6;
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < validDomains.length) {
      const idx = nextIndex++;
      const domain = validDomains[idx];
      const dotIdx = domain.lastIndexOf('.');
      const name = dotIdx >= 0 ? domain.slice(0, dotIdx) : domain;
      const tld = dotIdx >= 0 ? domain.slice(dotIdx) : '';
      const availability = await checkDomainAvailability(domain);
      if (availability.status === 'Available' || availability.status === 'Likely Available') {
        availableCount++;
      } else if (availability.status === 'Taken') {
        takenCount++;
      } else {
        unknownCount++;
      }
      results[idx] = {
        domain,
        name,
        tld,
        availabilityStatus: availability.status,
        availabilitySource: availability.source,
      };
    }
  }

  try {
    await Promise.all(
      Array.from({ length: Math.min(concurrency, validDomains.length) }, () => worker())
    );
    res.json({
      results,
      checkedCount: results.length,
      availableCount,
      takenCount,
      unknownCount,
      skippedInvalidCount,
    });
  } catch (error) {
    console.error(`[Alfa Name /check-bulk error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.get('/api/domains/find-buyers/providers', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
  );
  const mapsConfigured = Boolean(
    (process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '').trim(),
  );
  res.json({
    geminiConfigured,
    mapsConfigured,
    googleSearchOnly: true,
    cloudflareConfigured: false,
  });
});

app.post('/api/domains/find-buyers', async (req, res) => {
  if (!checkCaptchaRateLimit('find-buyers', req, 15, 60_000)) {
    res.status(429).json({
      error: 'Too many buyer research requests. Please wait a minute and try again.',
    });
    return;
  }

  const parsedBody = FindBuyersRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Enter a valid domain name like coldrealty.com.',
    });
    return;
  }

  const normalizedDomain = normalizeBuyerDomain(parsedBody.data.domain);
  if (!BUYER_HOSTNAME_REGEX.test(normalizedDomain)) {
    res.status(400).json({
      error: 'Enter a valid domain name like coldrealty.com.',
    });
    return;
  }

  try {
    const report = await runOutboundBuyerResearch({
      getGeminiClient,
      domain: normalizedDomain,
      keywords: parsedBody.data.keywords,
      maxResults: parsedBody.data.maxResults,
      provider: parsedBody.data.provider,
    });
    res.json(report);
  } catch (error) {
    console.error(`[Alfa Name /find-buyers error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/domains/find-geo-buyers', async (req, res) => {
  if (!checkCaptchaRateLimit('find-geo-buyers', req, 15, 60_000)) {
    res.status(429).json({
      error: 'Too many Google Maps buyer requests. Please wait a minute and try again.',
    });
    return;
  }

  const parsedBody = FindGeoBuyersRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error:
        parsedBody.error.issues[0]?.message ||
        'Enter a geo domain name or both a business niche/service and city.',
    });
    return;
  }

  const rawDomain = parsedBody.data.domain ? normalizeBuyerDomain(parsedBody.data.domain) : '';
  const validDomain = rawDomain && BUYER_HOSTNAME_REGEX.test(rawDomain) ? rawDomain : undefined;
  const extracted = validDomain ? extractGeoDomainParts(validDomain) : { city: '', service: '' };
  const service = (parsedBody.data.service?.trim() || extracted.service).trim();
  const city = (parsedBody.data.city?.trim() || extracted.city).trim();

  if (service.length < 2 || city.length < 2) {
    res.status(400).json({
      error:
        'Specify both the local business niche/service (e.g. Plumber) and the city/location (e.g. Austin, TX).',
    });
    return;
  }

  const apiKey = (
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();
  if (!apiKey) {
    res.status(503).json({
      error: 'Google Maps API key is not configured on the server.',
    });
    return;
  }

  try {
    const result = await runGeoMapsBuyerSearch({
      apiKey,
      domain: validDomain,
      service,
      city,
      onlyWithEmails: parsedBody.data.onlyWithEmails,
    });
    res.json(result);
  } catch (error) {
    console.error(`[Alfa Name /find-geo-buyers error] ${formatErrorForLog(error)}`);
    if (error instanceof GoogleMapsApiError) {
      res.status(error.statusCode).json({
        error: error.message,
        quotaExceeded: error.quotaExceeded,
        referrerBlocked: error.referrerBlocked,
      });
      return;
    }
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/domains/enrich-geo-emails', async (req, res) => {
  if (!checkCaptchaRateLimit('enrich-geo-emails', req, 20, 60_000)) {
    res.status(429).json({
      error: 'Too many email enrichment requests. Please wait a minute and try again.',
    });
    return;
  }

  const parsedBody = EnrichGeoEmailsRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Invalid Google Maps place payload.',
    });
    return;
  }

  const rawDomain = parsedBody.data.domain ? normalizeBuyerDomain(parsedBody.data.domain) : '';
  const validDomain = rawDomain && BUYER_HOSTNAME_REGEX.test(rawDomain) ? rawDomain : undefined;

  try {
    const result = await enrichPlacesWithEmails({
      places: parsedBody.data.places,
      query: `${parsedBody.data.service} in ${parsedBody.data.city}`.trim(),
      domain: validDomain,
      service: parsedBody.data.service.trim(),
      city: parsedBody.data.city.trim(),
      onlyWithEmails: parsedBody.data.onlyWithEmails,
    });
    res.json(result);
  } catch (error) {
    console.error(`[Alfa Name /enrich-geo-emails error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.post('/api/domains/appraise', requireHumanVerification, async (req, res) => {
  const parsedBody = AppraiseRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Enter a valid domain name like example.com.',
    });
    return;
  }

  const normalizedDomain = normalizeAppraisalDomain(parsedBody.data.domain);

  if (!DOMAIN_HOSTNAME_REGEX.test(normalizedDomain)) {
    res.status(400).json({
      error: 'Please enter a valid domain name with an extension (e.g., mintflow.com).',
    });
    return;
  }

  try {
    const { tld } = splitDomainWithTld(normalizedDomain);
    const { keywords } = extractAppraisalKeywords(normalizedDomain);

    const customSales: ComparableSale[] = (parsedBody.data.importedComps ?? [])
      .map((item) => ({
        domain: normalizeAppraisalDomain(item.domain),
        price: Math.round(item.price),
        date: item.date.slice(0, 32),
        venue: item.venue.slice(0, 64),
        source: 'namebio-csv' as const,
      }))
      .filter((item) => DOMAIN_HOSTNAME_REGEX.test(item.domain) && item.price > 0);

    const [namebioSignals, availability] = await Promise.all([
      getNameBioValuationSignals(keywords, tld),
      checkDomainAvailability(normalizedDomain),
    ]);

    const { appraisal, metrics, valuationBreakdown } = computeMarketCalibratedAppraisal(
      normalizedDomain,
      {
        customSales,
        retailStatsByKeyword: namebioSignals.retailByKeyword,
        tldStats: namebioSignals.tldStats,
        comStats: namebioSignals.comStats,
      },
    );

    res.json({
      appraisal,
      availabilityStatus: availability.status,
      availabilitySource: availability.source,
      metrics,
      valuationBreakdown,
      namebioSnapshot: namebioSignals,
      appraisedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error(`[Alfa Name /appraise error] ${formatErrorForLog(error)}`);
    const { status, message } = mapApiError(error);
    res.status(status).json({ error: message });
  }
});

app.get('/google67f5c4ed4baee823.html', (_req, res) => {
  res
    .type('text/html; charset=utf-8')
    .send('google-site-verification: google67f5c4ed4baee823.html');
});

app.get('/api/namebio/retailstats', async (req, res) => {
  const keyword = typeof req.query.keyword === 'string' ? req.query.keyword : '';
  try {
    const payload = await getRetailStats(keyword);
    res
      .set('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=3600')
      .json(payload);
  } catch (err) {
    if (err instanceof NameBioError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(502).json({ error: 'Failed to fetch keyword sales stats from NameBio.' });
  }
});

app.get('/api/namebio/tldstats', async (req, res) => {
  const extension =
    typeof req.query.extension === 'string'
      ? req.query.extension
      : typeof req.query.tld === 'string'
        ? req.query.tld
        : '';
  try {
    const payload = await getTldStats(extension);
    res
      .set('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=3600')
      .json(payload);
  } catch (err) {
    if (err instanceof NameBioError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(502).json({ error: 'Failed to fetch TLD sales stats from NameBio.' });
  }
});

app.get('/api/news/domains', async (req, res) => {
  const topic = typeof req.query.topic === 'string' ? req.query.topic : 'all';
  const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
  try {
    const payload = await fetchGoogleDomainNews(topic, forceRefresh);
    res
      .set('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=600')
      .json(payload);
  } catch (error) {
    console.error(`[Alfa Name /api/news/domains error] ${formatErrorForLog(error)}`);
    res.status(502).json({
      error: 'Unable to fetch Google News domain headlines right now.',
    });
  }
});

app.get('/api/articles/dynamic', (_req, res) => {
  try {
    const articles = getPublishedArticles();
    res.json({ articles, queue: getArticleQueue() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load dynamic articles.' });
  }
});

app.get('/api/cron/publish-article', async (req, res) => {
  const authHeader = req.headers.authorization ?? '';
  const cronSecret = process.env.CRON_SECRET?.trim();
  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (cronSecret && bearerToken !== cronSecret) {
    res.status(401).json({ error: 'Unauthorized: invalid or missing CRON_SECRET Bearer token.' });
    return;
  }

  try {
    const result = await runPublishPipeline();
    res.json(result);
  } catch (err) {
    console.error('[Cron Publish Error]', err);
    res.status(500).json({ success: false, message: err instanceof Error ? err.message : 'Cron execution failed.' });
  }
});

app.post('/api/cron/publish-article', async (req, res) => {
  const authHeader = req.headers.authorization ?? '';
  const cronSecret = process.env.CRON_SECRET?.trim();
  const bearerToken = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (cronSecret && bearerToken !== cronSecret) {
    res.status(401).json({ error: 'Unauthorized: invalid or missing CRON_SECRET Bearer token.' });
    return;
  }

  try {
    const result = await runPublishPipeline();
    res.json(result);
  } catch (err) {
    console.error('[Cron Publish Error]', err);
    res.status(500).json({ success: false, message: err instanceof Error ? err.message : 'Cron execution failed.' });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/robots.txt', (_req, res) => {
  res.type('text/plain; charset=utf-8').send(generateRobotsTxt(SITE_ORIGIN));
});

app.get('/sitemap.xml', (_req, res) => {
  res.type('application/xml; charset=utf-8').send(generateSitemapXml(SITE_ORIGIN));
});

app.get(['/rss.xml', '/feed.xml'], (_req, res) => {
  res
    .type('application/rss+xml; charset=utf-8')
    .set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600')
    .send(generateRssXml(SITE_ORIGIN));
});

app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

function shouldInjectSeoHtml(req: express.Request): boolean {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const p = req.path;
  if (
    p.startsWith('/api/') ||
    p.startsWith('/assets/') ||
    p.startsWith('/src/') ||
    p.startsWith('/@') ||
    p.startsWith('/node_modules/') ||
    p === '/robots.txt' ||
    p === '/sitemap.xml' ||
    p === '/rss.xml' ||
    p === '/feed.xml' ||
    p === '/favicon.ico' ||
    p.endsWith('.html')
  ) {
    return false;
  }
  if (/\.[a-z0-9]{2,8}$/i.test(p)) return false;
  const accept = req.headers.accept ?? '';
  return accept.includes('text/html') || accept.includes('*/*') || accept === '';
}

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd && !process.env.VERCEL) {
    const vitePkg = 'vite';
    const { createServer: createViteServer } = await import(/* @vite-ignore */ vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    const indexPath = path.resolve(__dirname, 'index.html');

    app.use(async (req, res, next) => {
      if (!shouldInjectSeoHtml(req)) return next();
      try {
        const rawTemplate = await fs.promises.readFile(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const { html, statusCode } = injectRouteSeoHtml(transformed, req.path, SITE_ORIGIN);
        res.status(statusCode).type('text/html; charset=utf-8').send(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath, { index: false }));
      app.get('*', async (req, res, next) => {
        if (req.path.startsWith('/api/')) return next();
        try {
          const template = await fs.promises.readFile(distIndexPath, 'utf-8');
          const { html, statusCode } = injectRouteSeoHtml(template, req.path, SITE_ORIGIN);
          res.status(statusCode).type('text/html; charset=utf-8').send(html);
        } catch (err) {
          next(err);
        }
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Alfa Name server running on http://localhost:${PORT}`);
    warmDefaultTldCache();
  });
}

export { app };

const isDirectEntry =
  !process.env.VERCEL &&
  Boolean(__filename) &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  startServer().catch((err) => {
    console.error('Failed to start Alfa Name server:', err);
    process.exit(1);
  });
}
