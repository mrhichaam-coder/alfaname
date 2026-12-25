import { z } from 'zod';
import {
  deduplicateDomainIdeas,
  estimateSyllables,
  GEO_CITIES,
  GEO_COUNTRIES,
  parseDomainIdeasFromAi,
  type DomainIdea,
  type GeoCountry,
} from '../shared/domainTypes.ts';

export const DEFAULT_CLOUDFLARE_MODELS = [
  '@cf/mistralai/mistral-small-3.1-24b-instruct',
  '@cf/meta/llama-4-scout-17b-16e-instruct',
  '@cf/google/gemma-4-26b-a4b-it',
] as const;
const CLOUDFLARE_MODEL_ID_REGEX = /^@[a-z0-9-]+\/[a-z0-9._-]+\/[a-z0-9._-]+$/i;
const CLOUDFLARE_ACCOUNT_ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;
const EXTENSION_REGEX = /^\.[a-z0-9]{2,15}$/i;
const CLEAN_DOMAIN_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:[a-z]{2,24}|xn--[a-z0-9-]{2,59})$/;
const CLOUDFLARE_TIMEOUT_MS = 22000;

function getCloudflareModelCandidates(): string[] {
  const override = process.env.CLOUDFLARE_AI_MODEL?.trim();
  const candidates: string[] = [];
  if (override && CLOUDFLARE_MODEL_ID_REGEX.test(override)) {
    candidates.push(override);
  }
  for (const model of DEFAULT_CLOUDFLARE_MODELS) {
    if (!candidates.includes(model)) {
      candidates.push(model);
    }
  }
  return candidates;
}

export const ALLOWED_CLOUDFLARE_COUNTRIES = [
  'US',
  'UK',
  'Australia',
  'Canada',
  'All',
  ...GEO_COUNTRIES.filter(
    (c): c is Exclude<GeoCountry, 'US' | 'UK' | 'Australia' | 'Canada'> =>
      c !== 'US' && c !== 'UK' && c !== 'Australia' && c !== 'Canada',
  ),
] as const;

export type CloudflareCountryFilter = (typeof ALLOWED_CLOUDFLARE_COUNTRIES)[number];

export const CloudflareGenerateRequestSchema = z
  .object({
    mode: z.enum(['description', 'two-word', 'geo']).default('description'),
    query: z.string().trim().max(1200).optional(),
    keyword: z.string().trim().max(1200).optional(),
    description: z.string().trim().max(1200).optional(),
    part1: z.string().trim().max(160).optional(),
    part2: z.string().trim().max(160).optional(),
    country: z.enum(ALLOWED_CLOUDFLARE_COUNTRIES).default('All'),
    cities: z.array(z.string().trim().min(1).max(60)).max(25).optional(),
    jobOrService: z.string().trim().max(160).optional(),
    niche: z.string().trim().max(160).optional(),
    extension: z.string().trim().max(20).optional(),
    maxLength: z.number().int().min(6).max(40).optional(),
  })
  .superRefine((data, ctx) => {
    const hasQuery = Boolean(
      (data.query && data.query.trim().length >= 1) ||
        (data.keyword && data.keyword.trim().length >= 1) ||
        (data.description && data.description.trim().length >= 1),
    );
    const hasTwoWord = Boolean(data.part1?.trim() || data.part2?.trim() || data.niche?.trim());
    const hasGeo = Boolean(
      data.jobOrService?.trim() ||
        data.niche?.trim() ||
        (data.cities && data.cities.length > 0) ||
        hasQuery,
    );

    if (data.mode === 'description' && !hasQuery && !data.niche?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide a business description or keyword for description mode.',
      });
    } else if (data.mode === 'two-word' && !hasTwoWord && !hasQuery) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide Part 1, Part 2, a niche, or a keyword for two-word mode.',
      });
    } else if (data.mode === 'geo' && !hasGeo) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide a job/service, niche, city, or keyword for geo mode.',
      });
    }
  });

export type CloudflareGenerateRequest = z.infer<typeof CloudflareGenerateRequestSchema>;

export interface BuiltDomainPrompts {
  systemPrompt: string;
  userPrompt: string;
  extension: string;
  country: CloudflareCountryFilter;
}

export class CloudflareAiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'CloudflareAiError';
    this.statusCode = statusCode;
  }
}

export function normalizeExtension(raw?: string): string {
  const cleaned = (raw ?? '.com').trim().toLowerCase();
  if (!cleaned) return '.com';
  const withDot = cleaned.startsWith('.') ? cleaned : `.${cleaned}`;
  return EXTENSION_REGEX.test(withDot) ? withDot : '.com';
}

