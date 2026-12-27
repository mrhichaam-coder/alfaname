import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BarChart3, Loader2 } from 'lucide-react';
import {
  formatCompactUsd,
  formatCount,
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
import { NameBioAttribution } from './NameBioMarketBar.tsx';

export interface NameBioPanelSnapshot {
  keyword: string;
  retail: RetailStatsResponse | null;
  tldStats: TldStatsResponse | null;
  comStats: TldStatsResponse | null;
}

interface NameBioInlinePanelProps {
  keyword: string;
  keywords?: string[];
  tld: string;
  title?: string;
  compareWithCom?: boolean;
  initialRetailByKeyword?: Record<string, RetailStatsResponse>;
  initialTldStats?: TldStatsResponse | null;
  initialComStats?: TldStatsResponse | null;
  onDataUpdate?: (snapshot: NameBioPanelSnapshot) => void;
}

export function NameBioInlinePanel({
  keyword,
  keywords,
  tld,
  title = 'NameBio Historical Market Data',
  compareWithCom = true,
  initialRetailByKeyword,
  initialTldStats,
  initialComStats,
  onDataUpdate,
}: NameBioInlinePanelProps) {
  const keywordOptions = useMemo(() => {
    const rawList = keywords && keywords.length > 0 ? keywords : [keyword];
    return Array.from(
      new Set(rawList.map((k) => normalizeNameBioKeyword(k)).filter(Boolean)),
    ).slice(0, 4);
  }, [keyword, keywords]);

  const [selectedKeyword, setSelectedKeyword] = useState<string>(
    () => keywordOptions[0] ?? '',
  );

  // Reset selected keyword when the domain changes
  useEffect(() => {
    const nextPrimary = keywordOptions[0] ?? '';
    setSelectedKeyword((prev) =>
      keywordOptions.includes(prev) ? prev : nextPrimary,
    );
  }, [keywordOptions]);

  const cleanKeyword = selectedKeyword || keywordOptions[0] || '';
  const cleanExt = normalizeNameBioExtension(tld);
  const showComCompare = compareWithCom && cleanExt !== '' && cleanExt !== 'com';

  const resolveRetail = (kw: string): RetailStatsResponse | null => {
    if (!kw) return null;
    return getCachedRetailStats(kw) ?? initialRetailByKeyword?.[kw] ?? null;
  };
  const resolveTld = (): TldStatsResponse | null => {
    if (!cleanExt) return null;
    return getCachedTldStats(cleanExt) ?? initialTldStats ?? null;
  };
  const resolveCom = (): TldStatsResponse | null => {
    if (!showComCompare) return null;
    return getCachedTldStats('com') ?? initialComStats ?? null;
  };

  const [retail, setRetail] = useState<RetailStatsResponse | null>(() =>
    resolveRetail(cleanKeyword),
  );
  const [tldStats, setTldStats] = useState<TldStatsResponse | null>(() =>
    resolveTld(),
  );
  const [comStats, setComStats] = useState<TldStatsResponse | null>(() =>
    resolveCom(),
  );

  const [loadingKind, setLoadingKind] = useState<'keyword' | 'tld' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const sync = () => {
      const nextRetail = resolveRetail(cleanKeyword);
      const nextTld = resolveTld();
      const nextCom = resolveCom();
      setRetail(nextRetail);
      setTldStats(nextTld);
      setComStats(nextCom);
    };
    sync();
    return subscribeNameBioCache(sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanKeyword, cleanExt, showComCompare, initialRetailByKeyword, initialTldStats, initialComStats]);

  // Bubble live NameBio stats back up so AppraisalView recalibrates in real time
  useEffect(() => {
    onDataUpdate?.({
      keyword: cleanKeyword,
      retail,
      tldStats,
      comStats,
    });
  }, [cleanKeyword, retail, tldStats, comStats, onDataUpdate]);

  // Automatically fetch .com (always pre-warmed) and target extension stats when opened
  useEffect(() => {
    if (!cleanExt) return;
    if (
      (getCachedTldStats(cleanExt) || initialTldStats) &&
      (!showComCompare || getCachedTldStats('com') || initialComStats)
    ) {
      return;
    }
    const controller = new AbortController();
    void (async () => {
      try {
        if (showComCompare && !getCachedTldStats('com') && !initialComStats) {
          const com = await fetchTldStats('com', controller.signal);
          if (!controller.signal.aborted) setComStats(com);
        }
        if (!getCachedTldStats(cleanExt) && !initialTldStats) {
          const data = await fetchTldStats(cleanExt, controller.signal);
          if (!controller.signal.aborted) setTldStats(data);
        }
      } catch {
        // Silent fallback: manual Load TLDStats button remains available
      }
    })();
    return () => {
      controller.abort();
    };
  }, [cleanExt, showComCompare, initialTldStats, initialComStats]);

  const loadKeyword = async () => {
    if (!cleanKeyword) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setLoadingKind('keyword');
    try {
      const data = await fetchRetailStats(cleanKeyword, controller.signal);
      setRetail(data);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to load keyword stats.');
    } finally {
      setLoadingKind(null);
    }
  };

  const loadTld = async () => {
    if (!cleanExt) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setLoadingKind('tld');
    try {
      const data = await fetchTldStats(cleanExt, controller.signal);
      setTldStats(data);
      if (showComCompare && !getCachedTldStats('com')) {
        const com = await fetchTldStats('com', controller.signal);
        setComStats(com);
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to load extension stats.');
    } finally {
      setLoadingKind(null);
    }
  };

  if (!cleanKeyword && !cleanExt) return null;

  return (
    <section className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 sm:p-5 dark:border-[#262626] dark:bg-[#111111]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-black dark:text-[#E3FF00]" />
          <h3 className="text-sm font-semibold text-black dark:text-white">{title}</h3>
        </div>
        <NameBioAttribution className="text-[11px]" />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Keyword RetailStats */}
        {cleanKeyword && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-[#222222] dark:bg-[#0D0D0D]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-black dark:text-white">
                Keyword: <span className="font-mono">{cleanKeyword}</span>
              </p>
              {!retail && (
                <button
                  type="button"
                  onClick={() => void loadKeyword()}
                  disabled={loadingKind !== null}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-300 bg-neutral-50 px-2.5 text-[11px] font-semibold text-black transition-colors hover:border-black hover:bg-[#E3FF00] disabled:opacity-55 dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                >
                  {loadingKind === 'keyword' ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : (
                    <span>Load &amp; Calibrate</span>
                  )}
                </button>
              )}
            </div>

            {keywordOptions.length > 1 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {keywordOptions.map((kw) => {
                  const active = kw === cleanKeyword;
                  const hasCached = Boolean(resolveRetail(kw));
                  return (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => {
                        setError(null);
                        setSelectedKeyword(kw);
                      }}
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                        active
                          ? 'border-black bg-[#E3FF00] font-semibold text-black dark:border-[#E3FF00]'
                          : hasCached
                            ? 'border-emerald-400/60 bg-emerald-50 text-emerald-900 hover:border-black dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-300'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-black hover:text-black dark:border-[#2A2A2A] dark:bg-[#141414] dark:text-neutral-300 dark:hover:border-[#E3FF00]/60'
                      }`}
                    >
                      {kw}
                      {hasCached ? ' •' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            {retail ? (
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                {(
                  [
                    { label: 'Exact', b: retail.data.exact },
                    { label: 'Start', b: retail.data.start },
                    { label: 'End', b: retail.data.end },
                    { label: 'Middle', b: retail.data.middle },
                  ] as const
                ).map(({ label, b }) => (
                  <div
                    key={label}
                    className="rounded-lg border border-neutral-100 bg-neutral-50 px-2 py-1.5 dark:border-[#1E1E1E] dark:bg-[#141414]"
                  >
                    <p className="text-[10px] uppercase text-neutral-500 dark:text-neutral-400">
                      {label}
                    </p>
                    <p className="font-mono text-xs font-bold tabular-nums text-black dark:text-[#E3FF00]">
                      {b.sale_count > 0 ? formatCompactUsd(b.price_avg) : '—'}
                    </p>
                    <p className="font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                      {formatCount(b.sale_count)} sales
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                Load real NameBio retail averages for <span className="font-mono font-medium">{cleanKeyword}</span> to calibrate the appraisal value live.
              </p>
            )}
          </div>
        )}

        {/* Extension TLDStats */}
        {cleanExt && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-[#222222] dark:bg-[#0D0D0D]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-black dark:text-white">
                Extension: <span className="font-mono">.{cleanExt}</span>
                {showComCompare && comStats ? (
                  <span className="ml-1.5 font-normal text-neutral-500 dark:text-neutral-400">
                    vs .com
                  </span>
                ) : null}
              </p>
              {!tldStats && (
                <button
                  type="button"
                  onClick={() => void loadTld()}
                  disabled={loadingKind !== null}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-300 bg-neutral-50 px-2.5 text-[11px] font-semibold text-black transition-colors hover:border-black hover:bg-[#E3FF00] disabled:opacity-55 dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                >
                  {loadingKind === 'tld' ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : (
                    <span>Load TLDStats</span>
                  )}
                </button>
              )}
            </div>

            {tldStats ? (
              <div className="mt-2.5 space-y-2 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2 py-1.5 dark:border-[#1E1E1E] dark:bg-[#141414]">
                    <p className="text-[10px] uppercase text-neutral-500 dark:text-neutral-400">
                      Retail Avg
                    </p>
                    <p className="font-mono text-xs font-bold tabular-nums text-black dark:text-[#E3FF00]">
                      {formatCompactUsd(tldStats.data.all_retail.price_avg)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2 py-1.5 dark:border-[#1E1E1E] dark:bg-[#141414]">
                    <p className="text-[10px] uppercase text-neutral-500 dark:text-neutral-400">
                      Wholesale
                    </p>
                    <p className="font-mono text-xs font-bold tabular-nums text-black dark:text-white">
                      {tldStats.data.all_wholesale.sale_count > 0
                        ? formatCompactUsd(tldStats.data.all_wholesale.price_avg)
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-neutral-100 bg-neutral-50 px-2 py-1.5 dark:border-[#1E1E1E] dark:bg-[#141414]">
                    <p className="text-[10px] uppercase text-neutral-500 dark:text-neutral-400">
                      1y Sales
                    </p>
                    <p className="font-mono text-xs font-bold tabular-nums text-black dark:text-white">
                      {formatCount(tldStats.data['1y']?.sale_count ?? 0)}
                    </p>
                  </div>
                </div>
                {showComCompare && comStats && (
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    .com benchmark:{' '}
                    <span className="font-mono font-semibold text-black dark:text-white">
                      {formatCompactUsd(comStats.data.all_retail.price_avg)}
                    </span>{' '}
                    retail avg ·{' '}
                    <span className="font-mono">
                      {formatCount(comStats.data['1y']?.sale_count ?? 0)}
                    </span>{' '}
                    sales/yr
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                Compare .{cleanExt} retail vs wholesale averages and yearly sales volume
                {showComCompare ? ' against .com' : ''}.
              </p>
            )}
          </div>
        )}
      </div>

      {loadingKind && (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>Queued to respect NameBio&apos;s 4 req/min limit (24h cached).</span>
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-red-700 dark:text-red-400"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </section>
  );
}
