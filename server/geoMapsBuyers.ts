import {
  deriveBuyerTier,
  sanitizeExternalUrl,
  type FindGeoBuyersResponse,
  type GeoMapsBuyer,
  type GeoMapsPlaceInput,
} from '../shared/buyerFinderTypes.ts';
import { decodeHtmlEntities, isPublicResolvableUrl } from './websiteCheck.ts';

const PLACES_TEXT_SEARCH_ENDPOINT = 'https://places.googleapis.com/v1/places:searchText';
const PLACES_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.shortFormattedAddress',
  'places.location',
  'places.googleMapsUri',
  'places.googleMapsLinks',
  'places.websiteUri',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.rating',
  'places.userRatingCount',
  'places.businessStatus',
  'places.primaryTypeDisplayName',
  'nextPageToken',
].join(',');

const MAPS_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const PAGE_FETCH_TIMEOUT_MS = 3200;
const MAX_HTML_BYTES = 180 * 1024;
const MAX_CONTACT_SUBPAGES = 2;

const IGNORED_EMAIL_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'svg',
  'ico',
  'bmp',
  'avif',
  'css',
  'js',
  'mjs',
  'cjs',
  'woff',
  'woff2',
  'ttf',
  'eot',
  'pdf',
  'zip',
  'mp4',
  'mp3',
  'json',
  'xml',
  'map',
]);

const IGNORED_EMAIL_HOSTS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'domain.com',
  'yourdomain.com',
  'email.com',
  'test.com',
  'sentry.io',
  'sentry-next.wixpress.com',
  'wixpress.com',
  'wix.com',
  'squarespace.com',
  'godaddy.com',
  'wordpress.com',
  'schema.org',
  'w3.org',
  'googleapis.com',
  'google.com',
  'gstatic.com',
  'cloudflare.com',
]);

const IGNORED_LOCAL_PARTS = new Set([
  'noreply',
  'no-reply',
  'donotreply',
  'do-not-reply',
  'mailer-daemon',
  'postmaster',
  'u003e',
]);

export class GoogleMapsApiError extends Error {
  statusCode: number;
  quotaExceeded: boolean;
  referrerBlocked: boolean;

  constructor(
    message: string,
    options: { statusCode: number; quotaExceeded?: boolean; referrerBlocked?: boolean },
  ) {
    super(message);
    this.name = 'GoogleMapsApiError';
    this.statusCode = options.statusCode;
    this.quotaExceeded = Boolean(options.quotaExceeded);
    this.referrerBlocked = Boolean(options.referrerBlocked);
  }
}

function getHostname(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

export function isValidBusinessEmail(raw: string): boolean {
  const email = raw.trim().toLowerCase();
  if (email.length < 6 || email.length > 120) return false;
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)) {
    return false;
  }

  const atIdx = email.indexOf('@');
  const local = email.slice(0, atIdx);
  const host = email.slice(atIdx + 1);
  const tld = host.split('.').pop() ?? '';

  if (local.length < 1 || local.length > 64) return false;
  if (host.length < 4 || !host.includes('.')) return false;
  if (tld.length < 2 || tld.length > 18 || /^\d+$/.test(tld)) return false;
  if (IGNORED_EMAIL_EXTENSIONS.has(tld)) return false;
  if (IGNORED_LOCAL_PARTS.has(local)) return false;
  if (IGNORED_EMAIL_HOSTS.has(host)) return false;
  if (host.endsWith('.wixpress.com') || host.endsWith('.sentry.io')) return false;
  if (local.includes('..') || host.includes('..')) return false;

  return true;
}

