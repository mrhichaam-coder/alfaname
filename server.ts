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
  DeepAnalysisSchema,
  DomainAppraisalSchema,
  DomainIdeaSchema,
  GenerateRequestSchema,
  RelatedWordsRequestSchema,
  VariationsRequestSchema,
  type AppraisalMetrics,
  type AvailabilityStatus,
  type BulkCheckResultItem,
  type DeepAnalysis,
  type DomainAppraisal,
  type DomainIdea,
} from './shared/domainTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
  if (lower.includes('resource_exhausted') || lower.includes('rate limit') || errObj?.status === 429) {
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
  return {
    status: errObj?.statusCode && errObj.statusCode >= 400 && errObj.statusCode < 600 ? errObj.statusCode : 500,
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

const DOMAIN_APPRAISAL_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    domain: { type: 'string' },
    estimatedValueLow: {
      type: 'integer',
      description: 'Conservative wholesale/floor USD valuation integer.',
    },
    estimatedValueMid: {
      type: 'integer',
      description: 'Realistic fair market USD valuation midpoint integer.',
    },
    estimatedValueHigh: {
      type: 'integer',
      description: 'End-buyer retail ceiling USD valuation integer.',
    },
    tier: {
      type: 'string',
      description:
        'Must be one of: "Hand-Reg / Starter", "Brandable Mid", "Commercial Strong", "Premium Asset", "Ultra-Premium".',
    },
    overallScore: { type: 'integer', description: 'Integer 1-100 overall domain quality score.' },
    brandScore: { type: 'integer', description: 'Integer 1-100 brandability & memorability score.' },
    seoCommercialScore: { type: 'integer', description: 'Integer 1-100 commercial intent & keyword strength score.' },
    liquidityScore: { type: 'integer', description: 'Integer 1-100 investor/resale liquidity score.' },
    tldPowerScore: { type: 'integer', description: 'Integer 1-100 extension authority & buyer trust score.' },
    radioTestScore: { type: 'integer', description: 'Integer 1-100 audio spelling clarity score.' },
    valuationSummary: {
      type: 'string',
      description: '2 clear sentences explaining why the domain sits in this price band and who the ideal acquirer is.',
    },
    buyerPersonas: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 concrete types of businesses or end-buyers likely to acquire this domain.',
    },
    valueDrivers: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 5 concise positive valuation factors.',
    },
    valueRisks: {
      type: 'array',
      items: { type: 'string' },
      description: '1 to 4 realistic valuation limitations or risks.',
    },
    monetizationAngles: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 practical use cases or monetization strategies.',
    },
    comparablePatterns: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          archetype: {
            type: 'string',
            description: 'Market archetype or pattern benchmark (do not claim fabricated live transactions), e.g. "4-letter pronounceable .com" or "US City + Service .com".',
          },
          priceBand: {
            type: 'string',
            description: 'Typical aftermarket range, e.g. "$1,500 – $4,500".',
          },
          note: {
            type: 'string',
            description: '1 short sentence explaining how the subject domain compares to this pattern.',
          },
        },
        required: ['archetype', 'priceBand', 'note'],
      },
      description: '2 to 4 market pattern benchmarks for pricing context.',
    },
  },
  required: [
    'domain',
    'estimatedValueLow',
    'estimatedValueMid',
    'estimatedValueHigh',
    'tier',
    'overallScore',
    'brandScore',
    'seoCommercialScore',
    'liquidityScore',
    'tldPowerScore',
    'radioTestScore',
    'valuationSummary',
    'buyerPersonas',
    'valueDrivers',
    'valueRisks',
    'monetizationAngles',
    'comparablePatterns',
  ],
};

