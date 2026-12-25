import { z } from 'zod';
import { GEO_CITIES, GEO_JOBS } from './domainTypes.ts';

export const BUYER_HOSTNAME_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export const BUYER_PROVIDERS = ['auto', 'gemini'] as const;
export type BuyerProviderChoice = (typeof BUYER_PROVIDERS)[number];
export type BuyerProviderUsed = 'gemini';

export const FindBuyersRequestSchema = z.object({
  domain: z
    .string()
    .trim()
    .min(4, 'Enter a valid domain name like coldrealty.com.')
    .max(120, 'Domain name is too long.'),
  keywords: z.array(z.string().trim().min(2).max(40)).max(6).optional(),
  maxResults: z.number().int().min(3).max(8).default(6),
  provider: z.enum(BUYER_PROVIDERS).default('gemini'),
});

export type FindBuyersRequest = z.infer<typeof FindBuyersRequestSchema>;

export const BUYER_TIERS = [
  'Prime Upgrade',
  'Strong Fit',
  'Moderate Fit',
  'Speculative',
] as const;
export type BuyerTier = (typeof BUYER_TIERS)[number];

export const AFFORDABILITY_LEVELS = ['High', 'Medium', 'Low'] as const;
export type AffordabilityLevel = (typeof AFFORDABILITY_LEVELS)[number];

export const NAME_MATCH_TYPES = [
  'Exact Match (Other TLD)',
  'Modifier / Prefix-Suffix',
  'Partial Brand Match',
  'Product / Feature Name',
  'Keyword / Category User',
] as const;
export type NameMatchType = (typeof NAME_MATCH_TYPES)[number];

export interface BuyerDecisionMaker {
  name: string;
  role: string;
  channelHint: string;
  profileUrl?: string;
}

export interface BuyerSourceLink {
  title: string;
  url: string;
}

export interface BuyerWebsiteStatus {
  isLive: boolean;
  statusCode?: number;
  finalUrl?: string;
  pageTitle?: string;
  checkedAt?: string;
}

export interface BuyerCandidate {
  rank: number;
  companyName: string;
  currentDomain: string;
  websiteUrl: string;
  websiteStatus?: BuyerWebsiteStatus;
  industry: string;
  location: string;
  overallScore: number;
  tier: BuyerTier;
  whyBetterOff: string;
  usesName: {
    score: number;
    matchType: NameMatchType;
    summary: string;
    signals: string[];
    matchedKeywords?: string[];
  };
  affordability: {
    score: number;
    level: AffordabilityLevel;
    companyStage: string;
    estimatedSize: string;
    summary: string;
    signals: string[];
  };
  leadership: {
    score: number;
    summary: string;
    decisionMakers: BuyerDecisionMaker[];
  };
  suggestedPitch: {
    subject: string;
    body: string;
  };
}

export interface FindBuyersResponse {
  domain: string;
  keywords?: string[];
  researchedAt: string;
  executiveSummary: string;
  grounded: boolean;
  providerUsed: BuyerProviderUsed;
  fallbackUsed: boolean;
  fallbackReason?: string;
  sources: BuyerSourceLink[];
  buyers: BuyerCandidate[];
}

export const FindGeoBuyersRequestSchema = z
  .object({
    domain: z.string().trim().max(120).optional(),
    service: z.string().trim().max(80).optional(),
    city: z.string().trim().max(80).optional(),
    onlyWithEmails: z.boolean().optional().default(true),
  })
  .superRefine((val, ctx) => {
    const hasService = Boolean(val.service && val.service.trim().length >= 2);
    const hasCity = Boolean(val.city && val.city.trim().length >= 2);
    const hasDomain = Boolean(val.domain && BUYER_HOSTNAME_REGEX.test(normalizeBuyerDomain(val.domain)));
    if (!hasDomain && (!hasService || !hasCity)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter a geo domain name or both a business niche/service and city.',
        path: ['service'],
      });
    }
  });

