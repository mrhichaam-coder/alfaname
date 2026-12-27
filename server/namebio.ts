import {
  NAMEBIO_ATTRIBUTION_URL,
  normalizeNameBioExtension,
  normalizeNameBioKeyword,
  safeBucket,
  type RetailStatsResponse,
  type TldStatsResponse,
} from '../shared/namebioTypes.ts';

const RETAIL_STATS_URL = 'https://api.namebio.com/retailstats';
const TLD_STATS_URL = 'https://api.namebio.com/tldstats';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MIN_REQUEST_INTERVAL_MS = 16_000; // 16s gap = max 3.75 req/min (stays safely under 4/min)
const UPSTREAM_TIMEOUT_MS = 12_000;
const MAX_CACHE_ENTRIES = 500;
const MAX_QUEUE_DEPTH = 12;

interface CacheEntry<T> {
  expiresAt: number;
  payload: T;
}

const retailCache = new Map<string, CacheEntry<RetailStatsResponse>>();
const tldCache = new Map<string, CacheEntry<TldStatsResponse>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

// Single shared sequential queue across BOTH endpoints so parallel requests
// never burst past NameBio's free 4 req/min limit.
let lastRequestTime = 0;
let queuePromise: Promise<void> = Promise.resolve();
let queuedCount = 0;

function trimCache<T>(cache: Map<string, CacheEntry<T>>) {
  if (cache.size <= MAX_CACHE_ENTRIES) return;
  const oldestKey = cache.keys().next().value;
  if (oldestKey !== undefined) {
    cache.delete(oldestKey);
  }
}

export class NameBioError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'NameBioError';
    this.statusCode = statusCode;
  }
}

function scheduleSerialRequest<T>(task: () => Promise<T>): Promise<T> {
  if (queuedCount >= MAX_QUEUE_DEPTH) {
    return Promise.reject(
      new NameBioError(
        'NameBio lookup queue is temporarily busy. Please wait a few seconds and try again.',
        429,
      ),
    );
  }

  queuedCount += 1;
  const next = queuePromise.then(async () => {
    const now = Date.now();
    const waitMs = Math.max(0, MIN_REQUEST_INTERVAL_MS - (now - lastRequestTime));
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    try {
      return await task();
    } finally {
      lastRequestTime = Date.now();
      queuedCount = Math.max(0, queuedCount - 1);
    }
  });

  // Ensure the queue doesn't stall if one request throws
  queuePromise = next.then(
    () => undefined,
    () => undefined,
  );

  return next;
}

async function postNameBioForm(url: string, params: Record<string, string>): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const body = new URLSearchParams(params);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
      signal: controller.signal,
    });

    if (response.status === 429) {
      throw new NameBioError(
        'NameBio rate limit reached (4 requests/min). Please wait a minute and try again.',
        429,
      );
    }

    if (!response.ok) {
      throw new NameBioError(
        `NameBio returned HTTP ${response.status}. Please try again shortly.`,
        502,
      );
    }

    const text = await response.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new NameBioError('NameBio returned an unexpected non-JSON response.', 502);
    }

    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as { status?: unknown }).status === 'error'
    ) {
      const msg = (parsed as { status_message?: unknown }).status_message;
      throw new NameBioError(
        typeof msg === 'string' && msg.trim()
          ? msg.trim()
          : 'NameBio could not process this lookup.',
        400,
      );
    }

    return parsed;
  } catch (err) {
    if (err instanceof NameBioError) throw err;
    if ((err as { name?: string })?.name === 'AbortError') {
      throw new NameBioError('NameBio request timed out. Please try again.', 504);
    }
    throw new NameBioError('Failed to fetch live stats from NameBio.', 502);
  } finally {
    clearTimeout(timeout);
  }
}

export async function getRetailStats(rawKeyword: string): Promise<RetailStatsResponse> {
  const keyword = normalizeNameBioKeyword(rawKeyword);
  if (!keyword) {
    throw new NameBioError(
      'Please provide a valid single keyword (letters, numbers, or hyphens).',
      400,
    );
  }

  const cached = retailCache.get(keyword);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.payload, cached: true };
  }

  const flightKey = `retail:${keyword}`;
  const existingFlight = inFlightRequests.get(flightKey);
  if (existingFlight) {
    return (await existingFlight) as RetailStatsResponse;
  }

  const promise = scheduleSerialRequest(async () => {
    const raw = (await postNameBioForm(RETAIL_STATS_URL, { keyword })) as {
      keyword?: unknown;
      data?: Record<string, unknown>;
    };
    const data = raw?.data && typeof raw.data === 'object' ? raw.data : {};

    const payload: RetailStatsResponse = {
      keyword: typeof raw?.keyword === 'string' ? raw.keyword : keyword,
      data: {
        exact: safeBucket(data.exact),
        start: safeBucket(data.start),
        end: safeBucket(data.end),
        middle: safeBucket(data.middle),
      },
      attribution: `Data by NameBio (${NAMEBIO_ATTRIBUTION_URL})`,
      fetchedAt: new Date().toISOString(),
    };

    retailCache.set(keyword, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });
    trimCache(retailCache);
    return { ...payload, cached: false };
  }).finally(() => {
    inFlightRequests.delete(flightKey);
  });

  inFlightRequests.set(flightKey, promise);
  return promise;
}