function computeAppraisalMetrics(domain: string): AppraisalMetrics {
  const dotIdx = domain.indexOf('.');
  const root = dotIdx >= 0 ? domain.slice(0, dotIdx) : domain;
  const tld = dotIdx >= 0 ? domain.slice(dotIdx) : '';
  const hasHyphen = root.includes('-');
  const hasNumber = /\d/.test(root);

  let pattern = 'Brandable Word / Compound';
  if (hasHyphen && hasNumber) pattern = 'Hyphenated Alphanumeric';
  else if (hasHyphen) pattern = 'Hyphenated Phrase';
  else if (hasNumber) pattern = 'Alphanumeric Mix';
  else if (root.length <= 4) pattern = `${root.length}-Char Short / Acronym`;
  else if (root.length <= 6) pattern = 'Short Pronounceable';
  else if (root.length >= 14) pattern = 'Multi-Word / Descriptive';

  const tldLower = tld.toLowerCase();
  let tldTier = 'Specialty / Niche TLD';
  if (tldLower === '.com') tldTier = 'Tier 1 Global Standard (.com)';
  else if (tldLower === '.ai' || tldLower === '.io') tldTier = 'Tier 1 Tech / Startup TLD';
  else if (tldLower === '.co' || tldLower === '.net' || tldLower === '.org') {
    tldTier = 'Tier 2 Established Extension';
  } else if (tldLower === '.app' || tldLower === '.dev' || tldLower === '.shop') {
    tldTier = 'Tier 2 Vertical Extension';
  }

  return {
    root,
    tld,
    length: root.length,
    hasHyphen,
    hasNumber,
    pattern,
    tldTier,
  };
}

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

