import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BadgeDollarSign,
  Check,
  Copy,
  ExternalLink,
  History,
  Layers,
  Loader2,
  Scale,
  Search,
  Trash2,
} from 'lucide-react';
import {
  buildRegistrarUrls,
  type AppraisalRecord,
  type ValuationConfidence,
} from '../../shared/domainTypes.ts';
import type {
  RetailStatsResponse,
  TldStatsResponse,
} from '../../shared/namebioTypes.ts';
import {
  computeMarketBenchmark,
  REPORTED_DOMAIN_SALES,
} from '../../shared/comparableSales.ts';
import {
  computeMarketCalibratedAppraisal,
  normalizeAppraisalDomain,
} from '../../shared/domainAppraisal.ts';
import { extractAppraisalKeywords } from '../../shared/domainKeywords.ts';
import { humanFetch } from '../utils/humanVerify.ts';
import {
  checkDnsAvailabilityClient,
  readJsonSafely,
} from '../utils/safeJson.ts';
import { getAvailabilityLabel } from './DomainTable.tsx';
import {
  NameBioInlinePanel,
  type NameBioPanelSnapshot,
} from './NameBioInlinePanel.tsx';

interface AppraisalViewProps {
  initialDomain?: string;
  onConsumeInitialDomain?: () => void;
}

const APPRAISAL_HISTORY_KEY = 'alfaname-appraisals-v2';

const SAMPLE_DOMAINS = [
  'openclub.com',
  'aquarianhealth.com',
  'austinplumber.com',
  '5308.com',
  'revalued.com',
];

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

function loadSavedHistory(): AppraisalRecord[] {
  try {
    const raw = localStorage.getItem(APPRAISAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is AppraisalRecord =>
          Boolean(
            item &&
              typeof item === 'object' &&
              item.appraisal &&
              typeof item.appraisal.domain === 'string' &&
              typeof item.appraisal.estimatedValueMid === 'number',
          ),
      )
      .slice(0, 10);
  } catch {
    return [];
  }
}

function getTierBadgeClasses(tier: string): string {
  switch (tier) {
    case 'Ultra-Premium':
    case 'Premium Asset':
      return 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]/60 dark:bg-[#E3FF00]/15 dark:text-[#E3FF00]';
    case 'Commercial Strong':
      return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300';
    case 'Brandable Mid':
      return 'border-sky-500/35 bg-sky-500/12 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/10 dark:text-sky-300';
    default:
      return 'border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300';
  }
}

function getScoreBarColor(score: number): string {
  if (score >= 82) return 'bg-black dark:bg-[#E3FF00]';
  if (score >= 65) return 'bg-emerald-600 dark:bg-emerald-400';
  if (score >= 45) return 'bg-amber-500 dark:bg-amber-400';
  return 'bg-neutral-400 dark:bg-neutral-500';
}

function getConfidenceClasses(level: ValuationConfidence): string {
  if (level === 'High') {
    return 'border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300';
  }
  if (level === 'Medium') {
    return 'border-amber-500/40 bg-amber-500/12 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300';
  }
  return 'border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300';
}

