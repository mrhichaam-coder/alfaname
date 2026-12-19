import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildRegistrarUrls,
  escapeCsvCell,
  type DomainIdea,
  type ShortlistItem,
} from '../../shared/domainTypes.ts';

interface ShortlistDrawerProps {
  open: boolean;
  items: ShortlistItem[];
  onClose: () => void;
  onRemove: (domain: string) => void;
  onClearAll: () => void;
  onAnalyze: (idea: DomainIdea) => void;
}

export function ShortlistDrawer({
  open,
  items,
  onClose,
  onRemove,
  onClearAll,
  onAnalyze,
}: ShortlistDrawerProps) {
  const [copiedAll, setCopiedAll] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopyAll = async () => {
    if (items.length === 0) return;
    const text = items.map((item) => item.domain).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadCsv = () => {
    if (items.length === 0) return;
    const headers = [
      'Domain',
      'Stage',
      'Root Name',
      'TLD',
      'Brandability Score',
      'SEO Score',
      'Style',
      'Tagline',
      'Rationale',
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
        item.tagline,
        item.rationale,
        item.availabilityStatus === 'Available'
          ? 'Available (RDAP)'
          : item.availabilityStatus === 'Likely Available'
            ? 'Likely Available (DNS)'
            : item.availabilityStatus === 'Taken'
              ? 'Taken'
              : item.availabilityStatus === 'Unknown'
                ? 'Unknown'
                : 'Check Availability',
        item.notes ?? '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `alfaname-shortlist-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortlist-drawer-title"
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-dvh w-full flex-col border-l border-neutral-200 bg-white shadow-2xl sm:max-w-md dark:border-[#262626] dark:bg-[#0A0A0A]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-[#262626]">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-black dark:text-[#E3FF00]" />
            <h2
              id="shortlist-drawer-title"
              className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white"
            >
              Shortlist
            </h2>
            <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
              {items.length} saved
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortlist drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-black sm:h-9 sm:w-9 dark:text-neutral-400 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Export Actions */}
        {items.length > 0 && (
          <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-5 py-3 dark:border-[#262626] dark:bg-[#111111]">
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-black transition-colors hover:border-black hover:bg-neutral-100 dark:border-[#2E2E2E] dark:bg-[#1A1A1A] dark:text-white dark:hover:border-[#E3FF00]"
            >
              {copiedAll ? (
                <>
                  <Check className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
                  <span>Copied all!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy All</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#E3FF00] px-3 text-xs font-semibold text-black transition-colors hover:bg-[#d2ec00]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CSV</span>
            </button>
          </div>
        )}

        {/* List */}
        <div className="nf-scroll flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-400 dark:border-[#262626] dark:bg-[#141414] dark:text-neutral-500">
                <Bookmark className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm font-medium text-black dark:text-white">
                Your shortlist is empty
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                Star any generated domain to keep it saved in this browser and export your top picks as CSV.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-100 dark:divide-[#1F1F1F]">
              {items.map((item) => {
                const urls = buildRegistrarUrls(item.domain);
                return (
                  <li
                    key={item.domain}
                    className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-neutral-50 dark:hover:bg-[#121212]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onAnalyze(item);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-[family-name:var(--font-display)] text-base font-bold text-black hover:underline hover:decoration-[#E3FF00] hover:decoration-2 dark:text-white dark:hover:text-[#E3FF00] dark:hover:no-underline">
                          {item.name}
                          <span className="font-medium text-neutral-400 dark:text-neutral-500">
                            {item.tld}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                          <span className="font-medium text-neutral-700 dark:text-neutral-300">
                            {item.stage ?? 'Saved'}
                          </span>{' '}
                          · {item.style} ·{' '}
                          <span className="font-mono tabular-nums">
                            {item.brandabilityScore}/100
                          </span>
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemove(item.domain)}
                        aria-label={`Remove ${item.domain}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                      {item.tagline}
                    </p>

                    <div className="flex items-center gap-3 pt-0.5 text-xs">
                      <a
                        href={urls.namecheap}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 hover:bg-[#E3FF00] dark:text-[#E3FF00] dark:no-underline dark:hover:underline"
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
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <a
                        href={urls.whois}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-neutral-500 hover:text-black hover:underline dark:text-neutral-400 dark:hover:text-white"
                      >
                        <span>Whois</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="flex items-center justify-between border-t border-neutral-200 px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5 dark:border-[#262626]">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              Saved locally in this browser
            </span>
            {confirmClear ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-md px-2 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#1A1A1A]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs font-medium text-neutral-500 transition-colors hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400"
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
