import type { AvailabilityStatus } from '../../shared/domainTypes.ts';

export interface SafeJsonResult<T> {
  ok: boolean;
  data: T | null;
  rawText: string;
}

/**
 * Reads a fetch Response body safely without throwing SyntaxError on plain-text
 * or HTML error pages (e.g., "The page could not be found" from static hosting).
 */
export async function readJsonSafely<T = Record<string, unknown>>(
  res: Response,
): Promise<SafeJsonResult<T>> {
  const rawText = await res.text();
  if (!rawText.trim()) {
    return { ok: false, data: null, rawText };
  }
  try {
    return { ok: true, data: JSON.parse(rawText) as T, rawText };
  } catch {
    return { ok: false, data: null, rawText };
  }
}

export function buildNonJsonErrorMessage(res: Response, fallback: string): string {
  if (res.status === 404) {
    return 'API route not found (404). Make sure the backend server or Vercel /api serverless function is deployed with GEMINI_API_KEY configured.';
  }
  if (res.status >= 500) {
    return 'The server returned an unexpected error. Please try again in a moment.';
  }
  return fallback;
}

/**
 * Client-side CORS-friendly DNS-over-HTTPS fallback via Google Public DNS.
 * Used when `/api/domains/appraise` or `/api/domains/check-bulk` is unavailable
 * (for example, on static deployments without a Node/Express backend).
 */
export async function checkDnsAvailabilityClient(
  domain: string,
  signal?: AbortSignal,
): Promise<{ status: AvailabilityStatus; source: 'dns' | 'none' }> {
  try {
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=NS`,
      {
        headers: { Accept: 'application/dns-json' },
        signal: signal ?? AbortSignal.timeout(3500),
      },
    );
    if (!res.ok) return { status: 'Unknown', source: 'none' };
    const parsed = await readJsonSafely<{ Status?: number; Answer?: unknown[] }>(res);
    const data = parsed.data;
    if (!data) return { status: 'Unknown', source: 'none' };

    if (data.Status === 0 && Array.isArray(data.Answer) && data.Answer.length > 0) {
      return { status: 'Taken', source: 'dns' };
    }
    if (data.Status === 3) {
      return { status: 'Likely Available', source: 'dns' };
    }
    if (data.Status === 0) {
      const aRes = await fetch(
        `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=A`,
        {
          headers: { Accept: 'application/dns-json' },
          signal: signal ?? AbortSignal.timeout(2500),
        },
      );
      if (aRes.ok) {
        const aParsed = await readJsonSafely<{ Status?: number; Answer?: unknown[] }>(aRes);
        if (
          aParsed.data?.Status === 0 &&
          Array.isArray(aParsed.data.Answer) &&
          aParsed.data.Answer.length > 0
        ) {
          return { status: 'Taken', source: 'dns' };
        }
      }
      return { status: 'Unknown', source: 'dns' };
    }
  } catch {
    // Ignore abort/network errors and return Unknown
  }
  return { status: 'Unknown', source: 'none' };
}
