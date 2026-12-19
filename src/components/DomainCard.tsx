import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  GitBranch,
  Loader2,
  Star,
} from 'lucide-react';
import { buildRegistrarUrls, type DomainIdea } from '../../shared/domainTypes.ts';

interface DomainCardProps {
  idea: DomainIdea;
  isShortlisted: boolean;
  isGeneratingVariations: boolean;
  onToggleShortlist: (idea: DomainIdea) => void;
  onAnalyze: (idea: DomainIdea) => void;
  onGenerateVariations: (idea: DomainIdea) => void;
  isVariation?: boolean;
}

function getScoreBarClass(score: number): string {
  if (score >= 82) return 'bg-black dark:bg-[#E3FF00]';
  if (score >= 65) return 'bg-neutral-600 dark:bg-[#E3FF00]/65';
  return 'bg-neutral-400 dark:bg-neutral-500';
}

export function DomainCard({
  idea,
  isShortlisted,
  isGeneratingVariations,
  onToggleShortlist,
  onAnalyze,
  onGenerateVariations,
  isVariation = false,
}: DomainCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const registrarUrls = buildRegistrarUrls(idea.domain);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(idea.domain);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <article
      className={`group relative flex min-h-[240px] flex-col justify-between rounded-xl border bg-white p-4 transition-colors duration-150 sm:min-h-[272px] sm:p-5 dark:bg-[#0D0D0D] ${
        isVariation
          ? 'border-black/50 hover:border-black dark:border-[#E3FF00]/50 dark:hover:border-[#E3FF00]'
          : 'border-neutral-200 hover:border-black dark:border-[#262626] dark:hover:border-[#E3FF00]/60'
      }`}
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onAnalyze(idea)}
            className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-[#E3FF00] rounded"
            title={`Inspect ${idea.domain} brandability analysis`}
          >
            <h3 className="truncate font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-black transition-colors group-hover:underline group-hover:decoration-[#E3FF00] group-hover:decoration-2 group-hover:underline-offset-4 dark:text-white dark:group-hover:text-[#E3FF00] dark:group-hover:no-underline">
              <span>{idea.name}</span>
              <span className="font-medium text-neutral-400 dark:text-neutral-500">
                {idea.tld}
              </span>
            </h3>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? `Copied ${idea.domain}` : `Copy ${idea.domain}`}
              title={copied ? 'Copied!' : 'Copy domain'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-black focus-visible:outline-2 focus-visible:outline-black sm:h-8 sm:w-8 dark:text-neutral-500 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00] dark:focus-visible:outline-[#E3FF00]"
            >
              {copied ? (
                <Check className="h-4 w-4 text-black dark:text-[#E3FF00]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleShortlist(idea)}
              aria-label={
                isShortlisted
                  ? `Remove ${idea.domain} from shortlist`
                  : `Save ${idea.domain} to shortlist`
              }
              aria-pressed={isShortlisted}
              title={isShortlisted ? 'Saved to shortlist' : 'Save to shortlist'}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-black sm:h-8 sm:w-8 dark:focus-visible:outline-[#E3FF00] ${
                isShortlisted
                  ? 'bg-[#E3FF00] text-black hover:bg-[#d2ec00]'
                  : 'text-neutral-400 hover:bg-neutral-100 hover:text-black dark:text-neutral-500 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]'
              }`}
            >
              <Star
                className="h-4 w-4"
                fill={isShortlisted ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        </div>

        {/* Quiet Unboxed Metadata */}
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
          <span>{idea.style}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{idea.name.length} chars</span>
          <span aria-hidden="true">·</span>
          {idea.availabilityStatus === 'Available' ? (
            <span className="font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 dark:text-[#E3FF00] dark:no-underline">
              {idea.availabilitySource === 'rdap' ? 'Available (RDAP)' : 'Available'}
            </span>
          ) : idea.availabilityStatus === 'Likely Available' ? (
            <span className="font-semibold text-neutral-800 dark:text-[#E3FF00]/85">
              {idea.availabilitySource === 'dns' ? 'Likely Available (DNS)' : 'Likely Available'}
            </span>
          ) : idea.availabilityStatus === 'Taken' ? (
            <span className="font-medium text-neutral-600 dark:text-neutral-400">Taken</span>
          ) : idea.availabilityStatus === 'Unknown' ? (
            <span className="font-medium text-amber-700 dark:text-amber-300">Unknown</span>
          ) : (
            <span>Check Availability</span>
          )}
        </p>

        {/* Tagline & Rationale */}
        <button
          type="button"
          onClick={() => onAnalyze(idea)}
          className="mt-3.5 block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-[#E3FF00] rounded"
        >
          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {idea.tagline}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            {idea.rationale}
          </p>
        </button>

        {/* Scores */}
        <div className="mt-5 grid grid-cols-2 gap-4">
          <div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">
                Brandability
              </span>
              <span className="font-mono font-semibold tabular-nums text-black dark:text-white">
                {idea.brandabilityScore}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-[#222222]">
              <div
                className={`h-full rounded-full ${getScoreBarClass(idea.brandabilityScore)}`}
                style={{ width: `${idea.brandabilityScore}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-neutral-500 dark:text-neutral-400">SEO fit</span>
              <span className="font-mono font-semibold tabular-nums text-black dark:text-white">
                {idea.seoScore}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-[#222222]">
              <div
                className={`h-full rounded-full ${getScoreBarClass(idea.seoScore)}`}
                style={{ width: `${idea.seoScore}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-5 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3.5 dark:border-[#1F1F1F]">
        {/* Check Availability Registrar Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`Register or verify ${idea.domain}`}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-md border border-neutral-300 bg-neutral-50 px-3 text-xs font-medium text-black transition-colors hover:border-black hover:bg-[#E3FF00] focus-visible:outline-2 focus-visible:outline-black sm:h-8 sm:px-2.5 dark:border-[#333333] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black dark:focus-visible:outline-[#E3FF00]"
          >
            <span>
              {idea.availabilityStatus === 'Available' ||
              idea.availabilityStatus === 'Likely Available'
                ? 'Register Domain'
                : 'Check Availability'}
            </span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label={`Registrars for ${idea.domain}`}
              className="absolute bottom-full left-0 z-20 mb-2 w-48 rounded-lg border border-neutral-300 bg-white p-1.5 shadow-lg dark:border-[#333333] dark:bg-[#111111]"
            >
              <p className="px-2.5 py-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                {idea.availabilityStatus === 'Available'
                  ? 'RDAP 404 — confirm & register'
                  : idea.availabilityStatus === 'Likely Available'
                    ? 'No DNS records — confirm live'
                    : 'Verify live DNS at registrar'}
              </p>
              <a
                href={registrarUrls.namecheap}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                aria-label={`Register or check ${idea.domain} on Namecheap`}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-black transition-colors hover:bg-[#E3FF00] dark:text-neutral-100 dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                <span>Namecheap</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
              <a
                href={registrarUrls.godaddy}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                aria-label={`Register or check ${idea.domain} on GoDaddy`}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-black transition-colors hover:bg-[#E3FF00] dark:text-neutral-100 dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                <span>GoDaddy</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
              <a
                href={registrarUrls.whois}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                aria-label={`Check Whois record for ${idea.domain}`}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-black transition-colors hover:bg-[#E3FF00] dark:text-neutral-100 dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                <span>Whois Lookup</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onGenerateVariations(idea)}
          disabled={isGeneratingVariations}
          aria-label={`Generate variations similar to ${idea.domain}`}
          className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold text-black transition-colors hover:bg-[#E3FF00] focus-visible:outline-2 focus-visible:outline-black disabled:opacity-60 sm:h-8 sm:px-2.5 dark:text-[#E3FF00] dark:hover:bg-[#E3FF00]/15 dark:focus-visible:outline-[#E3FF00]"
        >
          {isGeneratingVariations ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Finding...</span>
            </>
          ) : (
            <>
              <GitBranch className="h-3.5 w-3.5" />
              <span>More like this</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
