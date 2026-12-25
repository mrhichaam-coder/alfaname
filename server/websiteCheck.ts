import dns from 'node:dns/promises';
import net from 'node:net';
import {
  BUYER_HOSTNAME_REGEX,
  sanitizeExternalUrl,
  type BuyerWebsiteStatus,
} from '../shared/buyerFinderTypes.ts';

const SITE_CHECK_TIMEOUT_MS = 3500;
const MAX_REDIRECT_HOPS = 2;
const MAX_HTML_BYTES = 24 * 1024;

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateOrReservedIpv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase();
  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // unique local
  if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) {
    return true; // link-local
  }
  if (ip.startsWith('ff')) return true; // multicast
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) return isPrivateOrReservedIpv4(mapped);
  }
  return false;
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!lower || !BUYER_HOSTNAME_REGEX.test(lower)) return true;
  if (net.isIP(lower) !== 0) return true;
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.arpa')
  ) {
    return true;
  }
  return false;
}

export async function isPublicResolvableUrl(rawUrl: string): Promise<URL | null> {
  const safe = sanitizeExternalUrl(rawUrl);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    if (isBlockedHostname(parsed.hostname)) return null;

    const records = await dns.lookup(parsed.hostname, { all: true });
    if (!records || records.length === 0) return null;
    for (const rec of records) {
      if (rec.family === 4 && isPrivateOrReservedIpv4(rec.address)) return null;
      if (rec.family === 6 && isPrivateOrReservedIpv6(rec.address)) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d{2,5});/g, (_, code) => {
      const n = Number.parseInt(code, 10);
      return n >= 32 && n <= 126 ? String.fromCharCode(n) : ' ';
    });
}

function extractPageTitle(html: string): string | undefined {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match?.[1]) return undefined;
  const cleaned = decodeHtmlEntities(match[1].replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return undefined;
  if (/^(request rejected|access denied|attention required!?\s*\|\s*cloudflare|just a moment\.{0,3}|403 forbidden)$/i.test(cleaned)) {
    return undefined;
  }
  return cleaned.slice(0, 95);
}

async function readHeadText(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: false });
  let total = 0;
  let html = '';

  try {
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      total += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (/<\/title>/i.test(html)) break;
    }
  } catch {
    // Return partial HTML read so far
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
  return html;
}

export async function checkDevelopedWebsite(
  rawUrl: string,
  domainFallback?: string,
): Promise<BuyerWebsiteStatus> {
  const candidate =
    sanitizeExternalUrl(rawUrl) ?? (domainFallback ? sanitizeExternalUrl(domainFallback) : undefined);
  const checkedAt = new Date().toISOString();

  if (!candidate) {
    return { isLive: false, checkedAt };
  }

  let currentUrl = candidate;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SITE_CHECK_TIMEOUT_MS);

  try {
    for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
      const validated = await isPublicResolvableUrl(currentUrl);
      if (!validated) {
        return { isLive: false, checkedAt };
      }

      const res = await fetch(validated.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'AlfaNameSiteCheck/1.0 (+https://alfaname.com)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc || hop === MAX_REDIRECT_HOPS) {
          return { isLive: false, statusCode: res.status, finalUrl: validated.toString(), checkedAt };
        }
        try {
          currentUrl = new URL(loc, validated.toString()).toString();
        } catch {
          return { isLive: false, statusCode: res.status, checkedAt };
        }
        continue;
      }

      const isLive = res.status >= 200 && res.status < 400;
      const contentType = res.headers.get('content-type') ?? '';
      let pageTitle: string | undefined;
      if (isLive && contentType.toLowerCase().includes('text/html')) {
        const headHtml = await readHeadText(res, MAX_HTML_BYTES);
        pageTitle = extractPageTitle(headHtml);
      } else {
        try {
          await res.body?.cancel();
        } catch {
          // Ignore cancel errors
        }
      }

      return {
        isLive,
        statusCode: res.status,
        finalUrl: validated.toString(),
        ...(pageTitle ? { pageTitle } : {}),
        checkedAt,
      };
    }

    return { isLive: false, checkedAt };
  } catch {
    return { isLive: false, checkedAt };
  } finally {
    clearTimeout(timer);
  }
}

export async function attachDevelopedWebsiteStatus<
  T extends { websiteUrl: string; currentDomain: string; websiteStatus?: BuyerWebsiteStatus },
>(buyers: T[]): Promise<T[]> {
  if (buyers.length === 0) return buyers;
  const checks = await Promise.allSettled(
    buyers.map((b) => checkDevelopedWebsite(b.websiteUrl, b.currentDomain)),
  );
  return buyers.map((buyer, idx) => {
    const check = checks[idx];
    if (check.status === 'fulfilled') {
      const safeFinal = sanitizeExternalUrl(check.value.finalUrl);
      return {
        ...buyer,
        ...(safeFinal && check.value.isLive ? { websiteUrl: safeFinal } : {}),
        websiteStatus: check.value,
      };
    }
    return {
      ...buyer,
      websiteStatus: { isLive: false, checkedAt: new Date().toISOString() },
    };
  });
}
