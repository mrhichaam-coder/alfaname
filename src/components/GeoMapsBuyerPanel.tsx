import { useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  Star,
} from 'lucide-react';
import { escapeCsvCell } from '../../shared/domainTypes.ts';
import {
  BUYER_HOSTNAME_REGEX,
  extractGeoDomainParts,
  normalizeBuyerDomain,
  sanitizeExternalUrl,
  type FindGeoBuyersResponse,
  type GeoMapsBuyer,
  type GeoMapsPlaceInput,
} from '../../shared/buyerFinderTypes.ts';
import { buildNonJsonErrorMessage, readJsonSafely } from '../utils/safeJson.ts';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
const GEO_QUICK_SAMPLES = [
  { domain: 'AustinPlumber.com', service: 'Plumber', city: 'Austin, TX' },
  { domain: 'MiamiDentist.com', service: 'Dentist', city: 'Miami, FL' },
  { domain: 'DenverRoofing.com', service: 'Roofing Contractor', city: 'Denver, CO' },
  { domain: 'ChicagoRealty.com', service: 'Real Estate Agency', city: 'Chicago, IL' },
] as const;

type BrowserPlacesSearchFn = (
  textQuery: string,
) => Promise<GeoMapsPlaceInput[]>;

function PlacesFallbackBridge({
  searchFnRef,
}: {
  searchFnRef: { current: BrowserPlacesSearchFn | null };
}) {
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    if (!placesLib) {
      searchFnRef.current = null;
      return;
    }

    searchFnRef.current = async (textQuery: string): Promise<GeoMapsPlaceInput[]> => {
      const { places } = await placesLib.Place.searchByText({
        textQuery,
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'googleMapsURI',
          'websiteURI',
          'nationalPhoneNumber',
          'rating',
          'userRatingCount',
          'businessStatus',
          'primaryTypeDisplayName',
        ],
        maxResultCount: 20,
      });

      const out: GeoMapsPlaceInput[] = [];
      for (const p of places ?? []) {
        if (!p.id || !p.displayName) continue;
        const locLat = p.location?.lat();
        const locLng = p.location?.lng();
        out.push({
          placeId: p.id,
          companyName: p.displayName,
          category: p.primaryTypeDisplayName ?? 'Local Business',
          formattedAddress: p.formattedAddress ?? '',
          location:
            typeof locLat === 'number' && typeof locLng === 'number'
              ? { lat: locLat, lng: locLng }
              : undefined,
          googleMapsUri: p.googleMapsURI ?? undefined,
          websiteUri: p.websiteURI ?? undefined,
          phone: p.nationalPhoneNumber ?? undefined,
          rating: typeof p.rating === 'number' ? p.rating : undefined,
          userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
          businessStatus: p.businessStatus ?? undefined,
        });
      }
      return out;
    };

    return () => {
      searchFnRef.current = null;
    };
  }, [placesLib, searchFnRef]);

  return null;
}