export type FindGeoBuyersRequest = z.infer<typeof FindGeoBuyersRequestSchema>;

export const GeoMapsPlaceInputSchema = z.object({
  placeId: z.string().trim().min(1).max(200),
  companyName: z.string().trim().min(1).max(160),
  category: z.string().trim().max(80).optional(),
  formattedAddress: z.string().trim().max(260).optional(),
  shortAddress: z.string().trim().max(160).optional(),
  location: z
    .object({
      lat: z.number().finite(),
      lng: z.number().finite(),
    })
    .optional(),
  googleMapsUri: z.string().trim().max(400).optional(),
  websiteUri: z.string().trim().max(400).optional(),
  phone: z.string().trim().max(60).optional(),
  rating: z.number().min(0).max(5).optional(),
  userRatingCount: z.number().int().min(0).optional(),
  businessStatus: z.string().trim().max(60).optional(),
});

export type GeoMapsPlaceInput = z.infer<typeof GeoMapsPlaceInputSchema>;

export const EnrichGeoEmailsRequestSchema = z.object({
  domain: z.string().trim().max(120).optional(),
  service: z.string().trim().min(1).max(80),
  city: z.string().trim().min(1).max(80),
  onlyWithEmails: z.boolean().optional().default(true),
  places: z.array(GeoMapsPlaceInputSchema).min(1).max(40),
});

export interface GeoMapsBuyer {
  rank: number;
  placeId: string;
  companyName: string;
  category: string;
  formattedAddress: string;
  shortAddress?: string;
  location?: { lat: number; lng: number };
  googleMapsUri: string;
  websiteUri?: string;
  websiteDomain?: string;
  phone?: string;
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
  emails: string[];
  emailSourceUrls: string[];
  fitScore: number;
  fitTier: BuyerTier;
  whyBetterOff: string;
  suggestedPitch: {
    subject: string;
    body: string;
  };
}

export interface FindGeoBuyersResponse {
  query: string;
  domain?: string;
  service: string;
  city: string;
  researchedAt: string;
  source: 'google_maps_places_api';
  totalMapsResults: number;
  emailsFoundCount: number;
  onlyWithEmails: boolean;
  buyers: GeoMapsBuyer[];
}

export function normalizeBuyerDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '')
    .replace(/\?.*$/, '')
    .replace(/#.*$/, '')
    .replace(/\s+/g, '');
}

export function sanitizeExternalUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return undefined;
    if (!parsed.hostname.includes('.')) return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function computeWeightedBuyerScore(
  usesNameScore: number,
  affordabilityScore: number,
  leadershipScore: number,
): number {
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const raw =
    clamp(usesNameScore) * 0.4 +
    clamp(affordabilityScore) * 0.35 +
    clamp(leadershipScore) * 0.25;
  return clamp(raw);
}

export function deriveBuyerTier(overallScore: number): BuyerTier {
  if (overallScore >= 80) return 'Prime Upgrade';
  if (overallScore >= 65) return 'Strong Fit';
  if (overallScore >= 48) return 'Moderate Fit';
  return 'Speculative';
}