export function AppraisalView({
  initialDomain,
  onConsumeInitialDomain,
}: AppraisalViewProps) {
  const [domainInput, setDomainInput] = useState('');
  const [currentRecord, setCurrentRecord] = useState<AppraisalRecord | null>(null);
  const [history, setHistory] = useState<AppraisalRecord[]>(loadSavedHistory);
  const [isAppraising, setIsAppraising] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [liveRetailByKeyword, setLiveRetailByKeyword] = useState<
    Record<string, RetailStatsResponse>
  >({});
  const [liveTldStats, setLiveTldStats] = useState<TldStatsResponse | null>(null);
  const [liveComStats, setLiveComStats] = useState<TldStatsResponse | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(APPRAISAL_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage failures
    }
  }, [history]);

  const flashCopied = (key: string) => {
    setCopiedKey(key);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopiedKey(null), 1600);
  };

  const runAppraisal = useCallback(async (targetDomain: string) => {
    const cleaned = targetDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/.*$/, '')
      .replace(/\s+/g, '');

    if (!cleaned || !cleaned.includes('.')) {
      setError('Enter a full domain name with an extension (for example, mintflow.com).');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setIsAppraising(true);

    try {
      const normalized = normalizeAppraisalDomain(cleaned);
      let record: AppraisalRecord | null = null;

      try {
        const res = await humanFetch('/api/domains/appraise', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ domain: normalized }),
        });

        const parsed = await readJsonSafely<AppraisalRecord & { error?: string }>(res);
        if (parsed.ok && parsed.data) {
          if (!res.ok) {
            throw new Error(
              parsed.data.error || 'Could not appraise this domain right now.',
            );
          }
          record = parsed.data;
        }
      } catch (apiErr) {
        if ((apiErr as { name?: string })?.name === 'AbortError') throw apiErr;
        // If server returned a validation/domain error message (JSON 4xx), surface it.
        if (
          apiErr instanceof Error &&
          /valid domain|extension/i.test(apiErr.message)
        ) {
          throw apiErr;
        }
      }

      // Seamless fallback if `/api/domains/appraise` is unavailable or returns non-JSON (e.g., static hosting 404)
      if (!record) {
        const hostnameRegex =
          /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:[a-z]{2,24}|xn--[a-z0-9-]{2,59})$/;
        if (!hostnameRegex.test(normalized)) {
          throw new Error(
            'Please enter a valid domain name with an extension (e.g., mintflow.com, brand.co.uk, robotics.tax).',
          );
        }
        const [{ appraisal, metrics, valuationBreakdown }, availability] = await Promise.all([
          Promise.resolve(computeMarketCalibratedAppraisal(normalized)),
          checkDnsAvailabilityClient(normalized, controller.signal),
        ]);
        record = {
          appraisal,
          availabilityStatus: availability.status,
          availabilitySource: availability.source,
          metrics,
          valuationBreakdown,
          appraisedAt: new Date().toISOString(),
        };
      }

      setLiveRetailByKeyword(record.namebioSnapshot?.retailByKeyword ?? {});
      setLiveTldStats(record.namebioSnapshot?.tldStats ?? null);
      setLiveComStats(record.namebioSnapshot?.comStats ?? null);
      setCurrentRecord(record);
      setHistory((prev) => {
        const filtered = prev.filter(
          (item) => item.appraisal.domain !== record.appraisal.domain,
        );
        return [record, ...filtered].slice(0, 10);
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to complete domain appraisal.');
    } finally {
      if (abortRef.current === controller) {
        setIsAppraising(false);
      }
    }
  }, []);

  const handleNameBioDataUpdate = useCallback((snapshot: NameBioPanelSnapshot) => {
    if (snapshot.keyword && snapshot.retail) {
      setLiveRetailByKeyword((prev) => {
        if (prev[snapshot.keyword] === snapshot.retail) return prev;
        return { ...prev, [snapshot.keyword]: snapshot.retail! };
      });
    }
    if (snapshot.tldStats) {
      setLiveTldStats((prev) => (prev === snapshot.tldStats ? prev : snapshot.tldStats));
    }
    if (snapshot.comStats) {
      setLiveComStats((prev) => (prev === snapshot.comStats ? prev : snapshot.comStats));
    }
  }, []);

  useEffect(() => {
    if (!initialDomain) return;
    setDomainInput(initialDomain);
    void runAppraisal(initialDomain);
    onConsumeInitialDomain?.();
  }, [initialDomain, onConsumeInitialDomain, runAppraisal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAppraisal(domainInput);
  };

  const handleCopyResult = async () => {
    if (!currentRecord || !effectiveValuation) return;
    const { appraisal } = effectiveValuation;
    const breakdown = effectiveValuation.valuationBreakdown;
    const text = `${appraisal.domain} — Estimated Retail: ${formatUsd(appraisal.estimatedValueMid)} (Range: ${formatUsd(appraisal.estimatedValueLow)}–${formatUsd(appraisal.estimatedValueHigh)}, Wholesale Floor: ${formatUsd(breakdown.wholesaleFloor)}) | ${breakdown.detectedNiche} | Confidence: ${breakdown.confidenceLevel}`;
    try {
      await navigator.clipboard.writeText(text);
      flashCopied('report');
    } catch {
      // Ignore clipboard failure
    }
  };

  const activeUrls = currentRecord
    ? buildRegistrarUrls(currentRecord.appraisal.domain)
    : null;
  const activeAvailability = currentRecord
    ? getAvailabilityLabel({
        availabilityStatus: currentRecord.availabilityStatus,
        availabilitySource: currentRecord.availabilitySource,
      })
    : null;

  const extractedKeywordInfo = useMemo(() => {
    if (!currentRecord) return { primary: '', keywords: [] as string[], tokens: [] as string[] };
    return extractAppraisalKeywords(currentRecord.appraisal.domain);
  }, [currentRecord]);

  // Live market-calibrated valuation recomputes immediately whenever live
  // NameBio keyword/TLD stats finish loading.
  const effectiveValuation = useMemo(() => {
    if (!currentRecord) return null;
    const mergedRetail = {
      ...(currentRecord.namebioSnapshot?.retailByKeyword ?? {}),
      ...liveRetailByKeyword,
    };
    const tldStats = liveTldStats ?? currentRecord.namebioSnapshot?.tldStats ?? null;
    const comStats = liveComStats ?? currentRecord.namebioSnapshot?.comStats ?? null;
    return computeMarketCalibratedAppraisal(currentRecord.appraisal.domain, {
      retailStatsByKeyword: mergedRetail,
      tldStats,
      comStats,
    });
  }, [currentRecord, liveRetailByKeyword, liveTldStats, liveComStats]);

  const comparableMatches = effectiveValuation?.comparableMatches ?? [];

  const marketBenchmark = useMemo(
    () => computeMarketBenchmark(comparableMatches),
    [comparableMatches],
  );

  const activeAppraisal = effectiveValuation?.appraisal ?? currentRecord?.appraisal ?? null;
  const activeBreakdown =
    effectiveValuation?.valuationBreakdown ?? currentRecord?.valuationBreakdown ?? null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Centered Header */}
      <div className="flex flex-col items-center gap-2.5 border-b border-neutral-200 pb-6 text-center dark:border-white/10">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
          Market-Data Valuation (Non-AI)
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl dark:text-white">
          Domain Name Appraisal
        </h1>
        <p className="max-w-xl text-sm text-neutral-600 dark:text-neutral-400">
          Transparent formula grounded in recent comparable niche sales, live NameBio keyword retail stats, and extension ratios — zero AI guesswork.
        </p>
      </div>

      {/* Input Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5 dark:border-[#262626] dark:bg-[#0D0D0D]"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Enter domain name (e.g., mintflow.com, brand.co.uk, robotics.tax)"
              aria-label="Domain name to appraise"
              maxLength={253}
              className="h-12 w-full rounded-xl border border-neutral-300 bg-white pr-4 pl-10 font-mono text-base text-black placeholder:font-sans placeholder:text-neutral-400 focus:border-black focus:outline-none sm:text-sm dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
            />
          </div>

          <button
            type="submit"
            disabled={isAppraising}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#E3FF00] px-6 text-sm font-bold text-black transition-colors hover:bg-[#d2ec00] disabled:opacity-60 sm:text-xs"
          >
            {isAppraising ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Appraising...</span>
              </>
            ) : (
              <>
                <BadgeDollarSign className="h-4 w-4" />
                <span>Appraise</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:gap-1.5">
          <span className="mr-0.5 text-[11px] font-medium text-neutral-500">
            Try:
          </span>
          {SAMPLE_DOMAINS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setDomainInput(sample);
                void runAppraisal(sample);
              }}
              className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 font-mono text-[11px] text-neutral-700 transition-colors hover:border-black hover:text-black sm:py-1 dark:border-[#2A2A2A] dark:bg-[#141414] dark:text-neutral-300 dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isAppraising && !currentRecord && (
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-[#262626] dark:bg-[#0D0D0D]">
          <div className="nf-skeleton h-8 w-52 rounded-lg" />
          <div className="nf-skeleton h-14 w-44 rounded-xl" />
          <div className="grid grid-cols-3 gap-3">
            <div className="nf-skeleton h-16 rounded-xl" />
            <div className="nf-skeleton h-16 rounded-xl" />
            <div className="nf-skeleton h-16 rounded-xl" />
          </div>
        </div>
      )}

      {/* Market-Data Appraisal Result */}
      {currentRecord && activeAppraisal && activeBreakdown && (
        <section
          aria-label={`Appraisal for ${activeAppraisal.domain}`}
          className={`space-y-4 transition-opacity ${isAppraising ? 'opacity-60' : 'opacity-100'}`}
        >
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D] dark:shadow-lg">
            <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:gap-5 sm:text-left">
              <div className="w-full min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${getTierBadgeClasses(activeAppraisal.tier)}`}
                  >
                    <Award className="h-3 w-3" />
                    <span>{activeAppraisal.tier}</span>
                  </span>

                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-semibold ${getConfidenceClasses(activeBreakdown.confidenceLevel)}`}
                  >
                    {activeBreakdown.confidenceLevel} Confidence
                  </span>

                  <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:border-[#2A2A2A] dark:bg-[#141414] dark:text-neutral-300">
                    {activeBreakdown.detectedNiche}
                  </span>

                  {activeAvailability && (
                    <span
                      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-medium ${activeAvailability.className}`}
                    >
                      {activeAvailability.label}
                    </span>
                  )}

                  <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2.5 py-1 font-mono text-[11px] text-neutral-700 dark:border-[#2A2A2A] dark:bg-[#141414] dark:text-neutral-300">
                    {currentRecord.metrics.length} chars
                  </span>
                </div>

                <h2 className="mt-3 break-words font-mono text-2xl font-bold tracking-tight text-black sm:text-3xl dark:text-white">
                  {activeAppraisal.domain}
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {activeAppraisal.valuationSummary}
                </p>
              </div>

              {/* Market-Calibrated Value Box */}
              <div className="w-full shrink-0 rounded-2xl border border-black/20 bg-[#F6FAD2] px-6 py-4 text-center sm:w-auto sm:min-w-[230px] sm:px-7 sm:py-5 dark:border-[#E3FF00]/40 dark:bg-[#121406]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-600 dark:text-neutral-400">
                  {marketBenchmark?.exactSale ? 'Verified Sale Benchmark' : 'End-User Retail Value'}
                </p>
                <p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-black sm:text-4xl dark:text-[#E3FF00]">
                  {formatUsd(activeAppraisal.estimatedValueMid)}
                </p>
                <p className="mt-1 font-mono text-[11px] text-neutral-700 dark:text-neutral-300">
                  Range: {formatUsd(activeAppraisal.estimatedValueLow)} – {formatUsd(activeAppraisal.estimatedValueHigh)}
                </p>
                <div className="mt-2.5 border-t border-black/15 pt-2 text-[11px] text-black dark:border-[#E3FF00]/25 dark:text-neutral-200">
                  {marketBenchmark?.exactSale ? (
                    <p className="font-semibold">
                      Reported Sale:{' '}
                      <span className="font-mono">{formatUsd(marketBenchmark.exactSale.price)}</span>
                    </p>
                  ) : (
                    <p>
                      Wholesale floor:{' '}
                      <span className="font-mono font-semibold">
                        {formatUsd(activeBreakdown.wholesaleFloor)}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Compact 3-Metric Strip */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-neutral-200 pt-4 sm:mt-6 sm:grid-cols-3 sm:gap-3 sm:pt-5 dark:border-white/10">
              {[
                { label: 'Brandability', score: activeAppraisal.brandScore },
                { label: 'Commercial SEO', score: activeAppraisal.seoCommercialScore },
                { label: 'Liquidity', score: activeAppraisal.liquidityScore },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 dark:border-[#222222] dark:bg-[#141414]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-600 sm:text-[11px] dark:text-neutral-400">
                      {metric.label}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-black dark:text-white">
                      {metric.score}/100
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                    <div
                      className={`h-full rounded-full ${getScoreBarColor(metric.score)}`}
                      style={{ width: `${Math.min(100, Math.max(4, metric.score))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Minimal Quick Links */}
            <div className="mt-5 flex flex-col gap-3 border-t border-neutral-200 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyResult()}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-black sm:h-8 dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-neutral-200 dark:hover:border-[#E3FF00]/60"
                >
                  {copiedKey === 'report' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {activeUrls && (
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:justify-start sm:gap-3">
                  <a
                    href={`https://namebio.com/?s=${encodeURIComponent(extractedKeywordInfo.primary || currentRecord.metrics.root)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 hover:bg-[#E3FF00] sm:min-h-0 dark:text-[#E3FF00] dark:no-underline dark:hover:bg-transparent dark:hover:underline"
                  >
                    <span>NameBio ({extractedKeywordInfo.primary || currentRecord.metrics.root})</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={activeUrls.whois}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 text-neutral-600 hover:text-black hover:underline sm:min-h-0 dark:text-neutral-300 dark:hover:text-white"
                  >
                    <span>Whois.com</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={activeUrls.namecheap}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 text-neutral-600 hover:text-black hover:underline sm:min-h-0 dark:text-neutral-300 dark:hover:text-white"
                  >
                    <span>Namecheap</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={activeUrls.godaddy}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 text-neutral-600 hover:text-black hover:underline sm:min-h-0 dark:text-neutral-300 dark:hover:text-white"
                  >
                    <span>GoDaddy</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Transparent Market Breakdown (Zero AI) */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 dark:border-[#262626] dark:bg-[#0D0D0D]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-black dark:text-[#E3FF00]" />
                <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-black sm:text-base dark:text-white">
                  How This Valuation Was Calculated
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 font-mono text-[11px] text-neutral-600 dark:border-[#2A2A2A] dark:bg-[#141414] dark:text-neutral-400">
                <Layers className="h-3 w-3" />
                <span>Formula · No AI</span>
              </span>
            </div>

            <div className="mt-3.5 space-y-2.5">
              {activeBreakdown.factors.map((factor) => (
                <div
                  key={factor.id}
                  className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-[#222222] dark:bg-[#141414]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-black dark:text-white">
                      {factor.label}
                    </p>
                    <div className="flex items-baseline gap-2.5 font-mono text-xs">
                      <span className="font-bold tabular-nums text-black dark:text-[#E3FF00]">
                        {factor.valueLabel}
                      </span>
                      {factor.weightPct > 0 && (
                        <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700 dark:bg-[#222222] dark:text-neutral-300">
                          {factor.weightPct}% weight
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
                    {factor.detail}
                  </p>
                  {factor.weightPct > 0 && (
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                      <div
                        className="h-full rounded-full bg-black dark:bg-[#E3FF00]"
                        style={{ width: `${Math.min(100, Math.max(4, factor.weightPct))}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
              <span>
                Keywords analyzed:{' '}
                <span className="font-mono font-medium text-black dark:text-neutral-200">
                  {activeBreakdown.searchedKeywords.join(', ') || currentRecord.metrics.root}
                </span>
              </span>
              <span>
                Extension ratio:{' '}
                <span className="font-mono font-medium text-black dark:text-neutral-200">
                  {Math.round(activeBreakdown.tldMultiplierApplied * 100)}% of .com
                </span>
              </span>
            </div>
          </div>

          {/* Live NameBio Market Stats (updates appraisal live when loaded) */}
          <NameBioInlinePanel
            keyword={extractedKeywordInfo.primary || currentRecord.metrics.root}
            keywords={extractedKeywordInfo.keywords}
            tld={currentRecord.metrics.tld}
            title={`Live NameBio Stats · ${extractedKeywordInfo.primary || currentRecord.metrics.root} & ${currentRecord.metrics.tld}`}
            initialRetailByKeyword={currentRecord.namebioSnapshot?.retailByKeyword}
            initialTldStats={currentRecord.namebioSnapshot?.tldStats}
            initialComStats={currentRecord.namebioSnapshot?.comStats}
            onDataUpdate={handleNameBioDataUpdate}
          />

          {/* Comparable Sales Table */}
          {comparableMatches.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#0D0D0D]">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-200 px-5 py-3.5 dark:border-[#1F1F1F]">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-black sm:text-base dark:text-white">
                    Comparable Niche Sales
                  </h3>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    Matched from {REPORTED_DOMAIN_SALES.length} verified 2026 reported sales
                  </p>
                </div>
                {marketBenchmark && (
                  <p className="font-mono text-xs text-neutral-600 dark:text-neutral-300">
                    Median:{' '}
                    <span className="font-bold text-black dark:text-[#E3FF00]">
                      {formatUsd(marketBenchmark.medianPrice)}
                    </span>
                  </p>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:bg-[#141414] dark:text-neutral-400">
                    <tr>
                      <th className="px-5 py-2.5">Domain</th>
                      <th className="px-4 py-2.5 text-right">Sale Price</th>
                      <th className="px-4 py-2.5">Venue</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-5 py-2.5">Match</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-[#1F1F1F]">
                    {comparableMatches.map((comp) => (
                      <tr
                        key={`${comp.domain}-${comp.price}-${comp.date}`}
                        className="transition-colors hover:bg-neutral-50/70 dark:hover:bg-[#141414]/70"
                      >
                        <td className="px-5 py-2.5 font-mono font-semibold text-black dark:text-white">
                          {comp.domain}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-black dark:text-[#E3FF00]">
                          {formatUsd(comp.price)}
                        </td>
                        <td className="px-4 py-2.5 text-neutral-700 dark:text-neutral-300">
                          {comp.venue}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-neutral-500 dark:text-neutral-400">
                          {comp.date}
                        </td>
                        <td className="px-5 py-2.5 text-neutral-600 dark:text-neutral-400">
                          {comp.matchReason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Recent Appraisals */}
      {history.length > 0 && (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#0D0D0D]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              <History className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
              <span>Recent ({history.length})</span>
            </div>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 text-xs text-neutral-500 transition-colors hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => {
              const active =
                currentRecord?.appraisal.domain === item.appraisal.domain;
              return (
                <button
                  key={item.appraisal.domain}
                  type="button"
                  onClick={() => {
                    setDomainInput(item.appraisal.domain);
                    setLiveRetailByKeyword(item.namebioSnapshot?.retailByKeyword ?? {});
                    setLiveTldStats(item.namebioSnapshot?.tldStats ?? null);
                    setLiveComStats(item.namebioSnapshot?.comStats ?? null);
                    setCurrentRecord(item);
                  }}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-black bg-[#F6FAD2] dark:border-[#E3FF00] dark:bg-[#161807]'
                      : 'border-neutral-200 bg-neutral-50 hover:border-black dark:border-[#262626] dark:bg-[#141414] dark:hover:border-[#E3FF00]/50'
                  }`}
                >
                  <span className="truncate font-mono text-xs font-semibold text-black dark:text-white">
                    {item.appraisal.domain}
                  </span>
                  <span className="shrink-0 font-mono text-xs font-bold text-black dark:text-[#E3FF00]">
                    {formatUsd(item.appraisal.estimatedValueMid)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
