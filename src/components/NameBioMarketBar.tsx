import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  ExternalLink,
  Loader2,
  Search,
} from 'lucide-react';
import {
  extractPrimaryKeyword,
  formatCompactUsd,
  formatCount,
  NAMEBIO_ATTRIBUTION_URL,
  normalizeNameBioExtension,
  normalizeNameBioKeyword,
  type RetailStatsResponse,
  type TldStatsResponse,
} from '../../shared/namebioTypes.ts';
import {
  fetchRetailStats,
  fetchTldStats,
  getCachedRetailStats,
  getCachedTldStats,
  subscribeNameBioCache,
} from '../utils/namebioClient.ts';

export function NameBioAttribution({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400 ${className}`}>
      <span>Sales data powered by</span>
      <a
        href={NAMEBIO_ATTRIBUTION_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-0.5 font-medium underline decoration-neutral-400/70 underline-offset-2 transition-colors hover:text-black hover:decoration-[#E3FF00] dark:hover:text-[#E3FF00]"
      >
        <span>NameBio</span>
        <ExternalLink className="h-3 w-3 opacity-70" />
      </a>
    </span>
  );
}

interface NameBioMarketBarProps {
  availableTlds: string[];
  defaultKeywordSource: string;
}

const DEFAULT_COMPARE_TLDS = ['.com', '.ai', '.io', '.co', '.net', '.org', '.app', '.dev'];

export function NameBioMarketBar({
  availableTlds,
  defaultKeywordSource,
}: NameBioMarketBarProps) {
  const tldOptions = Array.from(
    new Set([...availableTlds, ...DEFAULT_COMPARE_TLDS].map((t) => (t.startsWith('.') ? t : `.${t}`))),
  );

  const defaultRight =
    availableTlds.find((t) => t !== '.com') ??
    tldOptions.find((t) => t !== '.com') ??
    '.ai';

  const [leftTld, setLeftTld] = useState('.com');
  const [rightTld, setRightTld] = useState(defaultRight);
  const [keywordInput, setKeywordInput] = useState(() =>
    extractPrimaryKeyword(defaultKeywordSource),
  );

  const [leftStats, setLeftStats] = useState<TldStatsResponse | null>(() =>
    getCachedTldStats('.com'),
  );
  const [rightStats, setRightStats] = useState<TldStatsResponse | null>(() =>
    getCachedTldStats(defaultRight),
  );
  const [retailStats, setRetailStats] = useState<RetailStatsResponse | null>(() => {
    const kw = extractPrimaryKeyword(defaultKeywordSource);
    return kw ? getCachedRetailStats(kw) : null;
  });

  const [loadingTlds, setLoadingTlds] = useState(false);
  const [loadingKeyword, setLoadingKeyword] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const nextKw = extractPrimaryKeyword(defaultKeywordSource);
    if (nextKw && !keywordInput) {
      setKeywordInput(nextKw);
      const cached = getCachedRetailStats(nextKw);
      if (cached) setRetailStats(cached);
    }
  }, [defaultKeywordSource, keywordInput]);

  useEffect(() => {
    const sync = () => {
      setLeftStats(getCachedTldStats(leftTld));
      setRightStats(getCachedTldStats(rightTld));
      const kw = normalizeNameBioKeyword(keywordInput);
      if (kw) {
        const cached = getCachedRetailStats(kw);
        if (cached) setRetailStats(cached);
      }
    };
    sync();
    return subscribeNameBioCache(sync);
  }, [leftTld, rightTld, keywordInput]);

  // Auto-load initial TLD comparison so visitors immediately see live NameBio data
  const autoLoadedRef = useRef(false);
  useEffect(() => {
    if (autoLoadedRef.current) return;
    autoLoadedRef.current = true;
    const extA = normalizeNameBioExtension(leftTld);
    const extB = normalizeNameBioExtension(rightTld);
    if (!extA || (getCachedTldStats(extA) && (!extB || getCachedTldStats(extB)))) {
      return;
    }

    const controller = new AbortController();
    void (async () => {
      try {
        setLoadingTlds(true);
        const dataA = await fetchTldStats(extA, controller.signal);
        if (controller.signal.aborted) return;
        setLeftStats(dataA);
        if (extB && extB !== extA) {
          const dataB = await fetchTldStats(extB, controller.signal);
          if (controller.signal.aborted) return;
          setRightStats(dataB);
        }
      } catch {
        // Keep manual button available if offline or rate-limited
      } finally {
        if (!controller.signal.aborted) {
          setLoadingTlds(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [leftTld, rightTld]);

  const handleCompareTlds = async () => {
    const extA = normalizeNameBioExtension(leftTld);
    const extB = normalizeNameBioExtension(rightTld);
    if (!extA || !extB) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg(null);
    setLoadingTlds(true);
    try {
      const needA = !getCachedTldStats(extA);
      const needB = extB !== extA && !getCachedTldStats(extB);

      if (needA && needB) {
        setStatusNote(`Loading ${leftTld} then ${rightTld} (queued to respect 4 req/min limit)...`);
      } else if (needA || needB) {
        setStatusNote(`Loading ${needA ? leftTld : rightTld} market stats...`);
      }

      const dataA = await fetchTldStats(extA, controller.signal);
      setLeftStats(dataA);

      if (extB !== extA) {
        if (needA && needB) {
          setStatusNote(`Loading ${rightTld} next (~16s gap for NameBio free tier)...`);
        }
        const dataB = await fetchTldStats(extB, controller.signal);
        setRightStats(dataB);
      } else {
        setRightStats(dataA);
      }
      setStatusNote(null);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setStatusNote(null);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load TLD stats.');
    } finally {
      setLoadingTlds(false);
    }
  };

  const handleLookupKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    const kw = normalizeNameBioKeyword(keywordInput);
    if (!kw) {
      setErrorMsg('Enter a single keyword (letters, numbers, or hyphens).');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg(null);
    setLoadingKeyword(true);
    setStatusNote(`Fetching retail sales stats for "${kw}"...`);
    try {
      const data = await fetchRetailStats(kw, controller.signal);
      setRetailStats(data);
      setStatusNote(null);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setStatusNote(null);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load keyword stats.');
    } finally {
      setLoadingKeyword(false);
    }
  };

  const leftAvg = leftStats?.data.all_retail.price_avg ?? 0;
  const rightAvg = rightStats?.data.all_retail.price_avg ?? 0;
  const maxAvg = Math.max(leftAvg, rightAvg, 1);

  return (
    <section
      aria-label="NameBio market strength comparison"
      className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#0D0D0D]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-black dark:text-[#E3FF00]" />
          <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold text-black dark:text-white">
            Market Strength & Keyword Value
          </h2>
          <span className="hidden text-[11px] text-neutral-500 sm:inline dark:text-neutral-400">
            · 24h server cache
          </span>
        </div>
        <NameBioAttribution className="text-[11px]" />
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* TLD Comparison */}
        <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3 dark:border-[#222222] dark:bg-[#121212]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs">
              <select
                value={leftTld}
                onChange={(e) => setLeftTld(e.target.value)}
                aria-label="First extension to compare"
                className="h-8 rounded-md border border-neutral-300 bg-white px-2 font-mono text-xs font-semibold text-black focus:border-black focus:outline-none dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:focus:border-[#E3FF00]"
              >
                {tldOptions.map((tld) => (
                  <option key={`l-${tld}`} value={tld}>
                    {tld}
                  </option>
                ))}
              </select>
              <span className="text-[11px] font-medium text-neutral-500">vs</span>
              <select
                value={rightTld}
                onChange={(e) => setRightTld(e.target.value)}
                aria-label="Second extension to compare"
                className="h-8 rounded-md border border-neutral-300 bg-white px-2 font-mono text-xs font-semibold text-black focus:border-black focus:outline-none dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:focus:border-[#E3FF00]"
              >
                {tldOptions.map((tld) => (
                  <option key={`r-${tld}`} value={tld}>
                    {tld}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => void handleCompareTlds()}
              disabled={loadingTlds || loadingKeyword}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-black px-3 text-xs font-semibold text-[#E3FF00] transition-colors hover:bg-neutral-800 disabled:opacity-55 dark:bg-[#E3FF00] dark:text-black dark:hover:bg-[#d2ec00]"
            >
              {loadingTlds ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Loading...</span>
                </>
              ) : (
                <span>{leftStats && rightStats ? 'Refresh' : 'Compare TLDs'}</span>
              )}
            </button>
          </div>

          {leftStats || rightStats ? (
            <div className="mt-3 space-y-2.5">
              {[
                { label: leftTld, data: leftStats, avg: leftAvg },
                { label: rightTld, data: rightStats, avg: rightAvg },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-black dark:text-white">
                      {row.label}
                    </span>
                    {row.data ? (
                      <span className="font-mono text-[11px] tabular-nums text-neutral-600 dark:text-neutral-300">
                        Retail avg{' '}
                        <strong className="text-black dark:text-[#E3FF00]">
                          {formatCompactUsd(row.data.data.all_retail.price_avg)}
                        </strong>
                        {' · '}
                        1y sales {formatCount(row.data.data['1y']?.sale_count ?? row.data.data.all.sale_count)}
                        {' · '}
                        Max {formatCompactUsd(row.data.data.all.price_max)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-neutral-500">Not loaded yet</span>
                    )}
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-[#222222]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        row.avg >= maxAvg
                          ? 'bg-black dark:bg-[#E3FF00]'
                          : 'bg-neutral-500 dark:bg-neutral-400'
                      }`}
                      style={{
                        width: row.data ? `${Math.max(4, Math.round((row.avg / maxAvg) * 100))}%` : '0%',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2.5 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              Load live NameBio retail averages, 1-year sales volume, and top sale prices to compare extensions side by side.
            </p>
          )}
        </div>

        {/* Keyword RetailStats Lookup */}
        <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3 dark:border-[#222222] dark:bg-[#121212]">
          <form onSubmit={(e) => void handleLookupKeyword(e)} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Single keyword (e.g. cloud, ai)"
                aria-label="Lookup NameBio keyword retail stats"
                className="h-8 w-full rounded-md border border-neutral-300 bg-white pl-8 pr-2.5 font-mono text-xs text-black placeholder:font-sans placeholder:text-neutral-400 focus:border-black focus:outline-none dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
              />
            </div>
            <button
              type="submit"
              disabled={loadingKeyword || loadingTlds}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black hover:bg-[#E3FF00] disabled:opacity-55 dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
            >
              {loadingKeyword ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Loading...</span>
                </>
              ) : (
                <span>Keyword Value</span>
              )}
            </button>
          </form>

          {retailStats ? (
            <div className="mt-3 grid grid-cols-4 gap-2 text-center">
              {(
                [
                  { label: 'Exact', bucket: retailStats.data.exact },
                  { label: 'Start', bucket: retailStats.data.start },
                  { label: 'End', bucket: retailStats.data.end },
                  { label: 'Middle', bucket: retailStats.data.middle },
                ] as const
              ).map(({ label, bucket }) => (
                <div
                  key={label}
                  className="rounded-md border border-neutral-200 bg-white px-2 py-1.5 dark:border-[#2A2A2A] dark:bg-[#0D0D0D]"
                >
                  <p className="text-[10px] font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                    {label}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold tabular-nums text-black dark:text-[#E3FF00]">
                    {bucket.sale_count > 0 ? formatCompactUsd(bucket.price_avg) : '—'}
                  </p>
                  <p className="font-mono text-[10px] tabular-nums text-neutral-500 dark:text-neutral-400">
                    {formatCount(bucket.sale_count)} sales
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2.5 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              Look up historical retail average prices for a keyword as an exact match, prefix, suffix, or middle placement.
            </p>
          )}
        </div>
      </div>

      {statusNote && (
        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-400">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>{statusNote}</span>
        </p>
      )}

      {errorMsg && (
        <p
          role="alert"
          className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-red-700 dark:text-red-400"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </p>
      )}
    </section>
  );
}
