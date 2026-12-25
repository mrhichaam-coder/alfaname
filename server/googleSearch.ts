import {
  sanitizeExternalUrl,
  type BuyerSourceLink,
} from '../shared/buyerFinderTypes.ts';
import { checkDevelopedWebsite } from './websiteCheck.ts';

const FETCH_TIMEOUT_MS = 4500;

export interface GoogleSearchHit {
  title: string;
  url: string;
  snippet?: string;
  sourceLabel?: string;
}

export interface LiveTldProbeHit {
  domain: string;
  url: string;
  pageTitle?: string;
  statusCode?: number;
}

export interface GoogleBuyerContext {
  searchHits: GoogleSearchHit[];
  suggestions: string[];
  liveTldHits: LiveTldProbeHit[];
  sources: BuyerSourceLink[];
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .trim();
}

function extractXmlTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractSourceAttrUrl(block: string): string | undefined {
  const match = block.match(/<source[^>]+url=["']([^"']+)["'][^>]*>/i);
  return match?.[1] ? sanitizeExternalUrl(decodeXmlEntities(match[1])) : undefined;
}

export function parseGoogleNewsSearchRss(xml: string, maxItems = 8): GoogleSearchHit[] {
  const itemMatches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
  const hits: GoogleSearchHit[] = [];
  const seenUrls = new Set<string>();

  for (const match of itemMatches) {
    const block = match[1];
    const rawTitle = extractXmlTag(block, 'title');
    const rawLink = extractXmlTag(block, 'link');
    const sourceTag = extractXmlTag(block, 'source');
    const sourceUrl = extractSourceAttrUrl(block);
    const link = sanitizeExternalUrl(rawLink);

    if (!rawTitle || !link || seenUrls.has(link)) continue;
    seenUrls.add(link);

    let title = rawTitle;
    let publisher = sourceTag || 'Google News';
    if (sourceTag && rawTitle.endsWith(` - ${sourceTag}`)) {
      title = rawTitle.slice(0, -(sourceTag.length + 3)).trim();
    } else {
      const dashIdx = rawTitle.lastIndexOf(' - ');
      if (dashIdx > 16 && dashIdx < rawTitle.length - 3) {
        title = rawTitle.slice(0, dashIdx).trim();
        if (!sourceTag) publisher = rawTitle.slice(dashIdx + 3).trim();
      }
    }

    hits.push({
      title: title.slice(0, 140),
      url: link,
      sourceLabel: publisher,
      ...(sourceUrl ? { snippet: `Published by ${publisher} (${sourceUrl})` } : { snippet: `Reported by ${publisher}` }),
    });
    if (hits.length >= maxItems) break;
  }

  return hits;
}

async function fetchGoogleCustomSearch(query: string): Promise<GoogleSearchHit[]> {
  const apiKey = process.env.GOOGLE_SEARCH_API_KEY?.trim();
  const cx = process.env.GOOGLE_SEARCH_CX?.trim();
  if (!apiKey || !cx) return [];

  try {
    const url = new URL('https://www.googleapis.com/customsearch/v1');
    url.searchParams.set('key', apiKey);
    url.searchParams.set('cx', cx);
    url.searchParams.set('q', query);
    url.searchParams.set('num', '8');

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: Array<{ title?: string; link?: string; snippet?: string; displayLink?: string }>;
    };
    if (!Array.isArray(data.items)) return [];

    const hits: GoogleSearchHit[] = [];
    for (const item of data.items) {
      const safeUrl = sanitizeExternalUrl(item.link);
      if (!safeUrl || !item.title?.trim()) continue;
      hits.push({
        title: item.title.trim().slice(0, 140),
        url: safeUrl,
        snippet: item.snippet?.replace(/\s+/g, ' ').trim().slice(0, 220),
        sourceLabel: item.displayLink?.trim() || 'Google Search',
      });
    }
    return hits;
  } catch {
    return [];
  }
}

async function fetchGoogleNewsSearch(query: string): Promise<GoogleSearchHit[]> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AlfaNameBot/1.0; +https://alfaname.com)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9',
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseGoogleNewsSearchRss(xml, 6);
  } catch {
    return [];
  }
}