export function isCloudflareAiConfigured(): boolean {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? '';
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() ?? '';
  return CLOUDFLARE_ACCOUNT_ID_REGEX.test(accountId) && apiToken.length > 0;
}

const JSON_ARRAY_INSTRUCTION =
  'Return ONLY a valid JSON array of 10 domain name strings (e.g., ["example.com"]). No markdown, no explanations, no extra text.';

function sampleCountryCities(country: CloudflareCountryFilter, limit = 14): string[] {
  if (country === 'All') {
    return [
      ...GEO_CITIES.US.slice(0, 4),
      ...GEO_CITIES.UK.slice(0, 3),
      ...GEO_CITIES.Australia.slice(0, 3),
      ...GEO_CITIES.Canada.slice(0, 3),
    ];
  }
  const pool = GEO_CITIES[country as GeoCountry] ?? GEO_CITIES.US;
  return [...pool.slice(0, limit)];
}

export function buildCloudflareDomainPrompts(
  input: CloudflareGenerateRequest,
): BuiltDomainPrompts {
  const extension = normalizeExtension(input.extension);
  const queryText = (input.query || input.description || input.keyword || '').trim();
  const part1 = input.part1?.trim() ?? '';
  const part2 = input.part2?.trim() ?? '';
  const country = input.country ?? 'All';
  const jobOrService = input.jobOrService?.trim() ?? '';
  const niche = input.niche?.trim() ?? '';
  const maxLength = input.maxLength ?? 22;

  if (input.mode === 'two-word') {
    const systemPrompt = [
      'You are an expert brand naming strategist specializing in crisp two-word compound domain names.',
      `Generate 10 clean, memorable, pronounceable two-word compound domain names using the ${extension} extension.`,
      `Keep the SLD (before ${extension}) concise (${maxLength} characters or fewer), strictly lowercase ASCII letters only (no hyphens, numbers, spaces, or accents).`,
      'Avoid spammy filler words or trademarked brands.',
      JSON_ARRAY_INSTRUCTION,
    ].join(' ');

    const userParts = [
      'Mode: two-word compound domain generation.',
      part1 ? `Part 1 word/theme: ${part1}.` : '',
      part2 ? `Part 2 word/theme: ${part2}.` : '',
      niche ? `Niche/context: ${niche}.` : '',
      queryText ? `Additional keywords: ${queryText}.` : '',
      `Target extension: ${extension}.`,
      JSON_ARRAY_INSTRUCTION,
    ].filter(Boolean);

    return {
      systemPrompt,
      userPrompt: userParts.join('\n'),
      extension,
      country,
    };
  }

  if (input.mode === 'geo') {
    const providedCities = (input.cities ?? []).map((c) => c.trim()).filter(Boolean);
    const countryCities = sampleCountryCities(country);
    const allowedCountryRule =
      country === 'All'
        ? 'Use major cities/regions across the US, UK, Australia, and Canada (or any explicitly provided cities).'
        : `STRICT COUNTRY FILTER: Every city or region MUST be located in ${country} only. Do NOT use cities from any other country.`;

    const cityListHint =
      providedCities.length > 0
        ? `Prioritize these cities (matching ${country} if applicable): ${providedCities.slice(0, 12).join(', ')}.`
        : `Example ${country === 'All' ? 'cities' : `${country} cities`} to draw from: ${countryCities.join(', ')}.`;

    const serviceContext = [jobOrService, niche, queryText].filter(Boolean).join(' / ') || 'local service';

    const systemPrompt = [
      'You are an expert local SEO domain name strategist.',
      `Generate 10 geo-targeted domain names combining a city/region with a job, service, or niche using the pattern [city][service]${extension} or [service][city]${extension}.`,
      allowedCountryRule,
      `Keep every domain strictly lowercase ASCII letters only (no spaces, hyphens, numbers, or accents), with SLD length ${maxLength} characters or fewer.`,
      JSON_ARRAY_INSTRUCTION,
    ].join(' ');

    const userParts = [
      'Mode: geo-targeted local SEO domain generation.',
      `Country filter: ${country}.`,
      cityListHint,
      jobOrService ? `Job / Service: ${jobOrService}.` : '',
      niche ? `Niche: ${niche}.` : '',
      queryText ? `Additional keywords: ${queryText}.` : '',
      `Service context: ${serviceContext}.`,
      `Target extension: ${extension}.`,
      JSON_ARRAY_INSTRUCTION,
    ].filter(Boolean);

    return {
      systemPrompt,
      userPrompt: userParts.join('\n'),
      extension,
      country,
    };
  }

  const systemPrompt = [
    'You are an expert startup brand naming strategist.',
    `Generate 10 short, brandable, memorable domain names matching the business description using the ${extension} extension.`,
    `Keep the SLD (before ${extension}) concise (${maxLength} characters or fewer), strictly lowercase ASCII letters only (no hyphens, numbers, spaces, or accents), and easy to pronounce on first read.`,
    'Avoid trademarked brands or awkward combinations.',
    JSON_ARRAY_INSTRUCTION,
  ].join(' ');

  const userParts = [
    'Mode: description-based brandable domain generation.',
    queryText ? `Business description / keywords: ${queryText}.` : '',
    niche ? `Industry / niche: ${niche}.` : '',
    `Target extension: ${extension}.`,
    JSON_ARRAY_INSTRUCTION,
  ].filter(Boolean);

  return {
    systemPrompt,
    userPrompt: userParts.join('\n'),
    extension,
    country,
  };
}

