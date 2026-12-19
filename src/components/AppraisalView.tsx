import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BadgeDollarSign,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  History,
  Loader2,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  buildRegistrarUrls,
  escapeCsvCell,
  INDUSTRIES,
  type AppraisalRecord,
  type DomainIdea,
} from '../../shared/domainTypes.ts';
import { getAvailabilityLabel } from './DomainTable.tsx';

interface AppraisalViewProps {
  initialDomain?: string;
  onConsumeInitialDomain?: () => void;
  shortlistedDomains: Set<string>;
  onToggleShortlist: (idea: DomainIdea) => void;
  onAnalyze: (idea: DomainIdea) => void;
}

const APPRAISAL_HISTORY_KEY = 'alfaname-appraisals-v1';

const SAMPLE_DOMAINS = [
  'mintflow.com',
  'austinplumber.com',
  'alfaname.com',
  'rvsz.com',
  'supato.com',
  'coldrealty.com',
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

function toDomainIdeaFromAppraisal(record: AppraisalRecord): DomainIdea {
  const { appraisal, availabilityStatus, availabilitySource, metrics } = record;
  const displayName = metrics.root.charAt(0).toUpperCase() + metrics.root.slice(1);
  return {
    domain: appraisal.domain,
    name: displayName,
    tld: metrics.tld,
    style: appraisal.tier,
    tagline: `Appraised at ${formatUsd(appraisal.estimatedValueLow)} – ${formatUsd(appraisal.estimatedValueHigh)}`,
    rationale: appraisal.valuationSummary,
    brandabilityScore: appraisal.brandScore,
    seoScore: appraisal.seoCommercialScore,
    availabilityStatus,
    availabilitySource,
  };
}

function getTierBadgeClasses(tier: string): string {
  switch (tier) {
    case 'Ultra-Premium':
    case 'Premium Asset':
      return 'border-[#E3FF00]/60 bg-[#E3FF00]/15 text-[#E3FF00]';
    case 'Commercial Strong':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
    case 'Brandable Mid':
      return 'border-sky-500/40 bg-sky-500/10 text-sky-300';
    default:
      return 'border-neutral-700 bg-neutral-900 text-neutral-300';
  }
}

function getScoreBarColor(score: number): string {
  if (score >= 82) return 'bg-[#E3FF00]';
  if (score >= 65) return 'bg-emerald-400';
  if (score >= 45) return 'bg-amber-400';
  return 'bg-neutral-500';
}

export function AppraisalView({
  initialDomain,
  onConsumeInitialDomain,
  shortlistedDomains,
  onToggleShortlist,
  onAnalyze,
}: AppraisalViewProps) {
  const [domainInput, setDomainInput] = useState('');
  const [industry, setIndustry] = useState('');
  const [contextNotes, setContextNotes] = useState('');
  const [showContext, setShowContext] = useState(false);

  const [currentRecord, setCurrentRecord] = useState<AppraisalRecord | null>(null);
  const [history, setHistory] = useState<AppraisalRecord[]>(loadSavedHistory);
  const [isAppraising, setIsAppraising] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  const runAppraisal = useCallback(
    async (targetDomain: string, opts?: { industry?: string; context?: string }) => {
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
        const res = await fetch('/api/domains/appraise', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            domain: cleaned,
            industry: opts?.industry?.trim() || undefined,
            context: opts?.context?.trim() || undefined,
          }),
        });

        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || 'Could not appraise this domain right now.');
        }

        const record = payload as AppraisalRecord;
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
    },
    [],
  );

  useEffect(() => {
    if (!initialDomain) return;
    setDomainInput(initialDomain);
    void runAppraisal(initialDomain);
    onConsumeInitialDomain?.();
  }, [initialDomain, onConsumeInitialDomain, runAppraisal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAppraisal(domainInput, { industry, context: contextNotes });
  };

  const handleCopySummary = async () => {
    if (!currentRecord) return;
    const { appraisal, availabilityStatus } = currentRecord;
    const text = [
      `Domain Appraisal: ${appraisal.domain}`,
      `Estimated Value: ${formatUsd(appraisal.estimatedValueLow)} – ${formatUsd(appraisal.estimatedValueHigh)} (Midpoint: ${formatUsd(appraisal.estimatedValueMid)})`,
      `Tier: ${appraisal.tier} | Live Status: ${availabilityStatus}`,
      `Scores — Overall: ${appraisal.overallScore}/100 | Brand: ${appraisal.brandScore} | SEO/Commercial: ${appraisal.seoCommercialScore} | Liquidity: ${appraisal.liquidityScore} | TLD: ${appraisal.tldPowerScore} | Radio Test: ${appraisal.radioTestScore}`,
      `Summary: ${appraisal.valuationSummary}`,
      `Value Drivers: ${appraisal.valueDrivers.join(' • ')}`,
      `Considerations: ${appraisal.valueRisks.join(' • ')}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      flashCopied('report');
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportCsv = () => {
    if (!currentRecord) return;
    const { appraisal, availabilityStatus, metrics } = currentRecord;
    const headers = [
      'Domain',
      'Root',
      'TLD',
      'Length',
      'Pattern',
      'Status',
      'Tier',
      'Est Low (USD)',
      'Est Mid (USD)',
      'Est High (USD)',
      'Overall Score',
      'Brand Score',
      'SEO Commercial Score',
      'Liquidity Score',
      'TLD Power Score',
      'Radio Test Score',
      'Summary',
    ];
    const row = [
      appraisal.domain,
      metrics.root,
      metrics.tld,
      metrics.length,
      metrics.pattern,
      availabilityStatus,
      appraisal.tier,
      appraisal.estimatedValueLow,
      appraisal.estimatedValueMid,
      appraisal.estimatedValueHigh,
      appraisal.overallScore,
      appraisal.brandScore,
      appraisal.seoCommercialScore,
      appraisal.liquidityScore,
      appraisal.tldPowerScore,
      appraisal.radioTestScore,
      appraisal.valuationSummary,
    ]
      .map(escapeCsvCell)
      .join(',');

    const csv = [headers.map(escapeCsvCell).join(','), row].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `alfaname-appraisal-${appraisal.domain}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
  const isShortlisted = currentRecord
    ? shortlistedDomains.has(currentRecord.appraisal.domain.toLowerCase())
    : false;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col items-center gap-3 border-b border-white/10 pb-6 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#E3FF00]">
          Valuation &amp; Market Fit
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Domain Name Appraisal
        </h1>
        <p className="max-w-2xl text-sm text-neutral-400">
          Estimate fair market pricing, commercial liquidity, buyer demand, and live RDAP/DNS status for any domain name.
        </p>
      </div>

      {/* Input Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5 shadow-sm sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Enter any domain name (e.g., mintflow.com, austinplumber.com)"
              aria-label="Domain name to appraise"
              maxLength={80}
              className="h-12 w-full rounded-xl border border-[#2E2E2E] bg-[#141414] pr-4 pl-10 font-mono text-sm text-white placeholder:font-sans placeholder:text-neutral-500 focus:border-[#E3FF00] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isAppraising}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#E3FF00] px-6 text-xs font-bold text-black transition-colors hover:bg-[#d2ec00] disabled:opacity-60"
          >
            {isAppraising ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Appraising...</span>
              </>
            ) : (
              <>
                <BadgeDollarSign className="h-4 w-4" />
                <span>Appraise Domain</span>
              </>
            )}
          </button>
        </div>

        {/* Sample domains + optional context toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-neutral-500">
              Try:
            </span>
            {SAMPLE_DOMAINS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setDomainInput(sample);
                  void runAppraisal(sample, { industry, context: contextNotes });
                }}
                className="rounded-md border border-[#2A2A2A] bg-[#141414] px-2.5 py-1 font-mono text-[11px] text-neutral-300 transition-colors hover:border-[#E3FF00]/60 hover:text-[#E3FF00]"
              >
                {sample}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowContext((prev) => !prev)}
            className="text-xs font-semibold text-neutral-400 underline decoration-[#E3FF00]/60 underline-offset-4 transition-colors hover:text-[#E3FF00]"
          >
            {showContext ? 'Hide niche context' : '+ Add niche / use-case context'}
          </button>
        </div>

        {showContext && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="nf-appraisal-industry"
                className="mb-1.5 block text-xs font-semibold text-neutral-300"
              >
                Target Industry (optional)
              </label>
              <select
                id="nf-appraisal-industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#2E2E2E] bg-[#141414] px-3 text-xs text-white focus:border-[#E3FF00] focus:outline-none"
              >
                <option value="">Auto-detect best fit</option>
                {INDUSTRIES.filter((item) => item !== 'Custom').map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="nf-appraisal-context"
                className="mb-1.5 block text-xs font-semibold text-neutral-300"
              >
                Positioning / Buyer Notes (optional)
              </label>
              <input
                id="nf-appraisal-context"
                type="text"
                value={contextNotes}
                onChange={(e) => setContextNotes(e.target.value)}
                placeholder="e.g., B2B fintech brand or US local lead-gen asset"
                maxLength={300}
                className="h-10 w-full rounded-lg border border-[#2E2E2E] bg-[#141414] px-3 text-xs text-white placeholder:text-neutral-500 focus:border-[#E3FF00] focus:outline-none"
              />
            </div>
          </div>
        )}
      </form>

      {/* Validation / API Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-900/60 bg-red-950/35 px-4 py-3 text-sm text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isAppraising && !currentRecord && (
        <div className="space-y-4 rounded-2xl border border-[#262626] bg-[#0D0D0D] p-6">
          <div className="nf-skeleton h-8 w-56 rounded-lg" />
          <div className="nf-skeleton h-14 w-80 rounded-xl" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="nf-skeleton h-20 rounded-xl" />
            ))}
          </div>
        </div>
      )}

      {/* Appraisal Report */}
      {currentRecord && (
        <section
          aria-label={`Appraisal report for ${currentRecord.appraisal.domain}`}
          className={`space-y-5 transition-opacity ${isAppraising ? 'opacity-60' : 'opacity-100'}`}
        >
          {/* Main Valuation Card */}
          <div className="rounded-2xl border border-[#262626] bg-[#0D0D0D] p-6 shadow-lg">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${getTierBadgeClasses(currentRecord.appraisal.tier)}`}
                  >
                    <Award className="h-3 w-3" />
                    <span>{currentRecord.appraisal.tier}</span>
                  </span>

                  {activeAvailability && (
                    <span
                      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-medium ${activeAvailability.className}`}
                    >
                      {activeAvailability.label}
                    </span>
                  )}

                  <span className="rounded-md border border-[#2A2A2A] bg-[#141414] px-2.5 py-1 font-mono text-[11px] text-neutral-300">
                    {currentRecord.metrics.length} chars • {currentRecord.metrics.pattern}
                  </span>
                </div>

                <h2 className="mt-3 font-mono text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {currentRecord.appraisal.domain}
                </h2>

                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-neutral-300">
                  {currentRecord.appraisal.valuationSummary}
                </p>
              </div>

              {/* Estimated Value Box */}
              <div className="shrink-0 rounded-2xl border border-[#E3FF00]/35 bg-[#121406] px-6 py-5 text-center lg:min-w-[270px]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                  Estimated Value Range
                </p>
                <p className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[#E3FF00] sm:text-3xl">
                  {formatUsd(currentRecord.appraisal.estimatedValueLow)} –{' '}
                  {formatUsd(currentRecord.appraisal.estimatedValueHigh)}
                </p>
                <p className="mt-1.5 font-mono text-xs text-neutral-300">
                  Fair Midpoint:{' '}
                  <span className="font-semibold text-white">
                    {formatUsd(currentRecord.appraisal.estimatedValueMid)}
                  </span>
                </p>
              </div>
            </div>

            {/* Quick Action Bar */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onToggleShortlist(toDomainIdeaFromAppraisal(currentRecord))
                  }
                  aria-pressed={isShortlisted}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    isShortlisted
                      ? 'border-[#E3FF00] bg-[#E3FF00] text-black'
                      : 'border-[#2E2E2E] bg-[#141414] text-neutral-200 hover:border-[#E3FF00]/60'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${isShortlisted ? 'fill-black' : ''}`} />
                  <span>{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onAnalyze(toDomainIdeaFromAppraisal(currentRecord))
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#141414] px-3 text-xs font-semibold text-neutral-200 transition-colors hover:border-[#E3FF00]/60 hover:text-[#E3FF00]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E3FF00]" />
                  <span>Brand &amp; Radio Test</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#141414] px-3 text-xs font-semibold text-neutral-200 transition-colors hover:border-[#E3FF00]/60"
                >
                  {copiedKey === 'report' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#E3FF00]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Report</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#141414] px-3 text-xs font-semibold text-neutral-200 transition-colors hover:border-[#E3FF00]/60"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              {activeUrls && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <a
                    href={`https://namebio.com/?s=${encodeURIComponent(currentRecord.metrics.root)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#E3FF00] hover:underline"
                  >
                    <span>NameBio Comps</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={activeUrls.whois}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-neutral-300 hover:text-white hover:underline"
                  >
                    <span>Whois.com</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={activeUrls.namecheap}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-neutral-300 hover:text-white hover:underline"
                  >
                    <span>Namecheap</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={activeUrls.godaddy}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-neutral-300 hover:text-white hover:underline"
                  >
                    <span>GoDaddy</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Valuation Score Pillars */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Overall Score', score: currentRecord.appraisal.overallScore },
              { label: 'Brandability', score: currentRecord.appraisal.brandScore },
              { label: 'SEO / Intent', score: currentRecord.appraisal.seoCommercialScore },
              { label: 'Liquidity', score: currentRecord.appraisal.liquidityScore },
              { label: 'TLD Power', score: currentRecord.appraisal.tldPowerScore },
              { label: 'Radio Test', score: currentRecord.appraisal.radioTestScore },
            ].map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-[#262626] bg-[#0D0D0D] p-4"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-medium text-neutral-400">
                    {metric.label}
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-white">
                    {metric.score}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${getScoreBarColor(metric.score)}`}
                    style={{ width: `${Math.min(100, Math.max(4, metric.score))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Value Drivers & Risks */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <CheckCircle2 className="h-4 w-4 text-[#E3FF00]" />
                <h3>Key Value Drivers</h3>
              </div>
              <ul className="mt-3.5 space-y-2.5">
                {currentRecord.appraisal.valueDrivers.map((driver) => (
                  <li
                    key={driver}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-300"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E3FF00]" />
                    <span>{driver}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldAlert className="h-4 w-4 text-amber-400" />
                <h3>Valuation Risks &amp; Limits</h3>
              </div>
              <ul className="mt-3.5 space-y-2.5">
                {currentRecord.appraisal.valueRisks.map((risk) => (
                  <li
                    key={risk}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-300"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Buyer Personas & Monetization */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Building2 className="h-4 w-4 text-[#E3FF00]" />
                <h3>Ideal End-Buyers</h3>
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {currentRecord.appraisal.buyerPersonas.map((buyer) => (
                  <span
                    key={buyer}
                    className="rounded-lg border border-[#2A2A2A] bg-[#141414] px-3 py-1.5 text-xs text-neutral-200"
                  >
                    {buyer}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <TrendingUp className="h-4 w-4 text-[#E3FF00]" />
                <h3>Monetization &amp; Positioning Angles</h3>
              </div>
              <ul className="mt-3.5 space-y-2">
                {currentRecord.appraisal.monetizationAngles.map((angle) => (
                  <li
                    key={angle}
                    className="flex items-start gap-2 text-xs leading-relaxed text-neutral-300"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span>{angle}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Comparable Archetype Benchmarks */}
          <div className="rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <BarChart3 className="h-4 w-4 text-[#E3FF00]" />
                <h3>Market Archetype Pricing Benchmarks</h3>
              </div>
              <span className="text-[11px] text-neutral-500">
                Reference market tiers — verify real closed comps on NameBio
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {currentRecord.appraisal.comparablePatterns.map((comp) => (
                <div
                  key={comp.archetype}
                  className="rounded-xl border border-[#262626] bg-[#141414] p-4"
                >
                  <p className="text-xs font-semibold text-white">
                    {comp.archetype}
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#E3FF00]">
                    {comp.priceBand}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-400">
                    {comp.note}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-neutral-500">
            Appraisals are estimated market indicators combining live RDAP/DNS status and structural branding signals. Confirm closed sales on NameBio and live registrar pricing before acquiring or listing.
          </p>
        </section>
      )}

      {/* Recent Appraisals History */}
      {history.length > 0 && (
        <section className="rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <History className="h-3.5 w-3.5 text-[#E3FF00]" />
              <span>Recent Appraisals ({history.length})</span>
            </div>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="inline-flex items-center gap-1 text-xs text-neutral-400 transition-colors hover:text-red-400"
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
                    setCurrentRecord(item);
                  }}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#E3FF00] bg-[#161807]'
                      : 'border-[#262626] bg-[#141414] hover:border-[#E3FF00]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-semibold text-white">
                      {item.appraisal.domain}
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      Score {item.appraisal.overallScore}/100
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-[#E3FF00]">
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
