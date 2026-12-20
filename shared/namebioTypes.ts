export interface NameBioPlacementStats {
  sale_count: number;
  price_sum: number;
  price_avg: number;
  price_max: number;
  price_stddev: number;
}

export interface RetailStatsData {
  exact: NameBioPlacementStats;
  start: NameBioPlacementStats;
  end: NameBioPlacementStats;
  middle: NameBioPlacementStats;
}

export interface RetailStatsResponse {
  keyword: string;
  data: RetailStatsData;
  cached?: boolean;
  attribution?: string;
  fetchedAt?: string;
}

export interface TldStatsData {
  all: NameBioPlacementStats;
  all_retail: NameBioPlacementStats;
  all_wholesale: NameBioPlacementStats;
  '5y'?: NameBioPlacementStats;
  '3y'?: NameBioPlacementStats;
  '2y'?: NameBioPlacementStats;
  '1y'?: NameBioPlacementStats;
  '3m'?: NameBioPlacementStats;
  '1m'?: NameBioPlacementStats;
  '1w'?: NameBioPlacementStats;
}

export interface TldStatsResponse {
  extension: string;
  data: TldStatsData;
  cached?: boolean;
  attribution?: string;
  fetchedAt?: string;
}

export const NAMEBIO_ATTRIBUTION_URL = 'https://namebio.com';
export const NAMEBIO_ATTRIBUTION_TEXT = 'Data by NameBio';

const KEYWORD_PATTERN = /^[a-z0-9-]+$/;
const EXTENSION_PATTERN = /^[a-z0-9-]{2,24}(?:\.[a-z0-9-]{2,12})?$/;

export function normalizeNameBioKeyword(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!cleaned || cleaned.length > 40 || !KEYWORD_PATTERN.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export function normalizeNameBioExtension(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^\.+/, '');
  if (!cleaned || !EXTENSION_PATTERN.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export function extractPrimaryKeyword(input: string): string {
  const words = input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ''))
    .filter((w) => w.length >= 2 && w.length <= 32);

  const stopWords = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
    'has', 'in', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'this',
    'to', 'with', 'tool', 'app', 'site', 'web', 'platform', 'service',
    'my', 'your', 'our', 'new', 'best', 'fast', 'free', 'online',
  ]);

  const meaningful = words.find((w) => !stopWords.has(w));
  return normalizeNameBioKeyword(meaningful ?? words[0] ?? '');
}

export function formatCompactUsd(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0';
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 10_000) return `$${(amount / 1_000).toFixed(1)}k`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(1)}k`;
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatFullUsd(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(2)}M`;
  if (count >= 10_000) return `${(count / 1_000).toFixed(1)}k`;
  return Math.round(count).toLocaleString('en-US');
}

export function safeBucket(raw: unknown): NameBioPlacementStats {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const toNum = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  return {
    sale_count: toNum(obj.sale_count),
    price_sum: toNum(obj.price_sum),
    price_avg: toNum(obj.price_avg),
    price_max: toNum(obj.price_max),
    price_stddev: toNum(obj.price_stddev),
  };
}
