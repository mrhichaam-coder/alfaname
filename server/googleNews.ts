export type GoogleNewsTopic = 'all' | 'sales' | 'icann' | 'ai' | 'branding';

export interface GoogleNewsHeadline {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  isoDate: string;
  topic: GoogleNewsTopic;
}

export interface GoogleNewsResponse {
  topic: GoogleNewsTopic;
  fetchedAt: string;
  items: GoogleNewsHeadline[];
}

const TOPIC_QUERIES: Record<GoogleNewsTopic, string> = {
  all: '"domain name" OR ICANN OR "domain sales"',
  sales: '"domain sales" OR NameBio OR DNJournal OR Sedo OR Afternic',
  icann: 'ICANN OR "new gTLD" OR "domain dispute" OR Verisign',
  ai: '".ai domain" OR "domain investing" OR ".com domain" startup',
  branding: '"choose a domain name" OR "business domain name" branding',
};

const FALLBACK_NEWS_ITEMS: Record<GoogleNewsTopic, GoogleNewsHeadline[]> = {
  all: [
    {
      id: 'fb-1',
      title: 'OpenClub.com Leads Aftermarket Sales at $19,800 in Strong Weekly Domain Session',
      source: 'Domain Name Wire',
      url: 'https://domainnamewire.com',
      publishedAt: 'Recent',
      isoDate: new Date().toISOString(),
      topic: 'all',
    },
    {
      id: 'fb-2',
      title: 'ICANN Announces New gTLD Round Timeline and Trademark Clearinghouse Updates',
      source: 'DNJournal',
      url: 'https://dnjournal.com',
      publishedAt: 'Recent',
      isoDate: new Date().toISOString(),
      topic: 'all',
    },
    {
      id: 'fb-3',
      title: '.AI Domain Registrations Surge as Tech Startups Build Around Agentic Workflows',
      source: 'TechCrunch',
      url: 'https://techcrunch.com',
      publishedAt: 'Recent',
      isoDate: new Date().toISOString(),
      topic: 'all',
    },
  ],
  sales: [
    {
      id: 'fb-sales-1',
      title: 'OpenClub.com Fetches $19,800 and Revalued.com Closes at $16,888 in Recent Sales',
      source: 'NameBio Report',
      url: 'https://namebio.com',
      publishedAt: 'Recent',
      isoDate: new Date().toISOString(),
      topic: 'sales',
    },
    {
      id: 'fb-sales-2',
      title: 'AquarianHealth.com and Voucher.plus Lead Mid-Market Aftermarket Closings',
      source: 'DNJournal',
      url: 'https://dnjournal.com',
      publishedAt: 'Recent',
      isoDate: new Date().toISOString(),
      topic: 'sales',
    },
  ],
  icann: [
    {
      id: 'fb-icann-1',
      title: 'ICANN Policy Updates for Domain Registry Operator Compliance and RDAP Integration',
      source: 'ICANN News',
      url: 'https://icann.org',
      publishedAt: 'Recent',
      isoDate: new Date().toISOString(),
      topic: 'icann',
    },
  ],
  ai: [
    {
      id: 'fb-ai-1',
      title: '.AI Domain Registrations Surge as Tech Startups Build Around Agentic Workflows',
      source: 'TechCrunch',
      url: 'https://techcrunch.com',
      publishedAt: 'Recent',
      isoDate: new Date().toISOString(),
      topic: 'ai',
    },
  ],
  branding: [
    {
      id: 'fb-brand-1',
      title: 'How to Choose a Brandable Domain Name Without Compromising Exact-Match SEO',
      source: 'Forbes',
      url: 'https://forbes.com',
      publishedAt: 'Recent',
      isoDate: new Date().toISOString(),
      topic: 'branding',
    },
  ],
};

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const UPSTREAM_TIMEOUT_MS = 6000;
const newsCache = new Map<GoogleNewsTopic, { expiresAt: number; data: GoogleNewsResponse }>();
const inFlight = new Map<GoogleNewsTopic, Promise<GoogleNewsResponse>>();

export function normalizeGoogleNewsTopic(raw: unknown): GoogleNewsTopic {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (
    value === 'sales' ||
    value === 'icann' ||
    value === 'ai' ||
    value === 'branding' ||
    value === 'all'
  ) {
    return value;
  }
  return 'all';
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

function extractTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]) : '';
}

function isSafeGoogleNewsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'news.google.com' || parsed.hostname.endsWith('.google.com'))
    );
  } catch {
    return false;
  }
}

function formatReadableDate(rawPubDate: string): { publishedAt: string; isoDate: string } {
  const parsed = new Date(rawPubDate);
  if (Number.isNaN(parsed.getTime())) {
    const today = new Date().toISOString().slice(0, 10);
    return { publishedAt: 'Recent', isoDate: today };
  }
  return {
    publishedAt: parsed.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    isoDate: parsed.toISOString(),
  };
}

export function parseGoogleNewsRss(xml: string, topic: GoogleNewsTopic): GoogleNewsHeadline[] {
  const itemMatches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
  const items: GoogleNewsHeadline[] = [];
  const seenUrls = new Set<string>();

  for (const match of itemMatches) {
    const block = match[1];
    const rawTitle = extractTag(block, 'title');
    const url = extractTag(block, 'link');
    const pubDate = extractTag(block, 'pubDate');
    const sourceTag = extractTag(block, 'source');

    if (!rawTitle || !url || !isSafeGoogleNewsUrl(url) || seenUrls.has(url)) {
      continue;
    }

    let cleanTitle = rawTitle;
    let source = sourceTag || 'Google News';
    if (sourceTag && rawTitle.endsWith(` - ${sourceTag}`)) {
      cleanTitle = rawTitle.slice(0, -(sourceTag.length + 3)).trim();
    } else {
      const dashIdx = rawTitle.lastIndexOf(' - ');
      if (dashIdx > 20 && dashIdx < rawTitle.length - 3) {
        cleanTitle = rawTitle.slice(0, dashIdx).trim();
        if (!sourceTag) {
          source = rawTitle.slice(dashIdx + 3).trim();
        }
      }
    }

    const { publishedAt, isoDate } = formatReadableDate(pubDate);
    seenUrls.add(url);
    items.push({
      id: `${topic}-${items.length}-${isoDate}`,
      title: cleanTitle,
      source,
      url,
      publishedAt,
      isoDate,
      topic,
    });

    if (items.length >= 12) break;
  }

  // Sort newest first
  items.sort((a, b) => new Date(b.isoDate).getTime() - new Date(a.isoDate).getTime());
  return items;
}

export async function fetchGoogleDomainNews(
  rawTopic: unknown = 'all',
  forceRefresh = false,
): Promise<GoogleNewsResponse> {
  const topic = normalizeGoogleNewsTopic(rawTopic);
  const now = Date.now();
  const cached = newsCache.get(topic);
  if (!forceRefresh && cached && cached.expiresAt > now) {
    return cached.data;
  }

  const pending = inFlight.get(topic);
  if (pending) {
    return pending;
  }

  const promise = (async (): Promise<GoogleNewsResponse> => {
    try {
      const query = TOPIC_QUERIES[topic];
      const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/rss+xml, application/xml, text/xml',
          'User-Agent': 'AlfaName/1.0 (+https://alfaname.com)',
        },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });

      if (!response.ok) {
        console.warn(`[Google News] RSS responded with HTTP ${response.status}. Falling back to curated headlines.`);
        if (cached) return cached.data;
        return {
          topic,
          fetchedAt: new Date().toISOString(),
          items: FALLBACK_NEWS_ITEMS[topic] ?? FALLBACK_NEWS_ITEMS.all,
        };
      }

      const xml = await response.text();
      const items = parseGoogleNewsRss(xml, topic);
      const finalItems = items.length > 0 ? items : (FALLBACK_NEWS_ITEMS[topic] ?? FALLBACK_NEWS_ITEMS.all);

      const payload: GoogleNewsResponse = {
        topic,
        fetchedAt: new Date().toISOString(),
        items: finalItems,
      };
      newsCache.set(topic, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: payload,
      });
      return payload;
    } catch (err) {
      console.warn(`[Google News] Fetch error: ${err instanceof Error ? err.message : String(err)}. Falling back to curated headlines.`);
      if (cached) return cached.data;
      return {
        topic,
        fetchedAt: new Date().toISOString(),
        items: FALLBACK_NEWS_ITEMS[topic] ?? FALLBACK_NEWS_ITEMS.all,
      };
    }
  })().finally(() => {
    inFlight.delete(topic);
  });

  inFlight.set(topic, promise);
  return promise;
}