export function extractEmailsFromHtml(html: string, websiteHost?: string): string[] {
  if (!html) return [];
  const scores = new Map<string, number>();

  const registerEmail = (rawCandidate: string, bonus: number) => {
    let cleaned = rawCandidate.trim().replace(/^mailto:/i, '').split('?')[0]?.trim() ?? '';
    try {
      cleaned = decodeURIComponent(cleaned);
    } catch {
      // Keep raw if percent-decoding fails
    }
    cleaned = decodeHtmlEntities(cleaned).replace(/^["'<(\s]+|["'>),.;:\s]+$/g, '').toLowerCase();
    if (!isValidBusinessEmail(cleaned)) return;

    const host = cleaned.split('@')[1] ?? '';
    const sameDomainBonus =
      websiteHost && (host === websiteHost || host.endsWith(`.${websiteHost}`)) ? 30 : 0;
    const prev = scores.get(cleaned) ?? 0;
    scores.set(cleaned, Math.max(prev, bonus + sameDomainBonus));
  };

  // 1. Explicit mailto: links (highest confidence)
  for (const match of html.matchAll(/href\s*=\s*["']\s*mailto:([^"'>\s?]+)/gi)) {
    if (match[1]) registerEmail(match[1], 100);
  }

  // 2. Visible text & decoded attributes (strip <script> and <style> blocks to avoid noise)
  const stripped = decodeHtmlEntities(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' '),
  );

  for (const match of stripped.matchAll(/[a-z0-9._%+-]{1,64}@[a-z0-9.-]+\.[a-z]{2,18}/gi)) {
    if (match[0]) registerEmail(match[0], 50);
  }

  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([email]) => email)
    .slice(0, 6);
}

export function extractContactLinksFromHtml(html: string, baseUrl: string): string[] {
  const baseHost = getHostname(baseUrl);
  if (!baseHost) return [];

  const scored = new Map<string, number>();
  for (const match of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>/gi)) {
    const rawHref = match[1]?.trim();
    if (!rawHref || /^(?:mailto:|tel:|javascript:|data:)/i.test(rawHref)) continue;
    try {
      const resolved = new URL(rawHref, baseUrl);
      if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') continue;
      const targetHost = resolved.hostname.replace(/^www\./i, '').toLowerCase();
      if (targetHost !== baseHost) continue;

      const pathLower = resolved.pathname.toLowerCase();
      let priority = 0;
      if (/\/(?:contact-us|contact|contactus|get-in-touch|reach-us|kontakt|contacto)\b/.test(pathLower)) {
        priority = 3;
      } else if (/\/(?:about-us|about|team|support|imprint|impressum)\b/.test(pathLower)) {
        priority = 1;
      }
      if (priority > 0) {
        resolved.hash = '';
        const href = resolved.toString();
        if (href !== baseUrl) {
          scored.set(href, Math.max(scored.get(href) ?? 0, priority));
        }
      }
    } catch {
      // Ignore malformed hrefs
    }
  }

  return Array.from(scored.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_CONTACT_SUBPAGES)
    .map(([url]) => url);
}

async function fetchPublicHtmlPage(
  rawUrl: string,
): Promise<{ finalUrl: string; html: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PAGE_FETCH_TIMEOUT_MS);

  let currentUrl = rawUrl;
  try {
    for (let hop = 0; hop <= 2; hop += 1) {
      const validated = await isPublicResolvableUrl(currentUrl);
      if (!validated) return null;

      const res = await fetch(validated.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AlfaNameBot/1.0; +https://alfaname.com)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc || hop === 2) return null;
        currentUrl = new URL(loc, validated.toString()).toString();
        continue;
      }

      if (!res.ok) {
        await res.body?.cancel().catch(() => undefined);
        return null;
      }

      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.toLowerCase().includes('text/html')) {
        await res.body?.cancel().catch(() => undefined);
        return null;
      }

      if (!res.body) return null;
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8', { fatal: false });
      let total = 0;
      let html = '';

      try {
        while (total < MAX_HTML_BYTES) {
          const { value, done } = await reader.read();
          if (done || !value) break;
          total += value.byteLength;
          html += decoder.decode(value, { stream: true });
        }
      } finally {
        await reader.cancel().catch(() => undefined);
      }

      return { finalUrl: validated.toString(), html };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function scrapePublicEmailsForWebsite(
  rawWebsiteUri?: string,
): Promise<{ emails: string[]; sourceUrls: string[]; resolvedWebsiteUri?: string }> {
  const safeUrl = sanitizeExternalUrl(rawWebsiteUri);
  if (!safeUrl) {
    return { emails: [], sourceUrls: [] };
  }

  const homepage = await fetchPublicHtmlPage(safeUrl);
  if (!homepage) {
    return { emails: [], sourceUrls: [], resolvedWebsiteUri: safeUrl };
  }

  const host = getHostname(homepage.finalUrl) || getHostname(safeUrl);
  const foundEmails = new Set<string>();
  const sourceUrls = new Set<string>();

  for (const email of extractEmailsFromHtml(homepage.html, host)) {
    foundEmails.add(email);
  }
  if (foundEmails.size > 0) {
    sourceUrls.add(homepage.finalUrl);
  }

  // If homepage has no visible emails yet, check up to 2 discovered contact/about pages.
  if (foundEmails.size === 0) {
    const contactLinks = extractContactLinksFromHtml(homepage.html, homepage.finalUrl);
    if (contactLinks.length > 0) {
      const subpages = await Promise.allSettled(
        contactLinks.map((link) => fetchPublicHtmlPage(link)),
      );
      for (const sub of subpages) {
        if (sub.status !== 'fulfilled' || !sub.value) continue;
        const pageEmails = extractEmailsFromHtml(sub.value.html, host);
        if (pageEmails.length > 0) {
          sourceUrls.add(sub.value.finalUrl);
          for (const email of pageEmails) {
            foundEmails.add(email);
          }
        }
      }
    }
  }

  return {
    emails: Array.from(foundEmails).slice(0, 6),
    sourceUrls: Array.from(sourceUrls),
    resolvedWebsiteUri: homepage.finalUrl,
  };
}

interface RawGooglePlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  googleMapsUri?: string;
  googleMapsLinks?: { placeUri?: string };
  websiteUri?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
  primaryTypeDisplayName?: { text?: string };
}

function mapRawPlaceToInput(raw: RawGooglePlace): GeoMapsPlaceInput | null {
  const placeId = raw.id?.trim();
  const companyName = raw.displayName?.text?.trim();
  if (!placeId || !companyName) return null;

  const googleMapsUri =
    sanitizeExternalUrl(raw.googleMapsUri) ??
    sanitizeExternalUrl(raw.googleMapsLinks?.placeUri) ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(companyName)}&query_place_id=${encodeURIComponent(placeId)}`;

  return {
    placeId,
    companyName: companyName.slice(0, 160),
    category: raw.primaryTypeDisplayName?.text?.trim() || 'Local Business',
    formattedAddress: raw.formattedAddress?.trim() || '',
    shortAddress: raw.shortFormattedAddress?.trim() || undefined,
    location:
      typeof raw.location?.latitude === 'number' && typeof raw.location?.longitude === 'number'
        ? { lat: raw.location.latitude, lng: raw.location.longitude }
        : undefined,
    googleMapsUri,
    websiteUri: sanitizeExternalUrl(raw.websiteUri),
    phone: raw.nationalPhoneNumber?.trim() || raw.internationalPhoneNumber?.trim() || undefined,
    rating: typeof raw.rating === 'number' ? raw.rating : undefined,
    userRatingCount: typeof raw.userRatingCount === 'number' ? raw.userRatingCount : undefined,
    businessStatus: raw.businessStatus?.trim() || undefined,
  };
}

export async function searchGoogleMapsPlaces(
  textQuery: string,
  apiKey: string,
  pageToken?: string,
): Promise<{ places: GeoMapsPlaceInput[]; nextPageToken?: string }> {
  const body: Record<string, unknown> = {
    textQuery,
    pageSize: 20,
    languageCode: 'en',
  };
  if (pageToken) {
    body.pageToken = pageToken;
  }

  const res = await fetch(PLACES_TEXT_SEARCH_ENDPOINT, {
    method: 'POST',
    signal: AbortSignal.timeout(12000),
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': PLACES_FIELD_MASK,
      'X-Goog-Maps-Solution-ID': MAPS_ATTRIBUTION_ID,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let apiStatus = '';
    let apiMsg = '';
    try {
      const errJson = JSON.parse(errText) as {
        error?: { status?: string; message?: string };
      };
      apiStatus = errJson.error?.status ?? '';
      apiMsg = errJson.error?.message ?? '';
    } catch {
      apiMsg = errText.slice(0, 200);
    }

    if (res.status === 429 || apiStatus === 'RESOURCE_EXHAUSTED') {
      throw new GoogleMapsApiError(
        'Google Maps Platform quota reached. Please check your Maps API quota or billing account.',
        { statusCode: 429, quotaExceeded: true },
      );
    }
    if (res.status === 403 || apiStatus === 'PERMISSION_DENIED') {
      const referrerBlocked =
        /referer|referrer|http_referer|requests from referer/i.test(apiMsg);
      throw new GoogleMapsApiError(
        referrerBlocked
          ? 'Maps API key is HTTP-referrer restricted; switching to browser Google Maps lookup.'
          : apiMsg || 'Google Maps Places API (New) permission denied. Verify the key has Places API (New) enabled.',
        { statusCode: 403, referrerBlocked },
      );
    }
    throw new GoogleMapsApiError(
      apiMsg || `Google Maps Places API returned HTTP ${res.status}.`,
      { statusCode: res.status >= 400 && res.status < 500 ? res.status : 502 },
    );
  }

  const payload = (await res.json()) as {
    places?: RawGooglePlace[];
    nextPageToken?: string;
  };

  const mapped: GeoMapsPlaceInput[] = [];
  for (const raw of payload.places ?? []) {
    const item = mapRawPlaceToInput(raw);
    if (item) mapped.push(item);
  }

  return {
    places: mapped,
    nextPageToken: payload.nextPageToken,
  };
}

function computeGeoBuyerFitScore(place: GeoMapsPlaceInput, emails: string[]): number {
  let score = 42;
  if (emails.length > 0) score += 26;
  if (place.websiteUri) score += 12;
  if (typeof place.rating === 'number' && place.rating >= 4.2) score += 8;
  if (typeof place.userRatingCount === 'number') {
    if (place.userRatingCount >= 100) score += 10;
    else if (place.userRatingCount >= 25) score += 6;
    else if (place.userRatingCount >= 5) score += 3;
  }
  if (place.businessStatus === 'OPERATIONAL') score += 4;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function suggestPlaceholderGeoDomain(city: string, service: string): string {
  const c = city.replace(/[^a-z0-9]/gi, '');
  const s = service.replace(/[^a-z0-9]/gi, '');
  return `${c || 'Local'}${s || 'Service'}.com`;
}

export async function enrichPlacesWithEmails(params: {
  places: GeoMapsPlaceInput[];
  query: string;
  domain?: string;
  service: string;
  city: string;
  onlyWithEmails: boolean;
}): Promise<FindGeoBuyersResponse> {
  const uniqueById = new Map<string, GeoMapsPlaceInput>();
  for (const p of params.places) {
    if (!uniqueById.has(p.placeId)) {
      uniqueById.set(p.placeId, p);
    }
  }
  const uniquePlaces = Array.from(uniqueById.values());

  const scraped = new Array<{ emails: string[]; sourceUrls: string[]; resolvedWebsiteUri?: string }>(
    uniquePlaces.length,
  );
  const concurrency = 6;
  let nextIdx = 0;

  async function worker() {
    while (nextIdx < uniquePlaces.length) {
      const idx = nextIdx++;
      scraped[idx] = await scrapePublicEmailsForWebsite(uniquePlaces[idx].websiteUri);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, uniquePlaces.length) }, () => worker()),
  );

  const targetDomain = params.domain?.trim() || suggestPlaceholderGeoDomain(params.city, params.service);

  const enriched: GeoMapsBuyer[] = uniquePlaces.map((place, idx) => {
    const emailRes = scraped[idx] ?? { emails: [], sourceUrls: [] };
    const finalWebsite = emailRes.resolvedWebsiteUri ?? place.websiteUri;
    const websiteDomain = getHostname(finalWebsite) || undefined;
    const fitScore = computeGeoBuyerFitScore(place, emailRes.emails);

    const whyBetterOff = websiteDomain
      ? `Currently listed on Google Maps (${websiteDomain}). Owning ${targetDomain} captures exact local "${params.service} in ${params.city}" search trust, type-in traffic, and ad click-through lift.`
      : `Established local business in ${params.city} listed on Google Maps. Owning ${targetDomain} gives instant regional authority and high-intent search visibility.`;

    const subject = params.domain
      ? `${params.domain} — exact-match local domain for ${place.companyName}`
      : `Exact-match local domain opportunity for ${place.companyName}`;

    const body = [
      `Hi ${place.companyName} team,`,
      '',
      `I found ${place.companyName} while researching top ${params.service} providers in ${params.city} on Google Maps.`,
      params.domain
        ? `I currently own ${params.domain}, an exact-match geo domain built for local ${params.service} visibility and ad trust in ${params.city}.`
        : `I specialize in exact-match local domains (such as ${targetDomain}) that help established businesses capture direct "${params.service} ${params.city}" search traffic.`,
      '',
      'Would you be open to discussing acquiring this domain for your brand?',
      '',
      'Best regards,',
    ].join('\n');

    return {
      rank: 0,
      placeId: place.placeId,
      companyName: place.companyName,
      category: place.category || params.service,
      formattedAddress: place.formattedAddress || params.city,
      shortAddress: place.shortAddress,
      location: place.location,
      googleMapsUri:
        place.googleMapsUri ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.companyName)}`,
      websiteUri: finalWebsite,
      websiteDomain,
      phone: place.phone,
      rating: place.rating,
      userRatingCount: place.userRatingCount,
      businessStatus: place.businessStatus,
      emails: emailRes.emails,
      emailSourceUrls: emailRes.sourceUrls,
      fitScore,
      fitTier: deriveBuyerTier(fitScore),
      whyBetterOff,
      suggestedPitch: { subject, body },
    };
  });

  enriched.sort((a, b) => {
    const aHasEmail = a.emails.length > 0 ? 1 : 0;
    const bHasEmail = b.emails.length > 0 ? 1 : 0;
    if (bHasEmail !== aHasEmail) return bHasEmail - aHasEmail;
    if (b.fitScore !== a.fitScore) return b.fitScore - a.fitScore;
    return (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0);
  });

  const emailsFoundCount = enriched.filter((b) => b.emails.length > 0).length;
  const filtered = params.onlyWithEmails
    ? enriched.filter((b) => b.emails.length > 0)
    : enriched;

  const ranked = filtered.map((b, idx) => ({ ...b, rank: idx + 1 }));

  return {
    query: params.query,
    ...(params.domain ? { domain: params.domain } : {}),
    service: params.service,
    city: params.city,
    researchedAt: new Date().toISOString(),
    source: 'google_maps_places_api',
    totalMapsResults: enriched.length,
    emailsFoundCount,
    onlyWithEmails: params.onlyWithEmails,
    buyers: ranked,
  };
}