const DOMAIN_KEYWORD_DICTIONARY = new Set([
  // Real estate & home
  'realty', 'real', 'estate', 'home', 'homes', 'house', 'houses', 'property', 'prop', 'rent', 'rental',
  'lease', 'roof', 'roofing', 'lawn', 'garden', 'yard', 'solar', 'clean', 'plumb', 'plumber', 'plumbing',
  'hvac', 'heat', 'cooling', 'cool', 'cold', 'warm', 'build', 'builder', 'garage', 'kitchen', 'bath', 'room',
  'land', 'lot', 'villa', 'condo', 'apt', 'loft', 'stay', 'space', 'move', 'moving', 'storage', 'park',
  // Business, SaaS & tech
  'host', 'hosting', 'cloud', 'server', 'mouse', 'click', 'link', 'mail', 'email', 'web', 'site', 'page',
  'net', 'dev', 'code', 'tech', 'soft', 'ware', 'data', 'sync', 'api', 'app', 'apps', 'saas', 'ops', 'crm',
  'erp', 'seo', 'bot', 'ai', 'ml', 'auto', 'smart', 'fast', 'quick', 'swift', 'rapid', 'easy', 'lite', 'light',
  'mini', 'micro', 'mega', 'super', 'ultra', 'hyper', 'meta', 'pro', 'plus', 'max', 'hub', 'lab', 'labs',
  'box', 'desk', 'kit', 'pad', 'pod', 'base', 'core', 'edge', 'grid', 'node', 'zone', 'spot', 'stack', 'flow',
  'pulse', 'wave', 'spark', 'beam', 'bolt', 'flash', 'dash', 'snap', 'drop', 'ship', 'pack', 'track', 'rank',
  'scan', 'check', 'test', 'audit', 'guard', 'shield', 'lock', 'key', 'vault', 'safe', 'trust', 'verify',
  'clear', 'open', 'direct', 'exact', 'prime', 'pure', 'true', 'bold', 'peak', 'next', 'now', 'new', 'top',
  'best', 'first', 'one', 'two', 'all', 'get', 'try', 'use', 'buy', 'sell', 'find', 'search', 'name', 'brand',
  'domain', 'mark', 'sign', 'form', 'doc', 'docs', 'note', 'notes', 'book', 'books', 'read', 'wiki', 'guide',
  'map', 'maps', 'path', 'way', 'line', 'wire', 'cast', 'call', 'chat', 'talk', 'voice', 'meet', 'team', 'crew',
  'work', 'works', 'jobs', 'job', 'hire', 'talent', 'staff', 'club', 'group', 'corp', 'firm', 'agency', 'studio',
  // Finance & commerce
  'earn', 'pay', 'pays', 'paid', 'cash', 'bank', 'loan', 'loans', 'fund', 'funds', 'trade', 'trader', 'yield',
  'save', 'spend', 'send', 'bill', 'tax', 'rate', 'rates', 'price', 'deal', 'deals', 'quote', 'value', 'worth',
  'coin', 'crypto', 'chain', 'defi', 'mint', 'swap', 'wallet', 'card', 'shop', 'store', 'mart', 'cart', 'market',
  'sale', 'sales', 'lead', 'leads', 'grow', 'growth', 'scale', 'boost', 'rise', 'gain', 'profit', 'wealth', 'money',
  'credit', 'debit', 'score', 'budget', 'invest', 'stock', 'equity', 'broker', 'insure', 'policy', 'claim',
  // Media, creative, health & lifestyle
  'toon', 'toons', 'comic', 'anime', 'draw', 'art', 'arts', 'paint', 'edit', 'clip', 'video', 'vid', 'film',
  'media', 'news', 'press', 'print', 'ink', 'lens', 'cam', 'pix', 'pic', 'photo', 'shot', 'sound', 'beat',
  'tune', 'music', 'audio', 'play', 'game', 'games', 'bet', 'bid', 'live', 'stream', 'show', 'star', 'story',
  'learn', 'edu', 'study', 'quiz', 'course', 'coach', 'mentor', 'skill', 'tutor', 'school', 'class',
  'care', 'med', 'health', 'fit', 'fitness', 'gym', 'diet', 'food', 'meal', 'cook', 'chef', 'cafe', 'coffee',
  'brew', 'pet', 'pets', 'dog', 'cat', 'vet', 'clinic', 'dental', 'dentist', 'skin', 'spa', 'zen', 'joy', 'life',
  'vita', 'aura', 'nova', 'aero', 'trip', 'tour', 'travel', 'fly', 'flight', 'hotel', 'car', 'cars', 'ride',
  'drive', 'fleet', 'boat', 'bike', 'eco', 'bio', 'green', 'blue', 'red', 'black', 'white', 'gold', 'silver',
  'sun', 'moon', 'sky', 'fire', 'water', 'aqua', 'stone', 'steel', 'wood', 'glass', 'farm', 'agro', 'power',
  'energy', 'legal', 'law', 'lawyer', 'zip', 'bit', 'byte', 'digi', 'cyber', 'robo', 'flex', 'fresh', 'crisp',
  'sharp', 'bright', 'dark', 'north', 'south', 'east', 'west', 'city', 'town', 'local', 'global', 'world',
  // High-frequency short words & prefixes
  'go', 'my', 'up', 'in', 'on', 'to', 'by', 're', 'co', 'hq', 'io', 'tv', 'fx', 'hr', 'pr', 'it', 'us', 'uk',
  'de', 'no', 'ex', 'ox', 'do', 'we', 'be', 'me', 'vs', 'id', 'vr', 'ar', 'ux', 'ui',
]);

