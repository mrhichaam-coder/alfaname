import {
  normalizeNameBioExtension,
  normalizeNameBioKeyword,
  type RetailStatsResponse,
  type TldStatsResponse,
} from '../../shared/namebioTypes.ts';
import { readJsonSafely } from './safeJson.ts';

const CLIENT_CACHE_KEY = 'alfaname-namebio-stats-v1';
const CLIENT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface StoredCache {
  retail: Record<string, { expiresAt: number; payload: RetailStatsResponse }>;
  tld: Record<string, { expiresAt: number; payload: TldStatsResponse }>;
}

const inFlightClient = new Map<string, Promise<unknown>>();
const cacheListeners = new Set<() => void>();

function readStore(): StoredCache {
  try {
    const raw = localStorage.getItem(CLIENT_CACHE_KEY);
    if (!raw) return { retail: {}, tld: {} };
    const parsed = JSON.parse(raw) as Partial<StoredCache>;
    return {
      retail: parsed.retail && typeof parsed.retail === 'object' ? parsed.retail : {},
      tld: parsed.tld && typeof parsed.tld === 'object' ? parsed.tld : {},
    };
  } catch {
    return { retail: {}, tld: {} };
  }
}

function writeStore(store: StoredCache) {
  try {
    const now = Date.now();
    const prune = <T,>(entries: Record<string, { expiresAt: number; payload: T }>) => {
      const valid = Object.entries(entries)
        .filter(([, entry]) => entry && entry.expiresAt > now)
        .slice(-120);
      return Object.fromEntries(valid);
    };
    localStorage.setItem(
      CLIENT_CACHE_KEY,
      JSON.stringify({
        retail: prune(store.retail),
        tld: prune(store.tld),
      }),
    );
  } catch {
    // Ignore storage quota errors
  }
  cacheListeners.forEach((fn) => fn());
}

export function subscribeNameBioCache(listener: () => void): () => void {
  cacheListeners.add(listener);
  return () => {
    cacheListeners.delete(listener);
  };
}

export function getCachedRetailStats(rawKeyword: string): RetailStatsResponse | null {
  const keyword = normalizeNameBioKeyword(rawKeyword);
  if (!keyword) return null;
  const entry = readStore().retail[keyword];
  if (entry && entry.expiresAt > Date.now()) {
    return { ...entry.payload, cached: true };
  }
  return null;
}

export function getCachedTldStats(rawExtension: string): TldStatsResponse | null {
  const ext = normalizeNameBioExtension(rawExtension);
  if (!ext) return null;
  const entry = readStore().tld[ext];
  if (entry && entry.expiresAt > Date.now()) {
    return { ...entry.payload, cached: true };
  }
  return null;
}

export function getAllCachedTldStats(): Record<string, TldStatsResponse> {
  const now = Date.now();
  const store = readStore();
  const out: Record<string, TldStatsResponse> = {};
  for (const [ext, entry] of Object.entries(store.tld)) {
    if (entry && entry.expiresAt > now) {
      out[`.${ext}`] = entry.payload;
    }
  }
  return out;
}

export async function fetchRetailStats(
  rawKeyword: string,
  signal?: AbortSignal,
): Promise<RetailStatsResponse> {
  const keyword = normalizeNameBioKeyword(rawKeyword);
  if (!keyword) {
    throw new Error('Enter a single keyword (letters, numbers, or hyphens).');
  }

  const cached = getCachedRetailStats(keyword);
  if (cached) return cached;

  const key = `retail:${keyword}`;
  const existing = inFlightClient.get(key);
  if (existing) return (await existing) as RetailStatsResponse;

  const promise = (async () => {
    const res = await fetch(
      `/api/namebio/retailstats?keyword=${encodeURIComponent(keyword)}`,
      { signal },
    );
    const parsed = await readJsonSafely<RetailStatsResponse & { error?: string }>(res);
    if (!parsed.ok || !parsed.data || !res.ok) {
      const serverMsg =
        parsed.ok && parsed.data && typeof parsed.data.error === 'string'
          ? parsed.data.error
          : 'Live NameBio stats require the AlfaName server backend.';
      throw new Error(serverMsg);
    }

    const store = readStore();
    store.retail[keyword] = {
      expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
      payload: parsed.data,
    };
    writeStore(store);
    return parsed.data;
  })().finally(() => {
    inFlightClient.delete(key);
  });

  inFlightClient.set(key, promise);
  return promise;
}

export async function fetchTldStats(
  rawExtension: string,
  signal?: AbortSignal,
): Promise<TldStatsResponse> {
  const ext = normalizeNameBioExtension(rawExtension);
  if (!ext) {
    throw new Error('Enter a valid extension (e.g. com, ai, io).');
  }

  const cached = getCachedTldStats(ext);
  if (cached) return cached;

  const key = `tld:${ext}`;
  const existing = inFlightClient.get(key);
  if (existing) return (await existing) as TldStatsResponse;

  const promise = (async () => {
    const res = await fetch(
      `/api/namebio/tldstats?extension=${encodeURIComponent(ext)}`,
      { signal },
    );
    const parsed = await readJsonSafely<TldStatsResponse & { error?: string }>(res);
    if (!parsed.ok || !parsed.data || !res.ok) {
      const serverMsg =
        parsed.ok && parsed.data && typeof parsed.data.error === 'string'
          ? parsed.data.error
          : 'Live NameBio stats require the AlfaName server backend.';
      throw new Error(serverMsg);
    }

    const store = readStore();
    store.tld[ext] = {
      expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
      payload: parsed.data,
    };
    writeStore(store);
    return parsed.data;
  })().finally(() => {
    inFlightClient.delete(key);
  });

  inFlightClient.set(key, promise);
  return promise;
}