export async function runGeoMapsBuyerSearch(params: {
  apiKey: string;
  domain?: string;
  service: string;
  city: string;
  onlyWithEmails: boolean;
  searchPlacesOverride?: (
    textQuery: string,
    pageToken?: string,
  ) => Promise<{ places: GeoMapsPlaceInput[]; nextPageToken?: string }>;
  scrapeEmailsOverride?: (
    websiteUri?: string,
  ) => Promise<{ emails: string[]; sourceUrls: string[]; resolvedWebsiteUri?: string }>;
}): Promise<FindGeoBuyersResponse> {
  const query = `${params.service} in ${params.city}`.trim();
  const searchFn =
    params.searchPlacesOverride ??
    ((q: string, token?: string) => searchGoogleMapsPlaces(q, params.apiKey, token));

  const page1 = await searchFn(query);
  if (params.scrapeEmailsOverride) {
    const allPlaces: GeoMapsPlaceInput[] = [...page1.places];
    if (page1.nextPageToken && allPlaces.filter((p) => Boolean(p.websiteUri)).length < 12) {
      const page2 = await searchFn(query, page1.nextPageToken).catch(() => ({
        places: [] as GeoMapsPlaceInput[],
      }));
      allPlaces.push(...page2.places);
    }
    const uniqueById = new Map<string, GeoMapsPlaceInput>();
    for (const p of allPlaces) {
      if (!uniqueById.has(p.placeId)) uniqueById.set(p.placeId, p);
    }
    const uniquePlaces = Array.from(uniqueById.values());
    const scraped = await Promise.all(
      uniquePlaces.map((p) => params.scrapeEmailsOverride!(p.websiteUri)),
    );
    const targetDomain = params.domain?.trim() || suggestPlaceholderGeoDomain(params.city, params.service);
    const enriched: GeoMapsBuyer[] = uniquePlaces.map((place, idx) => {
      const emailRes = scraped[idx] ?? { emails: [], sourceUrls: [] };
      const finalWebsite = emailRes.resolvedWebsiteUri ?? place.websiteUri;
      const websiteDomain = getHostname(finalWebsite) || undefined;
      const fitScore = computeGeoBuyerFitScore(place, emailRes.emails);
      return {
        rank: 0,
        placeId: place.placeId,
        companyName: place.companyName,
        category: place.category || params.service,
        formattedAddress: place.formattedAddress || params.city,
        shortAddress: place.shortAddress,
        location: place.location,
        googleMapsUri:
          place.googleMapsUri ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.companyName)}`,
        websiteUri: finalWebsite,
        websiteDomain,
        phone: place.phone,
        rating: place.rating,
        userRatingCount: place.userRatingCount,
        businessStatus: place.businessStatus,
        emails: emailRes.emails,
        emailSourceUrls: emailRes.sourceUrls,
        fitScore,
        fitTier: deriveBuyerTier(fitScore),
        whyBetterOff: websiteDomain
          ? `Currently listed on Google Maps (${websiteDomain}). Owning ${targetDomain} captures exact local "${params.service} in ${params.city}" trust.`
          : `Listed on Google Maps in ${params.city}.`,
        suggestedPitch: {
          subject: params.domain
            ? `${params.domain} — exact-match local domain for ${place.companyName}`
            : `Exact-match local domain opportunity for ${place.companyName}`,
          body: `Hi ${place.companyName} team,\n\nI found ${place.companyName} on Google Maps while researching ${params.service} in ${params.city}.`,
        },
      };
    });
    const emailsFoundCount = enriched.filter((b) => b.emails.length > 0).length;
    const filtered = params.onlyWithEmails
      ? enriched.filter((b) => b.emails.length > 0)
      : enriched;
    return {
      query,
      ...(params.domain ? { domain: params.domain } : {}),
      service: params.service,
      city: params.city,
      researchedAt: new Date().toISOString(),
      source: 'google_maps_places_api',
      totalMapsResults: enriched.length,
      emailsFoundCount,
      onlyWithEmails: params.onlyWithEmails,
      buyers: filtered.map((b, i) => ({ ...b, rank: i + 1 })),
    };
  }

  const page1Enriched = await enrichPlacesWithEmails({
    places: page1.places,
    query,
    domain: params.domain,
    service: params.service,
    city: params.city,
    onlyWithEmails: false,
  });

  let mergedBuyers = page1Enriched.buyers;
  if (page1.nextPageToken && page1Enriched.emailsFoundCount < 8) {
    const page2 = await searchFn(query, page1.nextPageToken).catch(() => ({
      places: [] as GeoMapsPlaceInput[],
    }));
    if (page2.places.length > 0) {
      const seenIds = new Set(mergedBuyers.map((b) => b.placeId));
      const newPlaces = page2.places.filter((p) => !seenIds.has(p.placeId));
      if (newPlaces.length > 0) {
        const page2Enriched = await enrichPlacesWithEmails({
          places: newPlaces,
          query,
          domain: params.domain,
          service: params.service,
          city: params.city,
          onlyWithEmails: false,
        });
        mergedBuyers = [...mergedBuyers, ...page2Enriched.buyers].sort((a, b) => {
          const aHasEmail = a.emails.length > 0 ? 1 : 0;
          const bHasEmail = b.emails.length > 0 ? 1 : 0;
          if (bHasEmail !== aHasEmail) return bHasEmail - aHasEmail;
          if (b.fitScore !== a.fitScore) return b.fitScore - a.fitScore;
          return (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0);
        });
      }
    }
  }

  const emailsFoundCount = mergedBuyers.filter((b) => b.emails.length > 0).length;
  const visible = params.onlyWithEmails
    ? mergedBuyers.filter((b) => b.emails.length > 0)
    : mergedBuyers;

  return {
    query,
    ...(params.domain ? { domain: params.domain } : {}),
    service: params.service,
    city: params.city,
    researchedAt: new Date().toISOString(),
    source: 'google_maps_places_api',
    totalMapsResults: mergedBuyers.length,
    emailsFoundCount,
    onlyWithEmails: params.onlyWithEmails,
    buyers: visible.map((b, i) => ({ ...b, rank: i + 1 })),
  };
}
