import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { SortOption } from '../../shared/domainTypes.ts';

export type ResultsViewMode = 'grid' | 'table';

interface ResultsToolbarProps {
  totalCount: number;
  filteredCount: number;
  checkedCount?: number;
  takenCount?: number;
  availableTlds: string[];
  availableStyles: string[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  tldFilter: string;
  onTldFilterChange: (tld: string) => void;
  styleFilter: string;
  onStyleFilterChange: (style: string) => void;
  minScore: number;
  onMinScoreChange: (score: number) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: ResultsViewMode;
  onViewModeChange: (mode: ResultsViewMode) => void;
  availableOnlyFilter: boolean;
  onAvailableOnlyFilterChange: (value: boolean) => void;
  onCopyAllDomains: () => Promise<boolean>;
  onExportCsv: () => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  onOpenMobileFilters?: () => void;
}

export function ResultsToolbar({
  totalCount,
  filteredCount,
  checkedCount = 0,
  takenCount = 0,
  availableTlds,
  availableStyles,
  searchQuery,
  onSearchChange,
  tldFilter,
  onTldFilterChange,
  styleFilter,
  onStyleFilterChange,
  minScore,
  onMinScoreChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  availableOnlyFilter,
  onAvailableOnlyFilterChange,
  onCopyAllDomains,
  onExportCsv,
  onResetFilters,
  hasActiveFilters,
  onOpenMobileFilters,
}: ResultsToolbarProps) {
  const [copiedAll, setCopiedAll] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopyAllClick = async () => {
    const ok = await onCopyAllDomains();
    if (ok) {
      setCopiedAll(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedAll(false), 1600);
    }
  };

  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-neutral-200 pb-5 dark:border-[#262626]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sm">
          <span className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
            Generated Domains
          </span>
          <span className="font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
            {filteredCount} of {totalCount} shown
            {checkedCount > 0 && ` · ${takenCount} taken hidden`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenMobileFilters && (
            <button
              type="button"
              onClick={onOpenMobileFilters}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#E3FF00] px-3 text-xs font-bold text-black transition-colors hover:bg-[#d2ec00] lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Edit Controls</span>
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex h-10 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-200/70 hover:text-black sm:h-8 dark:text-neutral-400 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}

          {/* Available Only toggle */}
          <button
            type="button"
            onClick={() => onAvailableOnlyFilterChange(!availableOnlyFilter)}
            aria-pressed={availableOnlyFilter}
            className={`inline-flex h-10 items-center whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors sm:h-9 ${
              availableOnlyFilter
                ? 'border-black bg-black text-[#E3FF00] dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                : 'border-neutral-300 bg-white text-neutral-700 hover:border-black dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-neutral-300 dark:hover:border-[#E3FF00]'
            }`}
          >
            Available Only
          </button>

          {/* Grid / Table Toggle */}
          <div
            role="group"
            aria-label="Results view mode"
            className="inline-flex h-10 items-center rounded-lg border border-neutral-300 bg-white p-0.5 sm:h-9 dark:border-[#2E2E2E] dark:bg-[#0D0D0D]"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              title="Card grid view"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors sm:h-7 sm:w-7 ${
                viewMode === 'grid'
                  ? 'bg-[#E3FF00] text-black'
                  : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              title="Compact table view"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors sm:h-7 sm:w-7 ${
                viewMode === 'table'
                  ? 'bg-[#E3FF00] text-black'
                  : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={filteredCount === 0}
            onClick={() => void handleCopyAllClick()}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-black transition-colors hover:border-black disabled:opacity-45 sm:h-9 dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:hover:border-[#E3FF00]"
          >
            {copiedAll ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                <span>Copied</span>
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
            disabled={filteredCount === 0}
            onClick={onExportCsv}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-black transition-colors hover:border-black disabled:opacity-45 sm:h-9 dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:hover:border-[#E3FF00]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <label htmlFor="nf-sort" className="sr-only">
            Sort domains
          </label>
          <select
            id="nf-sort"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-base font-medium text-black focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:focus:border-[#E3FF00]"
          >
            <option value="brandability">Sort: Brandability</option>
            <option value="shortest">Sort: Shortest</option>
            <option value="alphabetical">Sort: A–Z</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter current results..."
            aria-label="Filter results by keyword"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white pl-8 pr-3 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
          />
        </div>

        <select
          value={tldFilter}
          onChange={(e) => onTldFilterChange(e.target.value)}
          aria-label="Filter by TLD"
          className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-base text-black focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:focus:border-[#E3FF00]"
        >
          <option value="all">All TLDs</option>
          {availableTlds.map((tld) => (
            <option key={tld} value={tld}>
              {tld}
            </option>
          ))}
        </select>

        <select
          value={styleFilter}
          onChange={(e) => onStyleFilterChange(e.target.value)}
          aria-label="Filter by naming style"
          className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-base text-black focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#0D0D0D] dark:text-white dark:focus:border-[#E3FF00]"
        >
          <option value="all">All Naming Styles</option>
          {availableStyles.map((style) => (
            <option key={style} value={style}>
              {style}
            </option>
          ))}
        </select>

        <div className="flex h-9 items-center gap-3 rounded-lg border border-neutral-300 bg-white px-3 dark:border-[#2E2E2E] dark:bg-[#0D0D0D]">
          <label
            htmlFor="nf-min-score"
            className="whitespace-nowrap text-xs text-neutral-600 dark:text-neutral-400"
          >
            Min score
          </label>
          <input
            id="nf-min-score"
            type="range"
            min={0}
            max={95}
            step={5}
            value={minScore}
            onChange={(e) => onMinScoreChange(Number(e.target.value))}
            className="nf-slider flex-1"
          />
          <span className="w-7 text-right font-mono text-xs font-medium tabular-nums text-black dark:text-[#E3FF00]">
            {minScore}
          </span>
        </div>
      </div>
    </div>
  );
}
