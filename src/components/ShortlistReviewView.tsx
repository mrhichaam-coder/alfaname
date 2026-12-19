import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Loader2,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  buildRegistrarUrls,
  escapeCsvCell,
  REVIEW_STAGES,
  type DomainIdea,
  type ReviewStage,
  type ShortlistItem,
} from '../../shared/domainTypes.ts';
import { getAvailabilityLabel } from './DomainTable.tsx';

interface ShortlistReviewViewProps {
  items: ShortlistItem[];
  activeVariationDomain: string | null;
  onUpdateReview: (domain: string, patch: { stage?: ReviewStage; note?: string }) => void;
  onRemove: (domain: string) => void;
  onClearAll: () => void;
  onAnalyze: (item: DomainIdea) => void;
  onGenerateVariations: (item: DomainIdea) => void;
  onSwitchToGenerator: () => void;
}

const STAGE_STYLES: Record<ReviewStage, string> = {
  Saved:
    'border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-neutral-300',
  Shortlisted:
    'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-300',
  Finalist:
    'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black',
};

export function ShortlistReviewView({
  items,
  activeVariationDomain,
  onUpdateReview,
  onRemove,
  onClearAll,
  onAnalyze,
  onGenerateVariations,
  onSwitchToGenerator,
}: ShortlistReviewViewProps) {
  const [stageFilter, setStageFilter] = useState<'All' | ReviewStage>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const stageCounts = useMemo(() => {
    const counts: Record<ReviewStage, number> = { Saved: 0, Shortlisted: 0, Finalist: 0 };
    for (const item of items) {
      counts[item.stage ?? 'Saved'] += 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const stage = item.stage ?? 'Saved';
      if (stageFilter !== 'All' && stage !== stageFilter) return false;
      if (
        q &&
        !item.domain.toLowerCase().includes(q) &&
        !(item.notes ?? '').toLowerCase().includes(q) &&
        !item.tagline.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, stageFilter, searchQuery]);

  const groupedStages: ReviewStage[] = stageFilter === 'All' ? [...REVIEW_STAGES] : [stageFilter];

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExportCsv = () => {
    if (items.length === 0) return;
    const headers = [
      'Domain',
      'Stage',
      'Root Name',
      'TLD',
      'Brandability Score',
      'SEO Score',
      'Style',
      'Availability Status',
      'Notes',
    ];
    const rows = items.map((item) =>
      [
        item.domain,
        item.stage ?? 'Saved',
        item.name,
        item.tld,
        item.brandabilityScore,
        item.seoScore,
        item.style,
        item.availabilityStatus,
        item.notes ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `alfaname-review-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col items-center gap-4 border-b border-white/10 pb-6 text-center">
        <div>
          <p className="text-xs font-semibold text-[#E3FF00]">
            Shortlist & Review
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Compare saved candidates and pick your finalist
          </h1>
          <p className="mx-auto mt-1.5 max-w-xl text-sm text-neutral-400">
            Organize domains across Saved, Shortlisted, and Finalist stages with persistent local notes.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy(filteredItems.map((i) => i.domain).join('\n'), '__all__')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-black hover:border-black dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:hover:border-[#E3FF00]"
            >
              {copiedKey === '__all__' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Domains</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E3FF00] px-3.5 text-xs font-semibold text-black hover:bg-[#d2ec00]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center dark:border-[#333333] dark:bg-[#0D0D0D]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-400 dark:border-[#262626] dark:bg-[#141414]">
            <Bookmark className="h-5 w-5" />
          </div>
          <p className="mt-4 font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
            No domains saved yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            Star candidates in the Name Generator or Bulk Checker to review them side-by-side, add notes, and narrow down to a finalist.
          </p>
          <button
            type="button"
            onClick={onSwitchToGenerator}
            className="mt-5 inline-flex h-9 items-center rounded-lg bg-[#E3FF00] px-4 text-xs font-bold text-black hover:bg-[#d2ec00]"
          >
            Go to Name Generator
          </button>
        </div>
      ) : (
        <>
          {/* Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['All', ...REVIEW_STAGES] as const).map((stage) => {
                const count = stage === 'All' ? items.length : stageCounts[stage];
                const active = stageFilter === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => setStageFilter(stage)}
                    className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-black bg-black text-[#E3FF00] dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                        : 'border-neutral-300 bg-white text-neutral-700 hover:border-black dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-neutral-300 dark:hover:border-[#E3FF00]'
                    }`}
                  >
                    <span>{stage}</span>
                    <span className="font-mono text-[11px] tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved names or notes..."
                  className="h-8 w-56 rounded-md border border-neutral-300 bg-white pl-8 pr-3 text-xs text-black placeholder:text-neutral-400 focus:border-black focus:outline-none dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
                />
              </div>

              {confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="h-8 rounded-md bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="h-8 rounded-md px-2 text-xs text-neutral-500 hover:text-black dark:hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="h-8 px-2 text-xs font-medium text-neutral-500 hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>

          {/* Grouped Stage Lists */}
          <div className="space-y-6">
            {groupedStages.map((stage) => {
              const stageItems = filteredItems.filter((item) => (item.stage ?? 'Saved') === stage);
              if (stageItems.length === 0 && stageFilter === 'All') return null;

              return (
                <section key={stage} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${STAGE_STYLES[stage]}`}
                    >
                      {stage}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
                      {stageItems.length}
                    </span>
                  </div>

                  {stageItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-4 py-8 text-center text-xs text-neutral-500 dark:border-[#333333] dark:bg-[#0D0D0D] dark:text-neutral-400">
                      No candidates in {stage} matching your search.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                      {stageItems.map((item) => {
                        const urls = buildRegistrarUrls(item.domain);
                        const avail = getAvailabilityLabel(item);
                        const isVarLoading = activeVariationDomain === item.domain;

                        return (
                          <article
                            key={item.domain}
                            className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#0D0D0D]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onAnalyze(item)}
                                  className="truncate font-[family-name:var(--font-display)] text-lg font-bold text-black hover:underline hover:decoration-[#E3FF00] hover:decoration-2 dark:text-white dark:hover:text-[#E3FF00] dark:hover:no-underline"
                                >
                                  {item.name}
                                  <span className="font-medium text-neutral-400 dark:text-neutral-500">
                                    {item.tld}
                                  </span>
                                </button>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                                  <span
                                    className={`inline-flex rounded border px-1.5 py-0.5 font-medium ${avail.className}`}
                                  >
                                    {avail.label}
                                  </span>
                                  <span>{item.style}</span>
                                  <span className="font-mono tabular-nums">
                                    Brand {item.brandabilityScore} · SEO {item.seoScore}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => onRemove(item.domain)}
                                aria-label={`Remove ${item.domain}`}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-neutral-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {/* Stage Switcher */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="mr-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                                Stage:
                              </span>
                              {REVIEW_STAGES.map((targetStage) => {
                                const isCurrent = (item.stage ?? 'Saved') === targetStage;
                                return (
                                  <button
                                    key={targetStage}
                                    type="button"
                                    onClick={() =>
                                      onUpdateReview(item.domain, { stage: targetStage })
                                    }
                                    aria-pressed={isCurrent}
                                    className={`h-6 rounded border px-2 text-[11px] font-semibold transition-colors ${
                                      isCurrent
                                        ? STAGE_STYLES[targetStage]
                                        : 'border-neutral-200 text-neutral-500 hover:border-black hover:text-black dark:border-[#2E2E2E] dark:text-neutral-400 dark:hover:border-[#E3FF00] dark:hover:text-white'
                                    }`}
                                  >
                                    {targetStage}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Inline Notes */}
                            <textarea
                              rows={2}
                              value={item.notes ?? ''}
                              onChange={(e) =>
                                onUpdateReview(item.domain, { note: e.target.value })
                              }
                              placeholder="Add review notes (pricing, trademark check, partner feedback)..."
                              aria-label={`Notes for ${item.domain}`}
                              className="min-h-[64px] max-h-[260px] w-full resize-y rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-black placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none dark:border-[#262626] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
                            />

                            {/* Actions */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-2.5 text-xs dark:border-[#1F1F1F]">
                              <div className="flex items-center gap-3">
                                <a
                                  href={urls.namecheap}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-black hover:underline dark:text-[#E3FF00]"
                                >
                                  <span>Namecheap</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                                <a
                                  href={urls.godaddy}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-neutral-500 hover:text-black hover:underline dark:text-neutral-400 dark:hover:text-white"
                                >
                                  GoDaddy
                                </a>
                                <a
                                  href={urls.whois}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-neutral-500 hover:text-black hover:underline dark:text-neutral-400 dark:hover:text-white"
                                >
                                  Whois
                                </a>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onAnalyze(item)}
                                  className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-[11px] font-medium text-black hover:border-black hover:bg-[#E3FF00] dark:border-[#2E2E2E] dark:bg-[#181818] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                                >
                                  <Sparkles className="h-3 w-3" />
                                  <span>Analyze</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onGenerateVariations(item)}
                                  disabled={isVarLoading}
                                  title="Find variations"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-black disabled:opacity-50 dark:text-neutral-400 dark:hover:bg-[#222222] dark:hover:text-[#E3FF00]"
                                >
                                  {isVarLoading ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <GitBranch className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(item.domain, item.domain)}
                                  title="Copy domain"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-black dark:text-neutral-400 dark:hover:bg-[#222222] dark:hover:text-[#E3FF00]"
                                >
                                  {copiedKey === item.domain ? (
                                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