/**
 * Strips `<think>...</think>` blocks (Qwen 3 reasoning output) and markdown
 * code fences (```json / ```) before extracting a JSON array string if needed.
 */
export function stripThinkingAndFences(raw: string): string {
  let cleaned = raw
    .replace(/<(?:think|thought)>[\s\S]*?<\/(?:think|thought)>/gi, '')
    .trim();

  if (cleaned.startsWith('```')) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  } else {
    const fencedMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fencedMatch) {
      cleaned = fencedMatch[1].trim();
    }
  }

  if (!cleaned.startsWith('[') && !cleaned.startsWith('{')) {
    const arrayStart = cleaned.indexOf('[');
    const arrayEnd = cleaned.lastIndexOf(']');
    if (arrayStart !== -1 && arrayEnd > arrayStart) {
      cleaned = cleaned.slice(arrayStart, arrayEnd + 1).trim();
    }
  }

  return cleaned;
}

function normalizeSingleDomainString(rawValue: string, defaultExtension: string): string | null {
  let candidate = rawValue
    .trim()
    .toLowerCase()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .replace(/\s+/g, '');

  if (!candidate) return null;

  if (!candidate.includes('.')) {
    const cleanedSld = candidate.replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '');
    if (cleanedSld.length < 2) return null;
    candidate = `${cleanedSld}${defaultExtension}`;
  } else {
    const parts = candidate.split('.');
    const sld = (parts[0] ?? '').replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '');
    const tld = parts
      .slice(1)
      .join('.')
      .replace(/[^a-z0-9.-]/g, '')
      .replace(/^\.+|\.+$/g, '');
    if (sld.length < 2 || !tld) return null;
    candidate = `${sld}.${tld}`;
  }

  if (!CLEAN_DOMAIN_REGEX.test(candidate)) return null;
  return candidate;
}

function toDisplayName(sld: string): string {
  if (!sld) return 'Brand';
  return sld.charAt(0).toUpperCase() + sld.slice(1);
}

/**
 * Converts a parsed list of domain strings (or objects containing `domain`)
 * into validated, deduplicated DomainIdea objects via the existing helpers
 * in `shared/domainTypes.ts`.
 */
export function domainStringsToDomainIdeas(
  rawValue: unknown,
  options: {
    defaultExtension: string;
    mode: 'description' | 'two-word' | 'geo';
    excludeDomains?: string[];
  },
): { domains: string[]; ideas: DomainIdea[] } {
  let list: unknown[] | null = null;
  if (Array.isArray(rawValue)) {
    list = rawValue;
  } else if (rawValue && typeof rawValue === 'object') {
    const obj = rawValue as Record<string, unknown>;
    for (const key of ['domains', 'ideas', 'suggestions', 'items'] as const) {
      if (Array.isArray(obj[key])) {
        list = obj[key];
        break;
      }
    }
  }

  if (!list || list.length === 0) {
    return { domains: [], ideas: [] };
  }

  const defaultExt = normalizeExtension(options.defaultExtension);
  const strategy =
    options.mode === 'geo'
      ? 'Exact-Geo'
      : options.mode === 'two-word'
        ? 'Compound'
        : 'Short-Brandable';

  const ideaDrafts: Array<Record<string, unknown>> = [];

  for (const entry of list) {
    const rawDomain =
      typeof entry === 'string'
        ? entry
        : entry && typeof entry === 'object' && typeof (entry as { domain?: unknown }).domain === 'string'
          ? (entry as { domain: string }).domain
          : null;

    if (!rawDomain) continue;

    const normalized = normalizeSingleDomainString(rawDomain, defaultExt);
    if (!normalized) continue;

    const dotIndex = normalized.indexOf('.');
    if (dotIndex <= 1) continue;

    const sld = normalized.slice(0, dotIndex);
    const tld = normalized.slice(dotIndex);
    const displayName = toDisplayName(sld);
    const syllables = estimateSyllables(sld);
    const brandabilityScore = Math.max(58, Math.min(94, 94 - Math.max(0, sld.length - 8) * 3));
    const seoScore = options.mode === 'geo' ? 88 : options.mode === 'two-word' ? 78 : 68;

    ideaDrafts.push({
      domain: normalized,
      name: displayName,
      tld,
      style: strategy,
      strategy,
      syllables,
      tagline: `${displayName} — concise ${strategy.toLowerCase()} domain`,
      rationale:
        options.mode === 'geo'
          ? `Geo-targeted local SEO name combining location and service on ${tld}.`
          : options.mode === 'two-word'
            ? `Two-word compound brand combining clear commercial keywords on ${tld}.`
            : `Short, memorable brandable domain tailored to your description on ${tld}.`,
      brandabilityScore,
      seoScore,
      availabilityStatus: 'Check Availability',
    });
  }

  const parsed = parseDomainIdeasFromAi(ideaDrafts, {
    preferHigherScore: true,
    excludeDomains: options.excludeDomains,
  });
  const deduped = deduplicateDomainIdeas(parsed.ideas, {
    preferHigherScore: true,
    excludeDomains: options.excludeDomains,
  });

  return {
    domains: deduped.map((item) => item.domain),
    ideas: deduped,
  };
}