function GeoBuyerCard({ buyer }: { buyer: GeoMapsBuyer }) {
  const [pitchOpen, setPitchOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const safeWebsiteUrl = sanitizeExternalUrl(buyer.websiteUri);
  const safeMapsUrl = sanitizeExternalUrl(buyer.googleMapsUri) ?? '#';

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const buildMailtoHref = (email: string) =>
    `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(buyer.suggestedPitch.subject)}&body=${encodeURIComponent(buyer.suggestedPitch.body)}`;

  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-colors dark:border-[#242424] dark:bg-[#0D0D0D]">
      {/* Top Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 p-5 sm:flex-row sm:items-start dark:border-white/10">
        <div className="flex min-w-0 items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-[family-name:var(--font-mono)] text-sm font-bold tabular-nums ${
              buyer.rank === 1
                ? 'bg-[#E3FF00] text-black'
                : 'border border-neutral-300 bg-neutral-100 text-neutral-900 dark:border-white/15 dark:bg-white/8 dark:text-white'
            }`}
          >
            #{buyer.rank}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-neutral-950 dark:text-white">
                {buyer.companyName}
              </h3>
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-[#E3FF00]/30 dark:bg-[#E3FF00]/10 dark:text-[#E3FF00]">
                Google Maps
              </span>
              <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:border-white/15 dark:bg-white/10 dark:text-neutral-200">
                {buyer.category}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <span>{buyer.formattedAddress}</span>
              </span>
              {typeof buyer.rating === 'number' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-neutral-900 dark:text-white">
                    <Star className="h-3.5 w-3.5 fill-[#E3FF00] text-black dark:text-[#E3FF00]" />
                    <span>{buyer.rating.toFixed(1)}</span>
                    {typeof buyer.userRatingCount === 'number' && (
                      <span className="text-neutral-500 dark:text-neutral-400">
                        ({buyer.userRatingCount} reviews)
                      </span>
                    )}
                  </span>
                </>
              )}
            </div>

            <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {buyer.whyBetterOff}
            </p>
          </div>
        </div>

        {/* Fit Score */}
        <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Local Fit
          </div>
          <div className="flex items-baseline gap-0.5 font-[family-name:var(--font-mono)] tabular-nums">
            <span className="text-3xl font-bold leading-none text-neutral-950 dark:text-[#E3FF00]">
              {buyer.fitScore}
            </span>
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">/100</span>
          </div>
        </div>
      </div>

      {/* Extracted Public Emails & Direct Google Maps Actions */}
      <div className="grid grid-cols-1 gap-4 border-b border-neutral-200 bg-neutral-50/70 p-5 md:grid-cols-[1.35fr_1fr] dark:border-white/10 dark:bg-[#0A0A0A]">
        {/* Emails Column */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
              <Mail className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
              <span>Published Contact Emails ({buyer.emails.length})</span>
            </span>
            {buyer.emailSourceUrls.length > 0 && (
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                Extracted from website
              </span>
            )}
          </div>

          {buyer.emails.length > 0 ? (
            <div className="space-y-1.5">
              {buyer.emails.map((email) => (
                <div
                  key={email}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 dark:border-white/15 dark:bg-[#121212]"
                >
                  <span className="font-[family-name:var(--font-mono)] text-xs font-semibold text-neutral-950 dark:text-[#E3FF00]">
                    {email}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyText(email, `email-${email}`)}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-300 bg-neutral-50 px-2.5 text-[11px] font-semibold text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                    >
                      {copiedKey === `email-${email}` ? (
                        <>
                          <Check className="h-3 w-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <a
                      href={buildMailtoHref(email)}
                      className="inline-flex h-7 items-center gap-1 rounded-md bg-black px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#E3FF00] hover:text-black dark:bg-[#E3FF00] dark:text-black dark:hover:bg-[#d2ec00]"
                    >
                      <Mail className="h-3 w-3" />
                      <span>Send Pitch</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-neutral-300 bg-white px-3 py-2.5 text-xs text-neutral-500 dark:border-white/15 dark:bg-[#121212] dark:text-neutral-400">
              No public email published on the listed website homepage or contact page.
            </div>
          )}
        </div>

        {/* Maps, Website, Phone Column */}
        <div className="space-y-2 text-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
            Google Maps Listing Details
          </div>

          <div className="space-y-1.5 rounded-lg border border-neutral-200 bg-white p-3 dark:border-white/15 dark:bg-[#121212]">
            {safeWebsiteUrl && (
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-neutral-700 dark:text-neutral-300">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                  <a
                    href={safeWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate font-[family-name:var(--font-mono)] font-medium underline decoration-neutral-300 underline-offset-2 hover:text-black dark:hover:text-[#E3FF00]"
                  >
                    {buyer.websiteDomain || safeWebsiteUrl}
                  </a>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
              </div>
            )}

            {buyer.phone && (
              <div className="flex items-center gap-1.5 text-neutral-700 dark:text-neutral-300">
                <Phone className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <span className="font-[family-name:var(--font-mono)]">{buyer.phone}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {safeMapsUrl !== '#' && (
                <a
                  href={safeMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-300 bg-neutral-50 px-2.5 text-[11px] font-semibold text-neutral-900 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                >
                  <span>View on Google Maps</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pitch Draft Drawer */}
      <div className="bg-neutral-50/70 px-5 py-3 dark:bg-[#080808]">
        <button
          type="button"
          onClick={() => setPitchOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-neutral-800 transition-colors hover:text-black dark:text-neutral-200 dark:hover:text-[#E3FF00]"
        >
          <span className="inline-flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 text-neutral-600 dark:text-[#E3FF00]" />
            <span>Personalized Geo Domain Pitch Draft</span>
          </span>
          {pitchOpen ? (
            <ChevronUp className="h-4 w-4 text-neutral-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-neutral-500" />
          )}
        </button>

        {pitchOpen && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#111111]">
            <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-2.5 dark:border-white/10">
              <div className="min-w-0 text-xs">
                <span className="font-semibold text-neutral-500 dark:text-neutral-400">
                  Subject:{' '}
                </span>
                <span className="font-medium text-neutral-950 dark:text-white">
                  {buyer.suggestedPitch.subject}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void copyText(buyer.suggestedPitch.subject, 'subject')}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-neutral-300 bg-neutral-50 px-2.5 text-[11px] font-semibold text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                {copiedKey === 'subject' ? (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {buyer.suggestedPitch.body}
            </pre>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => void copyText(buyer.suggestedPitch.body, 'body')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-black px-3 text-xs font-semibold text-white transition-colors hover:bg-[#E3FF00] hover:text-black dark:bg-[#E3FF00] dark:text-black dark:hover:bg-[#d2ec00]"
              >
                {copiedKey === 'body' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Pitch Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Email Draft</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

export function GeoMapsBuyerPanel() {
  const [domainInput, setDomainInput] = useState('');
  const [serviceInput, setServiceInput] = useState('');
  const [cityInput, setCityInput] = useState('');
  const [serviceEdited, setServiceEdited] = useState(false);
  const [cityEdited, setCityEdited] = useState(false);
  const [onlyWithEmails, setOnlyWithEmails] = useState(true);

  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FindGeoBuyersResponse | null>(null);
  const [copiedAllEmails, setCopiedAllEmails] = useState(false);

  const browserPlacesSearchRef = useRef<BrowserPlacesSearchFn | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastFailedRequestKeyRef = useRef<string | null>(null);

  const handleDomainChange = (nextVal: string) => {
    setDomainInput(nextVal);
    if (!nextVal.trim()) {
      if (!serviceEdited) setServiceInput('');
      if (!cityEdited) setCityInput('');
      return;
    }
    const parsed = extractGeoDomainParts(nextVal);
    if (!serviceEdited && parsed.service) {
      setServiceInput(parsed.service);
    }
    if (!cityEdited && parsed.city) {
      setCityInput(parsed.city);
    }
  };

  const executeGeoSearch = async (params?: {
    domain: string;
    service: string;
    city: string;
    onlyEmails?: boolean;
  }) => {
    const rawDomain = (params?.domain ?? domainInput).trim();
    const normalizedDomain = rawDomain ? normalizeBuyerDomain(rawDomain) : '';
    const extracted = normalizedDomain
      ? extractGeoDomainParts(normalizedDomain)
      : { city: '', service: '' };
    const effectiveService = (params?.service ?? serviceInput).trim() || extracted.service;
    const effectiveCity = (params?.city ?? cityInput).trim() || extracted.city;
    const effectiveOnlyEmails = params?.onlyEmails ?? onlyWithEmails;

    if (params) {
      setDomainInput(params.domain);
      setServiceInput(effectiveService);
      setCityInput(effectiveCity);
      setServiceEdited(false);
      setCityEdited(false);
    }

    if (effectiveService.length < 2 || effectiveCity.length < 2) {
      setError(
        'Enter both a local business niche/service (e.g. Plumber) and city (e.g. Austin, TX), or enter a valid geo domain like AustinPlumber.com.',
      );
      return;
    }

    const validDomain =
      normalizedDomain && BUYER_HOSTNAME_REGEX.test(normalizedDomain) ? normalizedDomain : undefined;
    const requestKey = `${validDomain ?? ''}|${effectiveService.toLowerCase()}|${effectiveCity.toLowerCase()}|${effectiveOnlyEmails}`;

    // Never auto-retrigger an identical latched 429/403/400 failure unless user edits inputs
    if (lastFailedRequestKeyRef.current === requestKey && !params) {
      return;
    }

    setError(null);
    setIsSearching(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/domains/find-geo-buyers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          domain: validDomain,
          service: effectiveService,
          city: effectiveCity,
          onlyWithEmails: effectiveOnlyEmails,
        }),
      });

      const parsed = await readJsonSafely<
        FindGeoBuyersResponse & {
          error?: string;
          quotaExceeded?: boolean;
          referrerBlocked?: boolean;
        }
      >(res);

      if (!parsed.ok || !parsed.data) {
        throw new Error(buildNonJsonErrorMessage(res, 'Could not complete Google Maps buyer lookup.'));
      }

      if (res.status === 429 || parsed.data.quotaExceeded) {
        lastFailedRequestKeyRef.current = requestKey;
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        throw new Error(parsed.data.error || 'Google Maps Platform quota reached.');
      }

      // If the Maps key is HTTP-referrer restricted, use the browser Google Maps Places SDK directly
      // and send those real Google Maps places to the server solely for website email extraction.
      if (
        res.status === 403 &&
        parsed.data.referrerBlocked &&
        browserPlacesSearchRef.current
      ) {
        const places = await browserPlacesSearchRef.current(`${effectiveService} in ${effectiveCity}`);
        if (places.length === 0) {
          throw new Error(`No Google Maps businesses found for "${effectiveService} in ${effectiveCity}".`);
        }
        const enrichRes = await fetch('/api/domains/enrich-geo-emails', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            domain: validDomain,
            service: effectiveService,
            city: effectiveCity,
            onlyWithEmails: effectiveOnlyEmails,
            places,
          }),
        });
        const enriched = await readJsonSafely<FindGeoBuyersResponse & { error?: string }>(enrichRes);
        if (!enrichRes.ok || !enriched.ok || !enriched.data) {
          throw new Error(
            enriched.data?.error || 'Could not extract public emails from Google Maps websites.',
          );
        }
        lastFailedRequestKeyRef.current = null;
        setResult(enriched.data);
        return;
      }

      if (!res.ok) {
        if (res.status === 400 || res.status === 403) {
          lastFailedRequestKeyRef.current = requestKey;
        }
        throw new Error(parsed.data.error || 'Could not complete Google Maps buyer lookup.');
      }

      lastFailedRequestKeyRef.current = null;
      setResult(parsed.data);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Unable to search Google Maps right now.';
      if (/RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|quota/i.test(msg) && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setError(msg);
    } finally {
      if (abortRef.current === controller) {
        setIsSearching(false);
      }
    }
  };

  const uniqueEmails = useMemo(() => {
    if (!result) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const b of result.buyers) {
      for (const e of b.emails) {
        if (!seen.has(e)) {
          seen.add(e);
          list.push(e);
        }
      }
    }
    return list;
  }, [result]);

  const averageRating = useMemo(() => {
    if (!result) return null;
    const rated = result.buyers.filter((b) => typeof b.rating === 'number');
    if (rated.length === 0) return null;
    const sum = rated.reduce((acc, b) => acc + (b.rating ?? 0), 0);
    return (sum / rated.length).toFixed(1);
  }, [result]);

  const copyAllEmails = async () => {
    if (uniqueEmails.length === 0) return;
    try {
      await navigator.clipboard.writeText(uniqueEmails.join(', '));
      setCopiedAllEmails(true);
      window.setTimeout(() => setCopiedAllEmails(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const exportCsv = () => {
    if (!result || result.buyers.length === 0) return;
    const headers = [
      'Rank',
      'Business Name',
      'Category',
      'Primary Email',
      'All Public Emails',
      'Phone',
      'Website',
      'Google Maps URL',
      'Address',
      'Google Rating',
      'Review Count',
      'Local Fit Score',
      'Pitch Subject',
      'Pitch Body',
    ];
    const rows = result.buyers.map((b) => [
      String(b.rank),
      b.companyName,
      b.category,
      b.emails[0] ?? '',
      b.emails.join('; '),
      b.phone ?? '',
      b.websiteUri ?? '',
      b.googleMapsUri,
      b.formattedAddress,
      b.rating !== undefined ? b.rating.toFixed(1) : '',
      b.userRatingCount !== undefined ? String(b.userRatingCount) : '',
      String(b.fitScore),
      b.suggestedPitch.subject,
      b.suggestedPitch.body,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const fileLabel = (result.domain || `${result.city}-${result.service}`).toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
    link.download = `alfaname-google-maps-buyers-${fileLabel}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const formContent = (
    <div className="space-y-5">
      {/* Geo Buyer Search Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void executeGeoSearch();
        }}
        className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:p-6 dark:border-[#242424] dark:bg-[#0D0D0D]"
      >
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[1.15fr_1fr_1fr_auto] md:items-end">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Geo Domain to Sell
            </span>
            <input
              type="text"
              value={domainInput}
              onChange={(e) => handleDomainChange(e.target.value)}
              placeholder="e.g. AustinPlumber.com"
              className="h-11 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 font-[family-name:var(--font-mono)] text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Business Niche / Service
            </span>
            <input
              type="text"
              value={serviceInput}
              onChange={(e) => {
                setServiceInput(e.target.value);
                setServiceEdited(Boolean(e.target.value.trim()));
              }}
              placeholder="e.g. Plumber, Dentist, Roofing"
              className="h-11 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              City / Location
            </span>
            <input
              type="text"
              value={cityInput}
              onChange={(e) => {
                setCityInput(e.target.value);
                setCityEdited(Boolean(e.target.value.trim()));
              }}
              placeholder="e.g. Austin, TX"
              className="h-11 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
            />
          </label>

          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E3FF00] px-5 text-sm font-bold text-black transition-colors hover:bg-[#d2ec00] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSearching ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Scanning Maps…</span>
              </>
            ) : (
              <>
                <MapPin className="h-4 w-4" />
                <span>Find Maps Buyers</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-3 border-t border-neutral-200 pt-3.5 text-xs sm:flex-row sm:items-center dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-neutral-500 dark:text-neutral-400">Quick test:</span>
            {GEO_QUICK_SAMPLES.map((sample) => (
              <button
                key={sample.domain}
                type="button"
                disabled={isSearching}
                onClick={() =>
                  void executeGeoSearch({
                    domain: sample.domain,
                    service: sample.service,
                    city: sample.city,
                  })
                }
                className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] font-medium text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black disabled:opacity-50 dark:border-white/12 dark:bg-white/[0.04] dark:text-neutral-200 dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                {sample.domain}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-700 dark:text-neutral-300">
            <input
              type="checkbox"
              checked={onlyWithEmails}
              onChange={(e) => {
                const next = e.target.checked;
                setOnlyWithEmails(next);
                if (result) {
                  void executeGeoSearch({
                    domain: result.domain ?? domainInput,
                    service: result.service,
                    city: result.city,
                    onlyEmails: next,
                  });
                }
              }}
              className="h-4 w-4 rounded border-neutral-300 accent-black dark:accent-[#E3FF00]"
            />
            <span>Only Google Maps results with emails</span>
          </label>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Initial State Methodology */}
      {!result && !isSearching && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              num: '01',
              icon: MapPin,
              title: '100% Google Maps Only',
              desc: 'Every candidate is queried directly from Google Maps Platform (Places API) using your geo domain’s exact service niche and target city.',
            },
            {
              num: '02',
              icon: Mail,
              title: 'Verified Public Emails',
              desc: 'Automatically inspects each Google Maps business website and contact page to extract real published contact emails—never guessed.',
            },
            {
              num: '03',
              icon: Search,
              title: '1-Click Pitch & CSV Export',
              desc: 'Send direct geo-upgrade pitches, copy all found emails in one click, or export phone numbers, addresses, and Maps URLs to CSV.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.num}
                className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#242424] dark:bg-[#0D0D0D]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 bg-[#E3FF00] text-black">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                    {card.num}
                  </span>
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-neutral-950 dark:text-white">
                  {card.title}
                </h2>
                <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </section>
      )}

      {/* Loading State */}
      {isSearching && (
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-[#242424] dark:bg-[#0D0D0D]">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-black dark:text-[#E3FF00]" />
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-sm font-bold text-neutral-950 dark:text-white">
                Querying Google Maps & extracting public business emails…
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Fetching local Google Maps listings and scanning their official websites for verified contact emails.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Results View */}
      {result && !isSearching && (
        <div className="space-y-5">
          {/* Summary & Actions Bar */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#242424] dark:bg-[#0D0D0D]">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-neutral-950 dark:text-white">
                    Google Maps Buyers for{' '}
                    <span className="font-[family-name:var(--font-mono)] underline decoration-[#E3FF00] decoration-3 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                      {result.domain || `${result.city} ${result.service}`}
                    </span>
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-[#E3FF00]/30 dark:bg-[#E3FF00]/10 dark:text-[#E3FF00]">
                    <MapPin className="h-2.5 w-2.5" />
                    <span>Google Maps Only</span>
                  </span>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Query: <strong className="text-neutral-900 dark:text-white">{result.query}</strong> ·{' '}
                  Showing {result.buyers.length} Google Maps prospects ({result.emailsFoundCount} of{' '}
                  {result.totalMapsResults} scanned Maps businesses published emails).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {uniqueEmails.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void copyAllEmails()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E3FF00] px-3.5 text-xs font-bold text-black transition-colors hover:bg-[#d2ec00]"
                  >
                    {copiedAllEmails ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied {uniqueEmails.length} Emails</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy All Emails ({uniqueEmails.length})</span>
                      </>
                    )}
                  </button>
                )}

                {result.buyers.length > 0 && (
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-neutral-50 px-3.5 text-xs font-semibold text-neutral-900 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export CSV</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-4 dark:border-white/10">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Maps Scanned
                </div>
                <div className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-neutral-950 dark:text-white">
                  {result.totalMapsResults}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Businesses w/ Email
                </div>
                <div className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-emerald-700 dark:text-[#E3FF00]">
                  {result.emailsFoundCount}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Unique Emails
                </div>
                <div className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-neutral-950 dark:text-[#E3FF00]">
                  {uniqueEmails.length}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Avg Google Rating
                </div>
                <div className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-neutral-950 dark:text-white">
                  {averageRating ?? '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Buyer Cards or Empty Email Notice */}
          {result.buyers.length > 0 ? (
            <div className="space-y-4">
              {result.buyers.map((buyer) => (
                <GeoBuyerCard key={buyer.placeId} buyer={buyer} />
              ))}
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-600 dark:border-[#242424] dark:bg-[#0D0D0D] dark:text-neutral-400">
              <p>
                Scanned {result.totalMapsResults} Google Maps listings for{' '}
                <strong className="text-neutral-950 dark:text-white">{result.query}</strong>, none of
                which publicly listed an email address on their homepage or contact page.
              </p>
              {result.totalMapsResults > 0 && onlyWithEmails && (
                <button
                  type="button"
                  onClick={() => {
                    setOnlyWithEmails(false);
                    void executeGeoSearch({
                      domain: result.domain ?? domainInput,
                      service: result.service,
                      city: result.city,
                      onlyEmails: false,
                    });
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E3FF00] px-4 text-xs font-bold text-black transition-colors hover:bg-[#d2ec00]"
                >
                  <span>Show All {result.totalMapsResults} Google Maps Listings (Phone & Website)</span>
                </button>
              )}
            </div>
          )}

          <p className="text-center text-[11px] text-neutral-500 dark:text-neutral-500">
            Local business results come exclusively from Google Maps Platform and are subject to the{' '}
            <a
              href="https://maps.google.com/help/terms_maps/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Google Maps End User Terms of Service
            </a>{' '}
            and{' '}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-neutral-700 dark:hover:text-neutral-300"
            >
              Google Privacy Policy
            </a>
            . Public emails are extracted directly from each listed website.
          </p>
        </div>
      )}
    </div>
  );

  if (!MAPS_API_KEY) {
    return formContent;
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} libraries={['places']}>
      <PlacesFallbackBridge searchFnRef={browserPlacesSearchRef} />
      {formContent}
    </APIProvider>
  );
}