export async function getTldStats(rawExtension: string): Promise<TldStatsResponse> {
  const extension = normalizeNameBioExtension(rawExtension);
  if (!extension) {
    throw new NameBioError(
      'Please provide a valid extension (e.g., com, ai, io, co.uk).',
      400,
    );
  }

  const cached = tldCache.get(extension);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.payload, cached: true };
  }

  const flightKey = `tld:${extension}`;
  const existingFlight = inFlightRequests.get(flightKey);
  if (existingFlight) {
    return (await existingFlight) as TldStatsResponse;
  }

  const promise = scheduleSerialRequest(async () => {
    const raw = (await postNameBioForm(TLD_STATS_URL, { extension })) as {
      extension?: unknown;
      data?: Record<string, unknown>;
    };
    const data = raw?.data && typeof raw.data === 'object' ? raw.data : {};

    const payload: TldStatsResponse = {
      extension: typeof raw?.extension === 'string' ? raw.extension : `.${extension}`,
      data: {
        all: safeBucket(data.all),
        all_retail: safeBucket(data.all_retail),
        all_wholesale: safeBucket(data.all_wholesale),
        '5y': data['5y'] ? safeBucket(data['5y']) : undefined,
        '3y': data['3y'] ? safeBucket(data['3y']) : undefined,
        '2y': data['2y'] ? safeBucket(data['2y']) : undefined,
        '1y': data['1y'] ? safeBucket(data['1y']) : undefined,
        '3m': data['3m'] ? safeBucket(data['3m']) : undefined,
        '1m': data['1m'] ? safeBucket(data['1m']) : undefined,
        '1w': data['1w'] ? safeBucket(data['1w']) : undefined,
      },
      attribution: `Data by NameBio (${NAMEBIO_ATTRIBUTION_URL})`,
      fetchedAt: new Date().toISOString(),
    };

    tldCache.set(extension, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });
    trimCache(tldCache);
    return { ...payload, cached: false };
  }).finally(() => {
    inFlightRequests.delete(flightKey);
  });

  inFlightRequests.set(flightKey, promise);
  return promise;
}

export function getCachedRetailStats(rawKeyword: string): RetailStatsResponse | null {
  const keyword = normalizeNameBioKeyword(rawKeyword);
  if (!keyword) return null;
  const entry = retailCache.get(keyword);
  if (!entry || entry.expiresAt <= Date.now()) return null;
  return { ...entry.payload, cached: true };
}

export function getCachedTldStats(rawExtension: string): TldStatsResponse | null {
  const extension = normalizeNameBioExtension(rawExtension);
  if (!extension) return null;
  const entry = tldCache.get(extension);
  if (!entry || entry.expiresAt <= Date.now()) return null;
  return { ...entry.payload, cached: true };
}

function canExecuteImmediateLiveRequest(): boolean {
  return queuedCount === 0 && Date.now() - lastRequestTime >= MIN_REQUEST_INTERVAL_MS;
}

/**
 * Returns immediately available cached NameBio keyword and TLD stats, plus at most
 * one immediate live lookup if the 4 req/min serialized queue is currently idle
 * and cooldown has elapsed. Never blocks appraisals behind a multi-second queue.
 */
export async function getNameBioValuationSignals(
  keywords: string[],
  rawExtension: string,
): Promise<{
  retailByKeyword: Record<string, RetailStatsResponse>;
  tldStats: TldStatsResponse | null;
  comStats: TldStatsResponse | null;
}> {
  const cleanExt = normalizeNameBioExtension(rawExtension);
  const cleanKeywords = Array.from(
    new Set(keywords.map((k) => normalizeNameBioKeyword(k)).filter(Boolean)),
  ).slice(0, 4);

  const retailByKeyword: Record<string, RetailStatsResponse> = {};
  for (const kw of cleanKeywords) {
    const hit = getCachedRetailStats(kw);
    if (hit) retailByKeyword[kw] = hit;
  }

  let comStats = getCachedTldStats('com');
  let tldStats = cleanExt === 'com' ? comStats : cleanExt ? getCachedTldStats(cleanExt) : null;

  // At most 1 immediate non-queued live call when cooldown is satisfied
  if (canExecuteImmediateLiveRequest()) {
    const primaryKw = cleanKeywords.find((kw) => !retailByKeyword[kw]);
    try {
      if (primaryKw) {
        retailByKeyword[primaryKw] = await getRetailStats(primaryKw);
      } else if (cleanExt && cleanExt !== 'com' && !tldStats) {
        tldStats = await getTldStats(cleanExt);
      } else if (!comStats) {
        comStats = await getTldStats('com');
        if (cleanExt === 'com') tldStats = comStats;
      }
    } catch {
      // Non-fatal: appraisal continues smoothly using cached stats and comparable sales
    }
  }

  return {
    retailByKeyword,
    tldStats,
    comStats,
  };
}

/**
 * Pre-warms .com and .ai in the 24h server cache on boot using the same
 * serialized 16s rate-limit queue so first visitors see market stats immediately.
 */
export function warmDefaultTldCache(): void {
  void (async () => {
    for (const ext of ['com', 'ai']) {
      try {
        await getTldStats(ext);
      } catch {
        // Non-fatal: individual lookups will retry on demand
      }
    }
  })();
}