function segmentCompoundWord(word: string): string[] {
  const lower = word.toLowerCase().replace(/[^a-z]/g, '');
  if (lower.length <= 4) return lower.length >= 2 ? [lower] : [];

  const n = lower.length;
  const bestScore = new Array<number>(n + 1).fill(-Infinity);
  const backPtr = new Array<number>(n + 1).fill(-1);
  bestScore[0] = 0;

  for (let i = 1; i <= n; i += 1) {
    for (let j = 0; j < i; j += 1) {
      const len = i - j;
      if (len < 2 || len > 16) continue;
      const piece = lower.slice(j, i);
      const inDict = DOMAIN_KEYWORD_DICTIONARY.has(piece);
      let pieceScore: number;
      if (inDict) {
        // Strongly reward real dictionary words (quadratic in length prevents over-splitting).
        pieceScore = len * len + (len >= 4 ? 6 : 0);
      } else if (len >= 3) {
        // Mild penalty for unknown segments so a known suffix/prefix still splits off cleanly.
        pieceScore = len * 0.5 - 3;
      } else {
        continue;
      }
      const candidate = bestScore[j] + pieceScore;
      if (candidate > bestScore[i]) {
        bestScore[i] = candidate;
        backPtr[i] = j;
      }
    }
  }

  if (backPtr[n] === -1) return [lower];

  const parts: string[] = [];
  let cursor = n;
  while (cursor > 0) {
    const prev = backPtr[cursor];
    if (prev < 0) {
      return [lower];
    }
    parts.push(lower.slice(prev, cursor));
    cursor = prev;
  }
  parts.reverse();

  // Avoid splitting a normal single unknown word into junk 2-letter fragments.
  const dictMatches = parts.filter((p) => DOMAIN_KEYWORD_DICTIONARY.has(p)).length;
  if (dictMatches === 0) return [lower];
  return parts;
}

/**
 * Extracts meaningful search keywords from a domain name (preserving CamelCase
 * boundaries, hyphens, underscores, and common compound words).
 */
export function extractDomainKeywords(rawDomain: string): string[] {
  const cleaned = rawDomain
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/.*$/, '')
    .replace(/\?.*$/, '')
    .replace(/#.*$/, '');

  const sldRaw = cleaned.split('.')[0] ?? cleaned;
  // Insert spaces on CamelCase / acronym boundaries before lowercasing.
  const camelSplit = sldRaw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');

  const rawTokens = camelSplit
    .split(/[^a-zA-Z]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const keywords: string[] = [];
  const seen = new Set<string>();
  const addKw = (kw: string) => {
    const norm = kw.trim().toLowerCase();
    if (norm.length < 2 || seen.has(norm)) return;
    seen.add(norm);
    keywords.push(norm);
  };

  for (const token of rawTokens) {
    if (rawTokens.length === 1 || token.length >= 8) {
      for (const part of segmentCompoundWord(token)) {
        addKw(part);
      }
    } else {
      addKw(token);
    }
  }

  if (keywords.length === 0 && sldRaw) {
    const fallback = sldRaw.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (fallback.length >= 2) addKw(fallback);
  }

  return keywords.slice(0, 6);
}

export function normalizeKeywordList(raw?: string[]): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    for (const piece of item.split(/[\s,]+/)) {
      const clean = piece.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (clean.length < 2 || seen.has(clean)) continue;
      seen.add(clean);
      out.push(clean);
      if (out.length >= 6) return out;
    }
  }
  return out;
}

