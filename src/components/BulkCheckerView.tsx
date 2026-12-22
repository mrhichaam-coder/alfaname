import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  ListChecks,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  buildRegistrarUrls,
  escapeCsvCell,
  TLDS,
  type BulkCheckResultItem,
  type DomainIdea,
} from '../../shared/domainTypes.ts';
import { splitDomainWithTld } from '../../shared/domainAppraisal.ts';
import {
  checkDnsAvailabilityClient,
  readJsonSafely,
} from '../utils/safeJson.ts';
import { humanFetch } from '../utils/humanVerify.ts';
import { getAvailabilityLabel } from './DomainTable.tsx';

interface BulkCheckerViewProps {
  initialDomains?: string[];
  initialMode?: 'root' | 'bulk';
  onConsumeInitialMode?: () => void;
  onConsumeInitialDomains?: () => void;
  onAnalyze: (idea: DomainIdea) => void;
}

function toDomainIdea(item: BulkCheckResultItem): DomainIdea {
  const displayName = item.name.charAt(0).toUpperCase() + item.name.slice(1);
  return {
    domain: item.domain,
    name: displayName,
    tld: item.tld,
    style: 'Bulk Checked',
    tagline: `Checked across live ${item.availabilitySource === 'rdap' ? 'RDAP' : 'DNS'} lookup`,
    rationale: 'Added from the TLD & Bulk Checker workspace tool.',
    brandabilityScore: 70,
    seoScore: 70,
    availabilityStatus: item.availabilityStatus,
    availabilitySource: item.availabilitySource,
  };
}