async function fetchGoogleSuggestions(query: string): Promise<string[]> {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(3000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as unknown;
    if (!Array.isArray(payload) || !Array.isArray(payload[1])) return [];
    return payload[1]
      .map((s) => (typeof s === 'string' ? s.trim() : ''))
      .filter((s) => s.length > 0 && s.length <= 80)
      .slice(0, 8);
  } catch {
    return [];
  }
}

function buildProbeCandidates(domain: string, keywords: string[]): string[] {
  const lowerDomain = domain.toLowerCase();
  const dotIdx = lowerDomain.indexOf('.');
  const coreLabel = (dotIdx > 0 ? lowerDomain.slice(0, dotIdx) : lowerDomain).replace(/[^a-z0-9-]/g, '');
  const kwHyphen = keywords.join('-').replace(/[^a-z0-9-]/g, '');
  const candidates = [
    `${coreLabel}.io`,
    `${coreLabel}.co`,
    `${coreLabel}.net`,
    `${coreLabel}.ai`,
    `${coreLabel}.org`,
    `get${coreLabel}.com`,
    `${coreLabel}app.com`,
    `${coreLabel}group.com`,
    ...(kwHyphen && kwHyphen !== coreLabel ? [`${kwHyphen}.com`] : []),
  ];
  return Array.from(new Set(candidates)).filter((c) => c !== lowerDomain && c.length >= 4);
}

async function probeAlternativeDomains(domain: string, keywords: string[]): Promise<LiveTldProbeHit[]> {
  const candidates = buildProbeCandidates(domain, keywords);
  const settled = await Promise.allSettled(
    candidates.map(async (cand) => {
      const status = await checkDevelopedWebsite(`https://${cand}/`, cand);
      if (!status.isLive || !status.finalUrl) return null;
      return {
        domain: cand,
        url: status.finalUrl,
        ...(status.pageTitle ? { pageTitle: status.pageTitle } : {}),
        ...(status.statusCode ? { statusCode: status.statusCode } : {}),
      } satisfies LiveTldProbeHit;
    }),
  );

  const liveHits: LiveTldProbeHit[] = [];
  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value) {
      liveHits.push(res.value);
    }
  }
  return liveHits;
}

export async function gatherGoogleBuyerContext(
  domain: string,
  keywords: string[],
): Promise<GoogleBuyerContext> {
  const dotIdx = domain.indexOf('.');
  const coreLabel = dotIdx > 0 ? domain.slice(0, dotIdx) : domain;
  const kwPhrase = keywords.length > 0 ? keywords.join(' ') : coreLabel;

  const [cseMain, cseAltTld, newsExact, newsCompany, suggestions, liveTldHits] = await Promise.all([
    fetchGoogleCustomSearch(`"${kwPhrase}" company OR startup OR brand`),
    fetchGoogleCustomSearch(`"${coreLabel}" site:.io OR site:.co OR site:.ai OR site:.net`),
    fetchGoogleNewsSearch(`"${kwPhrase}"`),
    fetchGoogleNewsSearch(`${kwPhrase} company OR startup OR CEO`),
    fetchGoogleSuggestions(`${kwPhrase} `),
    probeAlternativeDomains(domain, keywords),
  ]);

  const seenUrls = new Set<string>();
  const searchHits: GoogleSearchHit[] = [];
  for (const hit of [...cseMain, ...cseAltTld, ...newsExact, ...newsCompany]) {
    if (seenUrls.has(hit.url)) continue;
    seenUrls.add(hit.url);
    searchHits.push(hit);
    if (searchHits.length >= 14) break;
  }

  const sources: BuyerSourceLink[] = [];
  const sourceUrls = new Set<string>();
  for (const hit of searchHits) {
    if (sourceUrls.has(hit.url)) continue;
    sourceUrls.add(hit.url);
    sources.push({
      title: hit.sourceLabel ? `${hit.title} (${hit.sourceLabel})`.slice(0, 140) : hit.title,
      url: hit.url,
    });
    if (sources.length >= 16) break;
  }
  for (const live of liveTldHits) {
    if (sourceUrls.has(live.url) || sources.length >= 16) continue;
    sourceUrls.add(live.url);
    sources.push({
      title: live.pageTitle ? `${live.domain} — ${live.pageTitle}`.slice(0, 140) : live.domain,
      url: live.url,
    });
  }

  return {
    searchHits,
    suggestions,
    liveTldHits,
    sources,
  };
}
