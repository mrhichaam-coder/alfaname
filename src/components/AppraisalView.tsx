import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BadgeDollarSign,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  ExternalLink,
  History,
  Loader2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildRegistrarUrls,
  type AppraisalRecord,
} from '../../shared/domainTypes.ts';
import {
  computeMarketBenchmark,
  findComparableSales,
  parseNameBioCsv,
  REPORTED_DOMAIN_SALES,
  type ComparableSale,
} from '../../shared/comparableSales.ts';
import {
  computeDeterministicAppraisal,
  normalizeAppraisalDomain,
} from '../../shared/domainAppraisal.ts';
import { humanFetch } from '../utils/humanVerify.ts';
import {
  checkDnsAvailabilityClient,
  readJsonSafely,
} from '../utils/safeJson.ts';
import { getAvailabilityLabel } from './DomainTable.tsx';
import { NameBioInlinePanel } from './NameBioInlinePanel.tsx';

interface AppraisalViewProps {
  initialDomain?: string;
  onConsumeInitialDomain?: () => void;
}

const APPRAISAL_HISTORY_KEY = 'alfaname-appraisals-v2';
const IMPORTED_SALES_KEY = 'alfaname-namebio-comps-v1';

const SAMPLE_DOMAINS = [
  '5308.com',
  'marketx.com',
  'bb.at',
  'shop.co.uk',
  'robotics.tax',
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

function loadImportedSales(): ComparableSale[] {
  try {
    const raw = localStorage.getItem(IMPORTED_SALES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ComparableSale =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof item.domain === 'string' &&
              typeof item.price === 'number' &&
              item.price > 0 &&
              typeof item.date === 'string' &&
              typeof item.venue === 'string',
          ),
      )
      .slice(0, 2000);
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

export function AppraisalView({
  initialDomain,
  onConsumeInitialDomain,
}: AppraisalViewProps) {
  const [domainInput, setDomainInput] = useState('');
  const [currentRecord, setCurrentRecord] = useState<AppraisalRecord | null>(null);
  const [history, setHistory] = useState<AppraisalRecord[]>(loadSavedHistory);
  const [importedSales, setImportedSales] = useState<ComparableSale[]>(loadImportedSales);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [csvDraft, setCsvDraft] = useState('');
  const [importFeedback, setImportFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isAppraising, setIsAppraising] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  useEffect(() => {
    try {
      localStorage.setItem(IMPORTED_SALES_KEY, JSON.stringify(importedSales));
    } catch {
      // Ignore storage failures
    }
  }, [importedSales]);

  const mergeImportedCsv = useCallback((rawText: string) => {
    const { sales, skippedCount } = parseNameBioCsv(rawText);
    if (sales.length === 0) {
      setImportFeedback({
        kind: 'error',
        message:
          'No valid sales rows found. Expected CSV columns like Domain, Price, Date, Venue (e.g., 5308.com,21428,2026-12-20,GoDaddy).',
      });
      return;
    }

    setImportedSales((prev) => {
      const merged = new Map<string, ComparableSale>();
      for (const existing of prev) {
        merged.set(`${existing.domain}|${existing.price}|${existing.date}`, existing);
      }
      for (const added of sales) {
        merged.set(`${added.domain}|${added.price}|${added.date}`, added);
      }
      return Array.from(merged.values()).slice(0, 2000);
    });

    setCsvDraft('');
    setImportFeedback({
      kind: 'success',
      message: `Imported ${sales.length} sale${sales.length === 1 ? '' : 's'}${
        skippedCount > 0 ? ` (${skippedCount} skipped)` : ''
      }. Comparable matching now includes your NameBio CSV data.`,
    });
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setImportFeedback({
        kind: 'error',
        message: 'CSV file is too large (max 5 MB). Export a smaller filtered set from NameBio.',
      });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      mergeImportedCsv(text);
      e.target.value = '';
    };
    reader.onerror = () => {
      setImportFeedback({
        kind: 'error',
        message: 'Could not read that file. Try pasting the CSV lines instead.',
      });
      e.target.value = '';
    };
    reader.readAsText(file);
  };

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
        const [{ appraisal, metrics }, availability] = await Promise.all([
          Promise.resolve(computeDeterministicAppraisal(normalized)),
          checkDnsAvailabilityClient(normalized, controller.signal),
        ]);
        record = {
          appraisal,
          availabilityStatus: availability.status,
          availabilitySource: availability.source,
          metrics,
          appraisedAt: new Date().toISOString(),
        };
      }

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
    if (!currentRecord) return;
    const { appraisal, availabilityStatus } = currentRecord;
    const text = `${appraisal.domain} — Estimated Value: ${formatUsd(appraisal.estimatedValueMid)} (${appraisal.tier}, ${availabilityStatus}) | Score: ${appraisal.overallScore}/100`;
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

  const comparableMatches = useMemo(() => {
    if (!currentRecord) return [];
    return findComparableSales(currentRecord.appraisal.domain, importedSales, 6);
  }, [currentRecord, importedSales]);

  const marketBenchmark = useMemo(
    () => computeMarketBenchmark(comparableMatches),
    [comparableMatches],
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Centered Header */}
      <div className="flex flex-col items-center gap-2.5 border-b border-neutral-200 pb-6 text-center dark:border-white/10">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
          Domain Valuation
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl dark:text-white">
          Domain Name Appraisal
        </h1>
        <p className="max-w-xl text-sm text-neutral-600 dark:text-neutral-400">
          Get an instant domain valuation for any extension (.com, .ai, .co.uk, .de, .tax, and all gTLDs/ccTLDs) with live RDAP/DNS status.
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

      {/* Comparable Sales Database & NameBio CSV Importer */}
      <section className="rounded-2xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#0D0D0D]">
        <button
          type="button"
          onClick={() => setShowImportPanel((prev) => !prev)}
          aria-expanded={showImportPanel}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-neutral-50 sm:px-5 dark:hover:bg-[#141414]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Database className="h-4 w-4 shrink-0 text-black dark:text-[#E3FF00]" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-black dark:text-white">
                Comparable Sales Data (NameBio CSV Import)
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {REPORTED_DOMAIN_SALES.length} verified 2026 public sales
                {importedSales.length > 0
                  ? ` · ${importedSales.length} imported from CSV`
                  : ' · Upload or paste NameBio CSV exports'}
              </p>
            </div>
          </div>
          {showImportPanel ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-neutral-500" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500" />
          )}
        </button>

        {showImportPanel && (
          <div className="space-y-4 border-t border-neutral-200 px-4 py-4 sm:px-5 dark:border-[#1F1F1F]">
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              NameBio prohibits automated scraping and has no free public API or RSS feed, so daily sales cannot be fetched automatically. On NameBio&apos;s free plan, open the daily $100+ sales list on{' '}
              <a
                href="https://namebio.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 dark:text-[#E3FF00] dark:no-underline dark:hover:underline"
              >
                namebio.com
              </a>
              , copy the table rows, and paste them below (or upload a CSV export). Saved locally in your browser.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E3FF00] px-3.5 text-xs font-bold text-black transition-colors hover:bg-[#d2ec00]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload CSV File</span>
              </button>

              <a
                href="https://namebio.com/blog"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                <span>Open Daily Reports</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>

              {importedSales.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setImportedSales([]);
                    setImportFeedback({
                      kind: 'success',
                      message: 'Cleared imported NameBio CSV records.',
                    });
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 hover:border-red-500 hover:text-red-600 dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-neutral-300 dark:hover:border-red-500 dark:hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear imported ({importedSales.length})</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="namebio-csv-paste"
                className="block text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
              >
                Or paste CSV rows
              </label>
              <textarea
                id="namebio-csv-paste"
                rows={4}
                value={csvDraft}
                onChange={(e) => setCsvDraft(e.target.value)}
                placeholder={'Domain,Price,Date,Venue\n5308.com,21428,2026-12-20,GoDaddy\nmarketx.com,16050,2026-12-18,Dynadot'}
                className="w-full rounded-xl border border-neutral-300 bg-neutral-50 p-3 font-mono text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:text-xs dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
              />
              <button
                type="button"
                disabled={!csvDraft.trim()}
                onClick={() => mergeImportedCsv(csvDraft)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-black bg-black px-4 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-40 dark:border-white/20 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                <span>Import Pasted Rows</span>
              </button>
            </div>

            {importFeedback && (
              <div
                role="status"
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  importFeedback.kind === 'success'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300'
                }`}
              >
                {importFeedback.message}
              </div>
            )}
          </div>
        )}
      </section>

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

      {/* Minimal Appraisal Result */}
      {currentRecord && (
        <section
          aria-label={`Appraisal for ${currentRecord.appraisal.domain}`}
          className={`space-y-4 transition-opacity ${isAppraising ? 'opacity-60' : 'opacity-100'}`}
        >
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D] dark:shadow-lg">
            <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:gap-5 sm:text-left">
              <div className="w-full min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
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

                  <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2.5 py-1 font-mono text-[11px] text-neutral-700 dark:border-[#2A2A2A] dark:bg-[#141414] dark:text-neutral-300">
                    {currentRecord.metrics.length} chars
                  </span>
                </div>

                <h2 className="mt-3 break-words font-mono text-2xl font-bold tracking-tight text-black sm:text-3xl dark:text-white">
                  {currentRecord.appraisal.domain}
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {currentRecord.appraisal.valuationSummary}
                </p>
              </div>

              {/* Exact Estimated Value */}
              <div className="w-full shrink-0 rounded-2xl border border-black/20 bg-[#F6FAD2] px-6 py-4 text-center sm:w-auto sm:min-w-[210px] sm:px-7 sm:py-5 dark:border-[#E3FF00]/40 dark:bg-[#121406]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-600 dark:text-neutral-400">
                  {marketBenchmark?.exactSale ? 'Model Estimate' : 'Appraised Value'}
                </p>
                <p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-black sm:text-4xl dark:text-[#E3FF00]">
                  {formatUsd(currentRecord.appraisal.estimatedValueMid)}
                </p>
                {marketBenchmark?.exactSale && (
                  <p className="mt-2 border-t border-black/15 pt-2 text-[11px] font-semibold text-black dark:border-[#E3FF00]/25 dark:text-neutral-200">
                    {marketBenchmark.exactSale.source === 'namebio-csv'
                      ? 'Imported Sale'
                      : 'Reported Sale'}
                    : <span className="font-mono">{formatUsd(marketBenchmark.exactSale.price)}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Compact 3-Metric Strip */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-neutral-200 pt-4 sm:mt-6 sm:grid-cols-3 sm:gap-3 sm:pt-5 dark:border-white/10">
              {[
                { label: 'Brandability', score: currentRecord.appraisal.brandScore },
                { label: 'Commercial SEO', score: currentRecord.appraisal.seoCommercialScore },
                { label: 'Liquidity', score: currentRecord.appraisal.liquidityScore },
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
              <div className="flex items-center">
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
                    href={`https://namebio.com/?s=${encodeURIComponent(currentRecord.metrics.root)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 hover:bg-[#E3FF00] sm:min-h-0 dark:text-[#E3FF00] dark:no-underline dark:hover:bg-transparent dark:hover:underline"
                  >
                    <span>NameBio</span>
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

          {/* Live NameBio Market Stats */}
          <NameBioInlinePanel
            keyword={currentRecord.metrics.root}
            tld={currentRecord.metrics.tld}
            title={`Live NameBio Stats · ${currentRecord.metrics.root} & ${currentRecord.metrics.tld}`}
          />

          {/* Comparable Sales Table */}
          {comparableMatches.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#0D0D0D]">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-200 px-5 py-3.5 dark:border-[#1F1F1F]">
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-black sm:text-base dark:text-white">
                    Comparable Sales
                  </h3>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    Matched from verified 2026 reported sales
                    {importedSales.length > 0 ? ' and your imported NameBio CSV' : ''}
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
                          {comp.source === 'namebio-csv' ? ' · CSV' : ''}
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