export function BulkCheckerView({
  initialDomains,
  initialMode,
  onConsumeInitialMode,
  onConsumeInitialDomains,
  onAnalyze,
}: BulkCheckerViewProps) {
  const [inputMode, setInputMode] = useState<'root' | 'bulk'>(initialMode ?? 'root');
  const [rootWord, setRootWord] = useState('');
  const [selectedTlds, setSelectedTlds] = useState<string[]>([...TLDS]);
  const [bulkText, setBulkText] = useState('');

  const [results, setResults] = useState<BulkCheckResultItem[]>([]);
  const [stats, setStats] = useState<{
    checkedCount: number;
    availableCount: number;
    takenCount: number;
    unknownCount: number;
    skippedInvalidCount: number;
  } | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [filterOnlyAvailable, setFilterOnlyAvailable] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const flashCopied = (key: string) => {
    setCopiedKey(key);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopiedKey(null), 1600);
  };

  const runBulkCheck = useCallback(async (domains: string[]) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setIsChecking(true);

    try {
      type BulkCheckPayload = {
        results?: BulkCheckResultItem[];
        checkedCount?: number;
        availableCount?: number;
        takenCount?: number;
        unknownCount?: number;
        skippedInvalidCount?: number;
        error?: string;
      };
      const targetDomains = domains.slice(0, 50);
      let serverPayload: BulkCheckPayload | null = null;

      try {
        const res = await humanFetch('/api/domains/check-bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ domains: targetDomains }),
        });

        const parsed = await readJsonSafely<BulkCheckPayload>(res);
        if (parsed.ok && parsed.data) {
          if (!res.ok) {
            throw new Error(
              parsed.data.error || 'Could not complete bulk availability check.',
            );
          }
          serverPayload = parsed.data;
        }
      } catch (apiErr) {
        if ((apiErr as { name?: string })?.name === 'AbortError') throw apiErr;
        if (
          apiErr instanceof Error &&
          /enter at least one|up to 50/i.test(apiErr.message)
        ) {
          throw apiErr;
        }
      }

      if (serverPayload) {
        setResults(Array.isArray(serverPayload.results) ? serverPayload.results : []);
        setStats({
          checkedCount: Number(serverPayload.checkedCount ?? 0),
          availableCount: Number(serverPayload.availableCount ?? 0),
          takenCount: Number(serverPayload.takenCount ?? 0),
          unknownCount: Number(serverPayload.unknownCount ?? 0),
          skippedInvalidCount: Number(serverPayload.skippedInvalidCount ?? 0),
        });
      } else {
        // Fallback: check domains directly via CORS-enabled Google Public DNS-over-HTTPS
        const fallbackResults: BulkCheckResultItem[] = [];
        let skippedInvalidCount = 0;
        const hostnameRegex =
          /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.(?:[a-z]{2,24}|xn--[a-z0-9-]{2,59})$/;

        const validList: string[] = [];
        for (const raw of targetDomains) {
          const clean = raw
            .trim()
            .toLowerCase()
            .replace(/^https?:\/\//, '')
            .replace(/^www\./, '')
            .replace(/\/.*$/, '');
          if (hostnameRegex.test(clean)) validList.push(clean);
          else skippedInvalidCount++;
        }

        const checked = await Promise.all(
          validList.map(async (domain) => {
            const { root, tld } = splitDomainWithTld(domain);
            const dnsRes = await checkDnsAvailabilityClient(domain, controller.signal);
            return {
              domain,
              name: root,
              tld,
              availabilityStatus: dnsRes.status,
              availabilitySource: dnsRes.source,
            } satisfies BulkCheckResultItem;
          }),
        );
        fallbackResults.push(...checked);

        const availableCount = fallbackResults.filter(
          (r) => r.availabilityStatus === 'Available' || r.availabilityStatus === 'Likely Available',
        ).length;
        const takenCount = fallbackResults.filter((r) => r.availabilityStatus === 'Taken').length;
        const unknownCount = fallbackResults.length - availableCount - takenCount;

        setResults(fallbackResults);
        setStats({
          checkedCount: fallbackResults.length,
          availableCount,
          takenCount,
          unknownCount,
          skippedInvalidCount,
        });
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to check domains right now.');
    } finally {
      if (abortRef.current === controller) {
        setIsChecking(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!initialMode) return;
    setInputMode(initialMode);
    onConsumeInitialMode?.();
  }, [initialMode, onConsumeInitialMode]);

  // Support deep-link handoff from AnalysisModal TLD Matrix "Bulk check"
  useEffect(() => {
    if (!initialDomains || initialDomains.length === 0) return;
    setInputMode('bulk');
    setBulkText(initialDomains.join('\n'));
    void runBulkCheck(initialDomains);
    onConsumeInitialDomains?.();
  }, [initialDomains, onConsumeInitialDomains, runBulkCheck]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputMode === 'root') {
      const cleanRoot = rootWord
        .trim()
        .toLowerCase()
        .replace(/\.[a-z0-9-]+$/i, '')
        .replace(/[^a-z0-9-]/g, '')
        .replace(/^-+|-+$/g, '');
      if (cleanRoot.length < 2) {
        setError('Enter a root brand name (at least 2 letters or numbers).');
        return;
      }
      if (selectedTlds.length === 0) {
        setError('Select at least one extension (TLD) to check.');
        return;
      }
      void runBulkCheck(selectedTlds.map((tld) => `${cleanRoot}${tld}`));
      return;
    }

    const parsedList = bulkText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsedList.length === 0) {
      setError('Paste at least one domain name (e.g. mintflow.com).');
      return;
    }
    void runBulkCheck(parsedList);
  };

  const toggleTld = (tld: string) => {
    setSelectedTlds((prev) =>
      prev.includes(tld) ? prev.filter((item) => item !== tld) : [...prev, tld]
    );
  };

  const visibleResults = filterOnlyAvailable
    ? results.filter(
        (r) => r.availabilityStatus === 'Available' || r.availabilityStatus === 'Likely Available'
      )
    : results;

  const availableResults = results.filter(
    (r) => r.availabilityStatus === 'Available' || r.availabilityStatus === 'Likely Available'
  );

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      flashCopied(key);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExportCsv = () => {
    if (visibleResults.length === 0) return;
    const headers = ['Domain', 'Root Name', 'TLD', 'Availability Status', 'Source'];
    const rows = visibleResults.map((item) =>
      [item.domain, item.name, item.tld, item.availabilityStatus, item.availabilitySource.toUpperCase()]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `alfaname-bulk-check-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col items-center gap-4 border-b border-neutral-200 pb-6 text-center dark:border-white/10">
        <div>
          <p className="inline-block text-xs font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
            TLD & Bulk Checker
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl dark:text-white">
            Check one name across TLDs or scan a bulk list
          </h1>
          <p className="mx-auto mt-1.5 max-w-xl text-sm text-neutral-600 dark:text-neutral-400">
            Runs live RDAP registry lookups with DNS fallback for up to 50 domains at a time.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 rounded-lg border border-neutral-300 bg-white p-1 sm:inline-flex sm:w-auto dark:border-[#2E2E2E] dark:bg-[#0D0D0D]">
          <button
            type="button"
            onClick={() => {
              setInputMode('root');
              setError(null);
            }}
            className={`inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors sm:h-8 ${
              inputMode === 'root'
                ? 'bg-[#E3FF00] text-black'
                : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Single Root</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setInputMode('bulk');
              setError(null);
            }}
            className={`inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors sm:h-8 ${
              inputMode === 'bulk'
                ? 'bg-[#E3FF00] text-black'
                : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>Bulk Paste</span>
          </button>
        </div>
      </div>

      {/* Checker Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5 dark:border-[#262626] dark:bg-[#0D0D0D]"
      >
        {inputMode === 'root' ? (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={rootWord}
                  onChange={(e) => setRootWord(e.target.value)}
                  placeholder="Enter root brand name (e.g. mintflow)"
                  aria-label="Root brand name"
                  className="h-12 w-full rounded-lg border border-neutral-300 bg-white pl-10 pr-4 font-mono text-base text-black placeholder:font-sans placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-11 sm:text-sm dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
                />
              </div>
              <button
                type="submit"
                disabled={isChecking}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#E3FF00] px-6 text-sm font-bold text-black transition-colors hover:bg-[#d2ec00] disabled:opacity-60 sm:h-11"
              >
                {isChecking ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Checking TLDs...</span>
                  </>
                ) : (
                  <span>Check {selectedTlds.length} Extensions</span>
                )}
              </button>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-700 dark:text-neutral-300">
                  Extensions to check
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedTlds(selectedTlds.length === TLDS.length ? ['.com', '.ai', '.io'] : [...TLDS])
                  }
                  className="text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-[#E3FF00]"
                >
                  {selectedTlds.length === TLDS.length ? 'Select top 3' : 'Select all'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {TLDS.map((tld) => {
                  const active = selectedTlds.includes(tld);
                  return (
                    <button
                      key={tld}
                      type="button"
                      onClick={() => toggleTld(tld)}
                      aria-pressed={active}
                      className={`h-10 rounded-md border px-3.5 font-mono text-xs font-medium transition-colors sm:h-8 sm:px-3 ${
                        active
                          ? 'border-black bg-black text-[#E3FF00] dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                          : 'border-neutral-300 bg-neutral-50 text-neutral-600 hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-neutral-400 dark:hover:border-[#E3FF00]/60'
                      }`}
                    >
                      {tld}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <label
              htmlFor="nf-bulk-textarea"
              className="block text-xs font-medium text-neutral-700 dark:text-neutral-300"
            >
              Paste domains (one per line or comma-separated, max 50)
            </label>
            <textarea
              id="nf-bulk-textarea"
              rows={6}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'mintflow.com\nmintflow.ai\nmintflow.io\nledgerly.co'}
              className="w-full rounded-lg border border-neutral-300 bg-white p-3.5 font-mono text-base leading-relaxed text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:text-xs dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
            />
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Protocols like https:// are stripped automatically. Invalid lines are skipped.
              </span>
              <button
                type="submit"
                disabled={isChecking}
                className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#E3FF00] px-5 text-sm font-bold text-black transition-colors hover:bg-[#d2ec00] disabled:opacity-60 sm:h-10 sm:w-auto sm:text-xs"
              >
                {isChecking ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Scanning list...</span>
                  </>
                ) : (
                  <span>Check Bulk List</span>
                )}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Results Summary & Table */}
      {results.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-black dark:text-white">
                Check Results
              </span>
              {stats && (
                <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {stats.checkedCount} checked ·{' '}
                  <span className="font-semibold text-emerald-700 dark:text-[#E3FF00]">
                    {stats.availableCount} available
                  </span>{' '}
                  · {stats.takenCount} taken
                  {stats.unknownCount > 0 ? ` · ${stats.unknownCount} unknown` : ''}
                  {stats.skippedInvalidCount > 0 ? ` · ${stats.skippedInvalidCount} skipped` : ''}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterOnlyAvailable((prev) => !prev)}
                aria-pressed={filterOnlyAvailable}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors sm:h-8 sm:px-2.5 ${
                  filterOnlyAvailable
                    ? 'border-black bg-black text-[#E3FF00] dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:border-black dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-neutral-300 dark:hover:border-[#E3FF00]'
                }`}
              >
                <span>Available Only</span>
              </button>

              <button
                type="button"
                disabled={availableResults.length === 0}
                onClick={() =>
                  void handleCopy(availableResults.map((r) => r.domain).join('\n'), '__all_avail__')
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-black transition-colors hover:border-black disabled:opacity-45 sm:h-8 sm:px-2.5 dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:hover:border-[#E3FF00]"
              >
                {copiedKey === '__all_avail__' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Available</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#E3FF00] px-3 text-xs font-semibold text-black transition-colors hover:bg-[#d2ec00] sm:h-8 sm:px-2.5"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Mobile Card Results */}
          <div className="space-y-2.5 md:hidden">
            {visibleResults.map((item) => {
              const badge = getAvailabilityLabel(item);
              const urls = buildRegistrarUrls(item.domain);
              const idea = toDomainIdea(item);

              return (
                <div
                  key={`m-${item.domain}`}
                  className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#0D0D0D]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-sm font-bold text-black dark:text-white">
                        {item.name}
                        <span className="text-neutral-400 dark:text-neutral-500">{item.tld}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                        <a
                          href={urls.namecheap}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-black hover:underline dark:text-[#E3FF00]"
                        >
                          <span>Namecheap</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <a
                          href={urls.godaddy}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-neutral-500 hover:underline dark:text-neutral-400"
                        >
                          GoDaddy
                        </a>
                        <a
                          href={urls.whois}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-neutral-500 hover:underline dark:text-neutral-400"
                        >
                          Whois
                        </a>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5 dark:border-[#1F1F1F]">
                    <button
                      type="button"
                      onClick={() => onAnalyze(idea)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-neutral-200 bg-neutral-50 px-3 text-xs font-medium text-black dark:border-[#2E2E2E] dark:bg-[#181818] dark:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Analyze</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.domain, item.domain)}
                        aria-label={`Copy ${item.domain}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#222222]"
                      >
                        {copiedKey === item.domain ? (
                          <Check className="h-4 w-4 text-emerald-600 dark:text-[#E3FF00]" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-neutral-200 bg-white md:block dark:border-[#262626] dark:bg-[#0D0D0D]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-400">
                    <th className="px-4 py-3">Domain</th>
                    <th className="px-3 py-3">TLD</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Registrars</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-[#1F1F1F]">
                  {visibleResults.map((item) => {
                    const badge = getAvailabilityLabel(item);
                    const urls = buildRegistrarUrls(item.domain);
                    const idea = toDomainIdea(item);

                    return (
                      <tr
                        key={item.domain}
                        className="transition-colors hover:bg-neutral-50 dark:hover:bg-[#141414]"
                      >
                        <td className="px-4 py-3 font-mono text-sm font-semibold text-black dark:text-white">
                          {item.name}
                          <span className="text-neutral-400 dark:text-neutral-500">{item.tld}</span>
                        </td>
                        <td className="px-3 py-3 font-mono text-neutral-600 dark:text-neutral-400">
                          {item.tld}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <a
                              href={urls.namecheap}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-black hover:underline dark:text-[#E3FF00]"
                            >
                              <span>Namecheap</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <a
                              href={urls.godaddy}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-neutral-500 hover:text-black hover:underline dark:text-neutral-400 dark:hover:text-white"
                            >
                              <span>GoDaddy</span>
                            </a>
                            <a
                              href={urls.whois}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-neutral-500 hover:text-black hover:underline dark:text-neutral-400 dark:hover:text-white"
                            >
                              <span>Whois</span>
                            </a>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onAnalyze(idea)}
                              title="Analyze brandability"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-[11px] font-medium text-black transition-colors hover:border-black hover:bg-[#E3FF00] dark:border-[#2E2E2E] dark:bg-[#181818] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                            >
                              <Sparkles className="h-3 w-3" />
                              <span>Analyze</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCopy(item.domain, item.domain)}
                              title="Copy domain"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-black dark:text-neutral-400 dark:hover:bg-[#222222] dark:hover:text-[#E3FF00]"
                            >
                              {copiedKey === item.domain ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Availability reflects live RDAP or DNS lookups and may exclude premium or recently reserved names. Always confirm live pricing directly with a registrar.
          </p>
        </section>
      )}
    </div>
  );
}