export function matchDomainKeywords(keywords: string[], candidateText: string): string[] {
  if (keywords.length === 0 || !candidateText) return [];
  const hay = candidateText.toLowerCase();
  const matched: string[] = [];
  for (const kw of keywords) {
    const norm = kw.toLowerCase().trim();
    if (!norm) continue;
    if (hay.includes(norm)) {
      matched.push(norm);
    }
  }
  return matched;
}

const KNOWN_CITIES_BY_COMPACT: Array<{ compact: string; display: string }> = (() => {
  const seen = new Set<string>();
  const list: Array<{ compact: string; display: string }> = [];
  for (const countryCities of Object.values(GEO_CITIES)) {
    for (const rawCity of countryCities) {
      const display = rawCity.replace(/([a-z])([A-Z])/g, '$1 $2').trim();
      const compact = rawCity.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (compact.length >= 3 && !seen.has(compact)) {
        seen.add(compact);
        list.push({ compact, display });
      }
    }
  }
  return list.sort((a, b) => b.compact.length - a.compact.length);
})();

const KNOWN_JOBS_BY_COMPACT: Array<{ compact: string; display: string }> = (() => {
  const seen = new Set<string>();
  const list: Array<{ compact: string; display: string }> = [];
  for (const rawJob of GEO_JOBS) {
    const compact = rawJob.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (compact.length >= 3 && !seen.has(compact)) {
      seen.add(compact);
      list.push({ compact, display: rawJob });
    }
  }
  return list.sort((a, b) => b.compact.length - a.compact.length);
})();

/**
 * Splits a geo domain like AustinPlumber.com or RoofingMiami.com into { city, service }
 * so the Geo Domain Buyer Finder can auto-fill Google Maps queries.
 */
export function extractGeoDomainParts(rawDomain: string): { city: string; service: string } {
  const normalized = normalizeBuyerDomain(rawDomain);
  const sldRaw = (normalized.split('.')[0] ?? '').replace(/[^a-z0-9-]/gi, '');
  const compact = sldRaw.toLowerCase().replace(/-/g, '');
  if (!compact || compact.length < 4) return { city: '', service: '' };

  let city = '';
  let service = '';

  for (const c of KNOWN_CITIES_BY_COMPACT) {
    if (compact.startsWith(c.compact) && compact.length > c.compact.length + 1) {
      city = c.display;
      const remainder = compact.slice(c.compact.length);
      const matchedJob = KNOWN_JOBS_BY_COMPACT.find((j) => j.compact === remainder);
      service = matchedJob ? matchedJob.display : remainder;
      break;
    }
    if (compact.endsWith(c.compact) && compact.length > c.compact.length + 1) {
      city = c.display;
      const remainder = compact.slice(0, compact.length - c.compact.length);
      const matchedJob = KNOWN_JOBS_BY_COMPACT.find((j) => j.compact === remainder);
      service = matchedJob ? matchedJob.display : remainder;
      break;
    }
  }

  if (!city) {
    for (const j of KNOWN_JOBS_BY_COMPACT) {
      if (compact.startsWith(j.compact) && compact.length > j.compact.length + 2) {
        service = j.display;
        city = compact.slice(j.compact.length);
        break;
      }
      if (compact.endsWith(j.compact) && compact.length > j.compact.length + 2) {
        service = j.display;
        city = compact.slice(0, compact.length - j.compact.length);
        break;
      }
    }
  }

  const capitalize = (val: string) =>
    val
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  return {
    city: city ? capitalize(city) : '',
    service: service ? capitalize(service) : '',
  };
}