export function parseDomainStringsFromAiOutput(
  rawTextOrValue: unknown,
  options: {
    defaultExtension: string;
    mode: 'description' | 'two-word' | 'geo';
    excludeDomains?: string[];
  },
): { domains: string[]; ideas: DomainIdea[] } {
  let parsedJson: unknown = rawTextOrValue;

  if (typeof rawTextOrValue === 'string') {
    const cleaned = stripThinkingAndFences(rawTextOrValue);
    if (!cleaned) {
      throw new CloudflareAiError('AI model returned empty output.', 502);
    }
    try {
      parsedJson = JSON.parse(cleaned);
    } catch {
      throw new CloudflareAiError('AI model returned invalid JSON.', 502);
    }
  }

  const result = domainStringsToDomainIdeas(parsedJson, options);
  if (result.domains.length === 0) {
    throw new CloudflareAiError('AI model returned no valid domain names.', 502);
  }
  return result;
}

interface CloudflareWorkersAiApiResponse {
  success?: boolean;
  errors?: Array<{ message?: string; code?: number }>;
  result?: {
    response?: unknown;
    choices?: Array<{
      message?: {
        content?: unknown;
      };
    }>;
  };
}

function extractCloudflareText(payload: CloudflareWorkersAiApiResponse): unknown {
  if (payload.result?.response !== undefined && payload.result.response !== null) {
    return payload.result.response;
  }
  const choiceContent = payload.result?.choices?.[0]?.message?.content;
  if (typeof choiceContent === 'string') {
    return choiceContent;
  }
  if (Array.isArray(choiceContent)) {
    const joined = choiceContent
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && typeof (part as { text?: unknown }).text === 'string') {
          return (part as { text: string }).text;
        }
        return '';
      })
      .join('');
    if (joined.trim()) return joined;
  }
  return undefined;
}

