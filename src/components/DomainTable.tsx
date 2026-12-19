import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  GitBranch,
  Loader2,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  buildRegistrarUrls,
  type AvailabilityStatus,
  type DomainIdea,
} from '../../shared/domainTypes.ts';

interface DomainTableProps {
  items: DomainIdea[];
  shortlistedDomains: Set<string>;
  activeVariationDomain: string | null;
  onToggleShortlist: (idea: DomainIdea) => void;
  onAnalyze: (idea: DomainIdea) => void;
  onGenerateVariations: (idea: DomainIdea) => void;
}

export function getAvailabilityLabel(idea: Pick<DomainIdea, 'availabilityStatus' | 'availabilitySource'>): {
  label: string;
  className: string;
} {
  const status: AvailabilityStatus = idea.availabilityStatus;
  if (status === 'Available') {
    return {
      label: idea.availabilitySource === 'rdap' ? 'Available (RDAP)' : 'Available',
      className:
        'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-[#E3FF00]/45 dark:bg-[#E3FF00]/12 dark:text-[#E3FF00]',
    };
  }
  if (status === 'Likely Available') {
    return {
      label: idea.availabilitySource === 'dns' ? 'Likely Available (DNS)' : 'Likely Available',
      className:
        'border-lime-600/30 bg-lime-400/18 text-neutral-900 dark:border-[#E3FF00]/30 dark:bg-[#E3FF00]/8 dark:text-[#E3FF00]/90',
    };
  }
  if (status === 'Taken') {
    return {
      label: 'Taken',
      className:
        'border-neutral-300 bg-neutral-100 text-neutral-600 dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-neutral-400',
    };
  }
  if (status === 'Unknown') {
    return {
      label: 'Unknown',
      className:
        'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300',
    };
  }
  return {
    label: 'Check Availability',
    className:
      'border-neutral-300 bg-white text-neutral-700 dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-neutral-300',
  };
}