const DOMAIN_HOSTNAME_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z]{2,12}$/;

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

  const dotIdx = domain.lastIndexOf('.');
  const tld = dotIdx >= 0 ? domain.slice(dotIdx) : '';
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

  const concurrency = 6;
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
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.post('/api/domains/generate', async (req, res) => {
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
    wordOneNiche,
    wordOneCustomNiche,
    wordTwo,
    wordTwoNiche,
    wordTwoCustomNiche,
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

  const orderRule =
    wordOrder === 'Word 1 + Word 2'
      ? '- Always place the Word 1 concept FIRST and the Word 2 concept SECOND.'
      : wordOrder === 'Word 2 + Word 1'
        ? '- Always place the Word 2 concept FIRST and the Word 1 concept SECOND.'
        : '- You may combine Word 1 and Word 2 in whichever order sounds most natural and brandable.';

  const geoOrderRule =
    geoOrder === 'City + Service'
      ? '- Always place the CITY name FIRST and the JOB/SERVICE/NICHE keyword SECOND (e.g., AustinPlumber.com).'
      : geoOrder === 'Service + City'
        ? '- Always place the JOB/SERVICE/NICHE keyword FIRST and the CITY name SECOND (e.g., PlumberAustin.com).'
        : '- Place the City and Job/Service/Niche in whichever order sounds most natural and commercially valuable.';

  const buildSystemInstruction = (targetCount: number, isTopUp: boolean) =>
    [
      'You are Alfa Name, an expert brand naming strategist and domain investor.',
      'Generate original, memorable, commercially viable domain name ideas in strict JSON format.',
      'Rules:',
      '- Return ONLY a valid JSON array matching the provided schema.',
      `- Return exactly ${targetCount} distinct domain names.`,
      `- Every root name (excluding TLD) must be strictly ${maxLength} characters or fewer.`,
      allowHyphens
        ? '- Hyphens are allowed inside root names when they improve clarity (never leading or trailing hyphens).'
        : '- Do NOT use hyphens in any root name.',
      allowNumbers
        ? '- Digits/numbers are allowed inside root names when natural and brandable.'
        : '- Do NOT use digits/numbers in any root name.',
      cleanPrefix ? `- Start every root name with the prefix "${cleanPrefix}".` : '',
      cleanSuffix ? `- End every root name with the suffix "${cleanSuffix}".` : '',
      `- Distribute suggestions thoughtfully across the requested TLDs: ${tlds.join(', ')}.`,
      languageRule,
      availableOnly
        ? '- AVAILABILITY FOCUS: Prefer fresh, coined, less-common combinations and inventive pairings that are far more likely to be unregistered today.'
        : '',
      isTopUp
        ? '- Earlier common suggestions were already registered. Dig deeper for inventive, original, less-contested names that are still clean and easy to pronounce.'
        : '',
      ...(isGeoMode
        ? [
            '- GEO DOMAIN MODE: Every generated domain MUST be a high-value local/geo domain combining one of the selected cities with one of the selected jobs/services or industry niches.',
            `- Cities to use (US, UK, Australia, Canada, Spain, Portugal, Italy, France, UAE / custom): ${resolvedCities.join(', ')}.`,
            resolvedJobs.length > 0
              ? `- Jobs / Services to use: ${resolvedJobs.join(', ')}.`
              : '',
            resolvedGeoNiches.length > 0
              ? `- Niches / Industries to use or extract high-intent local keywords from: ${resolvedGeoNiches.join(', ')}.`
              : '',
            geoOrderRule,
            '- Set style to "Geo + Job" or "Geo + Niche" depending on the pairing.',
            '- Favor clean exact-match or strong buyer-intent service keywords ideal for local lead generation and end-user sales.',
            '- Score seoScore higher for exact-match high-search local combinations.',
          ].filter(Boolean)
        : isTwoWordMode
          ? [
              '- TWO-WORD DUAL-NICHE MODE: Every generated domain MUST fuse exactly TWO meaningful words (or a very tight recognizable two-word compound/blend).',
              `- Slot 1 represents the niche "${effectiveNicheOne}"${wordOne?.trim() ? ` anchored around the word "${wordOne.trim()}" (use it directly or closely related variations/synonyms from that niche)` : ' (choose crisp, high-value brandable words from this niche)'}.`,
              `- Slot 2 represents the niche "${effectiveNicheTwo}"${wordTwo?.trim() ? ` anchored around the word "${wordTwo.trim()}" (use it directly or closely related variations/synonyms from that niche)` : ' (choose crisp, high-value brandable words from this niche)'}.`,
              orderRule,
              '- Clearly explain in each rationale how the two words bridge both niches.',
            ]
          : [
              `- Distribute suggestions across the requested naming styles: ${styles.join(', ')}.`,
            ]),
      allowPrefixSuffix || isTwoWordMode || isGeoMode
        ? '- Avoid lazy generic filler words (avoid Get, Try, My, Go, Use, Hey, Online, World) unless explicitly provided by the user.'
        : '- IMPORTANT: Do NOT use lazy generic filler prefixes or suffixes (avoid Get, Try, My, Go, Use, Hey, Pro, HQ, Hub, Lab, Labs, Ify, Zone, Spot, Nest, Base, Co, App, Tech, Online, World) because Prefix/Suffix style was NOT selected.',
      '- Never claim or simulate live DNS/WHOIS availability; ALWAYS set availabilityStatus to exactly "Check Availability". The server performs live RDAP/DNS checks afterward.',
      '- Score brandabilityScore realistically (spread scores meaningfully based on actual memorability, spelling ease, syllables, and radio-test clarity — not every name is a 95).',
      '- Score seoScore realistically based on genuine keyword relevance and search intent.',
      '- Make taglines crisp (4 to 6 words) and rationale concise (1 clear sentence).',
      '- Avoid trademarked major brand names.',
    ]
      .filter(Boolean)
      .join('\n');

  const buildPrompt = (targetCount: number, excluded: string[]) => {
    const excludeClauseLocal =
      excluded.length > 0
        ? `\nDo NOT repeat any of these already-generated domains: ${excluded.slice(0, 80).join(', ')}.`
        : '';

    return isGeoMode
      ? [
          'Mode: Dedicated Geo Domain Generator',
          `Selected Cities: ${resolvedCities.join(', ')}`,
          resolvedJobs.length > 0 ? `Selected Jobs / Services: ${resolvedJobs.join(', ')}` : '',
          resolvedGeoNiches.length > 0 ? `Selected Niches: ${resolvedGeoNiches.join(', ')}` : '',
          `Preferred Order: ${geoOrder}`,
          `Combination Languages: ${effectiveLanguages.join(', ')}`,
          `Preferred TLDs: ${tlds.join(', ')}`,
          `Maximum Root Length (excluding TLD): ${maxLength} characters`,
          `Quantity: ${targetCount} unique geo domain ideas`,
          excludeClauseLocal,
        ]
          .filter(Boolean)
          .join('\n')
      : isTwoWordMode
        ? [
            'Mode: Two-Word Dual-Niche Combination',
            `Word 1 Slot: ${wordOne?.trim() ? `"${wordOne.trim()}"` : '(AI choose strong word)'} — Niche 1: ${effectiveNicheOne}`,
            `Word 2 Slot: ${wordTwo?.trim() ? `"${wordTwo.trim()}"` : '(AI choose strong word)'} — Niche 2: ${effectiveNicheTwo}`,
            `Combination Order: ${wordOrder}`,
            keyword.trim() ? `Extra Context: ${keyword.trim()}` : '',
            `Preferred TLDs: ${tlds.join(', ')}`,
            `Combination Languages: ${effectiveLanguages.join(', ')}`,
            `Maximum Root Length (excluding TLD): ${maxLength} characters`,
            `Quantity: ${targetCount} unique two-word domain ideas`,
            excludeClauseLocal,
          ]
            .filter(Boolean)
            .join('\n')
        : [
            `Business / Keyword Description: ${keyword}`,
            `Industry / Niche: ${effectiveIndustry}`,
            `Naming Styles: ${styles.join(', ')}`,
            `Preferred TLDs: ${tlds.join(', ')}`,
            `Combination Languages: ${effectiveLanguages.join(', ')}`,
            `Maximum Root Length (excluding TLD): ${maxLength} characters`,
            cleanPrefix ? `Required Prefix: ${cleanPrefix}` : '',
            cleanSuffix ? `Required Suffix: ${cleanSuffix}` : '',
            `Quantity: ${targetCount} unique domain ideas`,
            excludeClauseLocal,
          ]
            .filter(Boolean)
            .join('\n');
  };

  try {
    const startMs = Date.now();
    const targetCandidateCount = availableOnly ? Math.min(35, count + 6) : count;
    const seenExcluded = new Set<string>((excludeDomains ?? []).map((d) => d.toLowerCase()));
    const availableDomains: DomainIdea[] = [];
    let totalChecked = 0;
    let totalTaken = 0;
    let totalUnknown = 0;

    // Round 1
    const rawFirst = await callGeminiJson({
      systemInstruction: buildSystemInstruction(targetCandidateCount, false),
      prompt: buildPrompt(targetCandidateCount, Array.from(seenExcluded)),
      schema: DOMAIN_LIST_SCHEMA,
      thinkingLevel: 'low',
    });

    const firstCandidates = sanitizeDomainResults(rawFirst, tlds, maxLength, {
      allowHyphens,
      allowNumbers,
    });
    for (const c of firstCandidates) seenExcluded.add(c.domain);

    const firstCheck = await annotateAndFilterAvailability(firstCandidates, availableOnly);
    availableDomains.push(...firstCheck.domains);
    totalChecked += firstCheck.checkedCount;
    totalTaken += firstCheck.takenCount;
    totalUnknown += firstCheck.unknownCount;

    // Round 2 top-up if availableOnly left us short of the requested count and Round 1 was fast
    if (availableOnly && availableDomains.length < count && Date.now() - startMs < 15000) {
      const shortage = count - availableDomains.length;
      const topUpCount = Math.min(20, Math.max(10, shortage + 6));
      try {
        const rawTopUp = await callGeminiJson({
          systemInstruction: buildSystemInstruction(topUpCount, true),
          prompt: buildPrompt(topUpCount, Array.from(seenExcluded)),
          schema: DOMAIN_LIST_SCHEMA,
          thinkingLevel: 'low',
        });
        const topUpCandidates = sanitizeDomainResults(rawTopUp, tlds, maxLength, {
          allowHyphens,
          allowNumbers,
        }).filter((c) => !seenExcluded.has(c.domain));
        if (topUpCandidates.length > 0) {
          const secondCheck = await annotateAndFilterAvailability(topUpCandidates, true);
          availableDomains.push(...secondCheck.domains);
          totalChecked += secondCheck.checkedCount;
          totalTaken += secondCheck.takenCount;
          totalUnknown += secondCheck.unknownCount;
        }
      } catch (topUpError) {
        console.warn(`[Alfa Name /generate top-up skipped] ${formatErrorForLog(topUpError)}`);
      }
    }

    res.json({
      domains: availableDomains.slice(0, count),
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

app.post('/api/domains/analyze', async (req, res) => {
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

app.post('/api/domains/appraise', async (req, res) => {
  const parsedBody = AppraiseRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      error: parsedBody.error.issues[0]?.message || 'Enter a valid domain name like example.com.',
    });
    return;
  }

  const normalizedDomain = parsedBody.data.domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '')
    .replace(/\s+/g, '');

  if (!DOMAIN_HOSTNAME_REGEX.test(normalizedDomain)) {
    res.status(400).json({
      error: 'Please enter a valid domain name with an extension (e.g., mintflow.com).',
    });
    return;
  }

  const metrics = computeAppraisalMetrics(normalizedDomain);
  const { industry, context } = parsedBody.data;

  const systemInstruction = [
    'You are Alfa Name, an institutional domain valuation analyst and aftermarket broker.',
    'Provide a realistic, well-calibrated, conservative-to-retail domain name appraisal in strict JSON.',
    'Calibration guidance:',
    '- Hand-registered / newly inventable or long awkward names typically range $10 – $299.',
    '- Clean brandable 2-word .com or crisp 5-8L coinages typically range $500 – $3,500.',
    '- Strong commercial Geo+Service .com or B2B SaaS exact-match .com/.ai typically range $1,200 – $12,000.',
    '- Ultra-short 3L/4L pronounceable .com or category-defining dictionary .com can command $10,000 – $250,000+.',
    '- Non-.com extensions (.net, .org, .co, .xyz, .shop) usually carry a significant discount vs .com unless a strong exact match for .ai/.io tech.',
    '- Penalize hyphens, digits, awkward spelling, or overly long names (>16 chars).',
    '- Ensure estimatedValueLow <= estimatedValueMid <= estimatedValueHigh.',
    '- In comparablePatterns, describe market archetype pricing bands rather than claiming fabricated specific historical transactions.',
    'Return ONLY valid JSON matching the schema.',
  ].join('\n');

  const prompt = [
    `Target Domain: ${normalizedDomain}`,
    `Root Label: "${metrics.root}" (${metrics.length} chars, pattern: ${metrics.pattern})`,
    `Extension: ${metrics.tld} (${metrics.tldTier})`,
    `Contains Hyphen: ${metrics.hasHyphen ? 'Yes' : 'No'} | Contains Number: ${metrics.hasNumber ? 'Yes' : 'No'}`,
    industry ? `Target Industry / Buyer Context: ${industry}` : '',
    context ? `Additional Seller / Buyer Notes: ${context}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const [availability, rawAppraisal] = await Promise.all([
      checkDomainAvailability(normalizedDomain),
      callGeminiJson({
        systemInstruction,
        prompt,
        schema: DOMAIN_APPRAISAL_SCHEMA,
        thinkingLevel: 'low',
      }),
    ]);

    const parsed = DomainAppraisalSchema.safeParse(rawAppraisal);
    if (!parsed.success) {
      console.error(
        `[Alfa Name /appraise validation error] ${parsed.error.issues.map((i) => i.path.join('.') + ': ' + i.message).join('; ')}`
      );
      res.status(502).json({
        error: 'The appraisal response did not match the expected format. Please try again.',
      });
      return;
    }

    const low = Math.min(parsed.data.estimatedValueLow, parsed.data.estimatedValueHigh);
    const high = Math.max(parsed.data.estimatedValueLow, parsed.data.estimatedValueHigh);
    const mid = Math.min(high, Math.max(low, parsed.data.estimatedValueMid));

    const appraisal: DomainAppraisal = {
      ...parsed.data,
      domain: normalizedDomain,
      estimatedValueLow: low,
      estimatedValueMid: mid,
      estimatedValueHigh: high,
    };

    res.json({
      appraisal,
      availabilityStatus: availability.status,
      availabilitySource: availability.source,
      metrics,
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

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Alfa Name server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Alfa Name server:', err);
  process.exit(1);
});