async function runCloudflareModelChain(params: {
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  retryOnTimeout?: boolean;
}): Promise<unknown> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? '';
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim() ?? '';
  const retryOnTimeout = params.retryOnTimeout ?? true;

  if (!CLOUDFLARE_ACCOUNT_ID_REGEX.test(accountId) || !apiToken) {
    throw new CloudflareAiError(
      'Cloudflare Workers AI credentials are not configured.',
      503,
    );
  }

  const models = getCloudflareModelCandidates();
  let lastError: CloudflareAiError | null = null;

  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), params.timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: params.systemPrompt },
            { role: 'user', content: params.userPrompt },
          ],
          temperature: params.temperature,
          max_tokens: params.maxTokens,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let detail = '';
        try {
          const errPayload = (await response.json()) as CloudflareWorkersAiApiResponse;
          const msg = errPayload.errors?.[0]?.message;
          if (typeof msg === 'string' && msg.trim()) {
            detail = ` (${msg.trim().slice(0, 140)})`;
          }
        } catch {
          // Ignore non-JSON error body
        }
        const err = new CloudflareAiError(
          `Cloudflare Workers AI (${model}) returned HTTP ${response.status}${detail}.`,
          response.status,
        );
        // Retry with the next active model on deprecated/missing/server errors,
        // while failing immediately on auth or account-level rate limits.
        const shouldTryNext =
          i < models.length - 1 &&
          (response.status === 404 ||
            response.status === 410 ||
            response.status === 400 ||
            response.status >= 500);
        if (shouldTryNext) {
          console.warn(
            `[cloudflare-ai] ${model} failed (HTTP ${response.status}), trying fallback model ${models[i + 1]}.`,
          );
          lastError = err;
          continue;
        }
        throw err;
      }

      const payload = (await response.json()) as CloudflareWorkersAiApiResponse;
      const extracted = extractCloudflareText(payload);
      if (payload.success === false || extracted === undefined) {
        const errMsg = payload.errors?.[0]?.message || 'Cloudflare AI response missing result.';
        const err = new CloudflareAiError(errMsg, 502);
        if (i < models.length - 1) {
          console.warn(
            `[cloudflare-ai] ${model} returned empty/invalid result, trying fallback model ${models[i + 1]}.`,
          );
          lastError = err;
          continue;
        }
        throw err;
      }

      return extracted;
    } catch (err) {
      if (err instanceof CloudflareAiError) {
        lastError = err;
        throw err;
      }
      const isAbort = (err as { name?: string })?.name === 'AbortError';
      if (isAbort) {
        lastError = new CloudflareAiError('Cloudflare Workers AI request timed out.', 504);
      } else {
        lastError = new CloudflareAiError(
          err instanceof Error ? err.message : 'Network error calling Cloudflare Workers AI.',
          502,
        );
      }
      if (isAbort && !retryOnTimeout) {
        throw lastError;
      }
      if (i < models.length - 1) {
        console.warn(
          `[cloudflare-ai] ${model} request error, trying fallback model ${models[i + 1]}.`,
        );
        continue;
      }
      throw lastError;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError ?? new CloudflareAiError('Cloudflare Workers AI request failed.', 502);
}

export async function callCloudflareChatText(params: {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  retryOnTimeout?: boolean;
}): Promise<string> {
  const raw = await runCloudflareModelChain({
    systemPrompt: params.systemPrompt,
    userPrompt: params.userPrompt,
    temperature: params.temperature ?? 0.5,
    maxTokens: params.maxTokens ?? 1800,
    timeoutMs: Math.min(params.timeoutMs ?? CLOUDFLARE_TIMEOUT_MS, 30000),
    retryOnTimeout: params.retryOnTimeout,
  });
  const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
  return stripThinkingAndFences(text);
}

export async function callCloudflareWorkersAi(
  prompts: BuiltDomainPrompts,
  options: {
    mode: 'description' | 'two-word' | 'geo';
    excludeDomains?: string[];
  },
): Promise<{ domains: string[]; ideas: DomainIdea[] }> {
  const raw = await runCloudflareModelChain({
    systemPrompt: prompts.systemPrompt,
    userPrompt: prompts.userPrompt,
    temperature: 0.7,
    maxTokens: 512,
    timeoutMs: CLOUDFLARE_TIMEOUT_MS,
  });

  return parseDomainStringsFromAiOutput(raw, {
    defaultExtension: prompts.extension,
    mode: options.mode,
    excludeDomains: options.excludeDomains,
  });
}

export async function generateDomainsWithCloudflareFallback(
  input: CloudflareGenerateRequest,
  geminiFallback: (prompts: BuiltDomainPrompts) => Promise<unknown>,
  excludeDomains?: string[],
): Promise<{
  domains: string[];
  ideas: DomainIdea[];
  provider: 'cloudflare' | 'gemini';
  fallbackUsed: boolean;
}> {
  const prompts = buildCloudflareDomainPrompts(input);

  if (isCloudflareAiConfigured()) {
    try {
      const cfResult = await callCloudflareWorkersAi(prompts, {
        mode: input.mode,
        excludeDomains,
      });
      return {
        domains: cfResult.domains,
        ideas: cfResult.ideas,
        provider: 'cloudflare',
        fallbackUsed: false,
      };
    } catch (cfError) {
      const reason =
        cfError instanceof Error ? cfError.message.slice(0, 180) : 'Cloudflare AI error';
      console.warn(`[ai:generate] Cloudflare Workers AI failed, falling back to Gemini: ${reason}`);
    }
  }

  const rawGemini = await geminiFallback(prompts);
  const geminiResult = parseDomainStringsFromAiOutput(rawGemini, {
    defaultExtension: prompts.extension,
    mode: input.mode,
    excludeDomains,
  });

  return {
    domains: geminiResult.domains,
    ideas: geminiResult.ideas,
    provider: 'gemini',
    fallbackUsed: isCloudflareAiConfigured(),
  };
}