export function DomainTable({
  items,
  shortlistedDomains,
  activeVariationDomain,
  onToggleShortlist,
  onAnalyze,
  onGenerateVariations,
}: DomainTableProps) {
  const [copiedDomain, setCopiedDomain] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async (domain: string) => {
    try {
      await navigator.clipboard.writeText(domain);
      setCopiedDomain(domain);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedDomain(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <>
      {/* Mobile Stacked List */}
      <div className="space-y-3 md:hidden">
        {items.map((idea) => {
          const isShortlisted = shortlistedDomains.has(idea.domain);
          const isVarLoading = activeVariationDomain === idea.domain;
          const isCopied = copiedDomain === idea.domain;
          const badge = getAvailabilityLabel(idea);
          const registrar = buildRegistrarUrls(idea.domain);

          return (
            <article
              key={`m-${idea.domain}`}
              className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#0D0D0D]"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onAnalyze(idea)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                    {idea.name}
                    <span className="font-medium text-neutral-400 dark:text-neutral-500">
                      {idea.tld}
                    </span>
                  </p>
                  <p className="mt-0.5 truncate text-xs text-neutral-500 dark:text-neutral-400">
                    {idea.tagline}
                  </p>
                </button>

                <span
                  className={`inline-flex shrink-0 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                <span>{idea.style}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-black dark:text-[#E3FF00]">
                  Brand {idea.brandabilityScore}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  SEO {idea.seoScore}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3 dark:border-[#1F1F1F]">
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
                    onClick={() => onGenerateVariations(idea)}
                    disabled={isVarLoading}
                    aria-label={`Variations for ${idea.domain}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#222222]"
                  >
                    {isVarLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <GitBranch className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleShortlist(idea)}
                    aria-label={isShortlisted ? `Remove ${idea.domain}` : `Shortlist ${idea.domain}`}
                    aria-pressed={isShortlisted}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-md ${
                      isShortlisted
                        ? 'bg-[#E3FF00] text-black'
                        : 'text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#222222]'
                    }`}
                  >
                    <Star className="h-4 w-4" fill={isShortlisted ? 'currentColor' : 'none'} />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopy(idea.domain)}
                    aria-label={isCopied ? `Copied ${idea.domain}` : `Copy ${idea.domain}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#222222]"
                  >
                    {isCopied ? (
                      <Check className="h-4 w-4 text-emerald-600 dark:text-[#E3FF00]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>

                  <a
                    href={registrar.namecheap}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${idea.domain} at Namecheap`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#222222]"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-xl border border-neutral-200 bg-white md:block dark:border-[#262626] dark:bg-[#0D0D0D]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-400">
                <th className="px-4 py-3">Domain Name</th>
                <th className="px-3 py-3">TLD</th>
                <th className="px-3 py-3">Style</th>
                <th className="px-3 py-3 text-right">Brandability</th>
                <th className="px-3 py-3 text-right">SEO</th>
                <th className="px-3 py-3">Availability</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-[#1F1F1F]">
              {items.map((idea) => {
                const isShortlisted = shortlistedDomains.has(idea.domain);
                const isVarLoading = activeVariationDomain === idea.domain;
                const isCopied = copiedDomain === idea.domain;
                const badge = getAvailabilityLabel(idea);
                const registrar = buildRegistrarUrls(idea.domain);

                return (
                  <tr
                    key={idea.domain}
                    className="group transition-colors hover:bg-neutral-50 dark:hover:bg-[#141414]"
                  >
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onAnalyze(idea)}
                        className="max-w-[240px] truncate text-left font-[family-name:var(--font-display)] text-sm font-bold text-black hover:underline hover:decoration-[#E3FF00] hover:decoration-2 hover:underline-offset-4 dark:text-white dark:hover:text-[#E3FF00] dark:hover:no-underline"
                        title={`Analyze ${idea.domain}`}
                      >
                        {idea.name}
                        <span className="font-medium text-neutral-400 dark:text-neutral-500">
                          {idea.tld}
                        </span>
                      </button>
                      <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                        {idea.tagline}
                      </p>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-neutral-600 dark:text-neutral-300">
                      {idea.tld}
                    </td>
                    <td className="px-3 py-3 text-neutral-600 dark:text-neutral-400">
                      <span className="whitespace-nowrap">{idea.style}</span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="font-mono text-xs font-semibold tabular-nums text-black dark:text-[#E3FF00]">
                        {idea.brandabilityScore}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <span className="font-mono text-xs tabular-nums text-neutral-700 dark:text-neutral-300">
                        {idea.seoScore}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onAnalyze(idea)}
                          title="Deep Analysis"
                          aria-label={`Analyze ${idea.domain}`}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-[11px] font-medium text-black transition-colors hover:border-black hover:bg-[#E3FF00] dark:border-[#2E2E2E] dark:bg-[#181818] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Analyze</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onGenerateVariations(idea)}
                          disabled={isVarLoading}
                          title="Find variations"
                          aria-label={`Variations for ${idea.domain}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-black disabled:opacity-50 dark:text-neutral-400 dark:hover:bg-[#222222] dark:hover:text-[#E3FF00]"
                        >
                          {isVarLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <GitBranch className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleShortlist(idea)}
                          title={isShortlisted ? 'Remove from shortlist' : 'Save to shortlist'}
                          aria-label={isShortlisted ? `Remove ${idea.domain}` : `Shortlist ${idea.domain}`}
                          aria-pressed={isShortlisted}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                            isShortlisted
                              ? 'bg-[#E3FF00] text-black hover:bg-[#d2ec00]'
                              : 'text-neutral-500 hover:bg-neutral-200/70 hover:text-black dark:text-neutral-400 dark:hover:bg-[#222222] dark:hover:text-[#E3FF00]'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" fill={isShortlisted ? 'currentColor' : 'none'} />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopy(idea.domain)}
                          title={isCopied ? 'Copied!' : 'Copy domain'}
                          aria-label={isCopied ? `Copied ${idea.domain}` : `Copy ${idea.domain}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-black dark:text-neutral-400 dark:hover:bg-[#222222] dark:hover:text-[#E3FF00]"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <a
                          href={registrar.namecheap}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Check ${idea.domain} on Namecheap`}
                          aria-label={`Open ${idea.domain} at Namecheap`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-200/70 hover:text-black dark:text-neutral-400 dark:hover:bg-[#222222] dark:hover:text-[#E3FF00]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
