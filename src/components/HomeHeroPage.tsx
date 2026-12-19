import { useState } from 'react';
import {
  ArrowRight,
  BadgeDollarSign,
  Globe,
  Layers,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { WorkspaceTab } from './Header.tsx';

interface HomeHeroPageProps {
  onNavigate: (tab: WorkspaceTab) => void;
  onGenerateFromHome: (keyword: string) => void;
  onCheckDomainFromHome: (query: string) => void;
  onOpenBulkMode: () => void;
}

export function HomeHeroPage({
  onNavigate,
  onGenerateFromHome,
  onCheckDomainFromHome,
  onOpenBulkMode,
}: HomeHeroPageProps) {
  const [heroMode, setHeroMode] = useState<'generate' | 'check'>('generate');
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (heroMode === 'check') {
      if (!trimmed) {
        onNavigate('checker');
        return;
      }
      onCheckDomainFromHome(trimmed);
      return;
    }

    if (!trimmed) {
      onNavigate('description');
      return;
    }
    onGenerateFromHome(trimmed);
  };

  return (
    <section
      className="relative flex min-h-[calc(100svh-144px)] w-full flex-col items-center justify-center overflow-hidden bg-white px-4 py-10 text-neutral-950 transition-colors sm:min-h-[calc(100vh-100px)] sm:px-6 sm:py-16 lg:px-8 dark:bg-black dark:text-white"
      aria-label="Alfa Name Home"
    >
      {/* Atmospheric black-to-lime radial aura (dark mode only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(58% 64% at 50% 40%, rgba(227, 255, 0, 0.24) 0%, rgba(124, 145, 0, 0.16) 36%, rgba(18, 20, 4, 0.92) 70%, #000000 100%)',
        }}
      />
      {/* Subtle architectural dark framing vignettes (dark mode only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(30% 72% at 14% 58%, rgba(0,0,0,0.9) 0%, transparent 100%), radial-gradient(32% 78% at 88% 54%, rgba(0,0,0,0.94) 0%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-32 bg-gradient-to-t from-black to-transparent dark:block"
      />

      {/* Centered Hero Content */}
      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center text-center">
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-balance text-neutral-950 sm:text-5xl lg:text-[56px] lg:leading-[1.08] dark:text-white">
          Name your next{' '}
          <span className="inline-block rounded-lg bg-[#E3FF00] px-2.5 py-0.5 text-black dark:bg-transparent dark:p-0 dark:text-[#E3FF00]">
            brand
          </span>
        </h1>
        <p className="mt-3 text-sm font-medium text-neutral-600 sm:text-base dark:text-neutral-300">
          Live availability checks, instant brandability scoring
        </p>

        {/* Segmented Mode Toggle (Generate / Check Domain) */}
        <div
          role="tablist"
          aria-label="Search action"
          className="mt-6 inline-flex items-center rounded-full border border-neutral-300 bg-white/90 p-1 shadow-xs backdrop-blur-md sm:mt-8 dark:border-white/15 dark:bg-white/8"
        >
          <button
            type="button"
            role="tab"
            aria-selected={heroMode === 'generate'}
            onClick={() => setHeroMode('generate')}
            className={`h-9 rounded-full px-4 text-xs font-semibold transition-colors sm:h-8 ${
              heroMode === 'generate'
                ? 'bg-[#E3FF00] text-black shadow-xs'
                : 'text-neutral-600 hover:text-black dark:text-white/80 dark:hover:text-white'
            }`}
          >
            Generate
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={heroMode === 'check'}
            onClick={() => setHeroMode('check')}
            className={`h-9 rounded-full px-4 text-xs font-semibold transition-colors sm:h-8 ${
              heroMode === 'check'
                ? 'bg-[#E3FF00] text-black shadow-xs'
                : 'text-neutral-600 hover:text-black dark:text-white/80 dark:hover:text-white'
            }`}
          >
            Check Domain
          </button>
        </div>

        {/* Main Search Pill */}
        <form
          onSubmit={handleSubmit}
          className="mt-4 flex w-full max-w-[680px] items-center gap-1.5 rounded-full border border-neutral-300 bg-white p-1.5 pl-3.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.14)] backdrop-blur-xl transition-colors focus-within:border-black sm:mt-5 sm:gap-2 sm:pl-5 dark:border-white/20 dark:bg-[#0E0E0E]/90 dark:shadow-[0_24px_80px_-20px_rgba(0,0,0,0.9)] dark:focus-within:border-[#E3FF00]/65"
        >
          <Search className="h-4 w-4 shrink-0 text-neutral-400 dark:text-white/55" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              heroMode === 'generate'
                ? 'Describe your business idea...'
                : 'Enter domain (e.g. mintflow.com)...'
            }
            aria-label={
              heroMode === 'generate'
                ? 'Describe your business idea to generate domain names'
                : 'Enter a domain name to check availability'
            }
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-neutral-950 placeholder:text-neutral-400 focus:outline-none sm:text-sm dark:text-white dark:placeholder:text-white/45"
          />

          <button
            type="button"
            onClick={onOpenBulkMode}
            className="hidden h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-black sm:inline-flex dark:text-white/85 dark:hover:bg-white/10 dark:hover:text-[#E3FF00]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Bulk Mode</span>
          </button>

          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#E3FF00] px-4 text-xs font-bold text-black shadow-xs transition-colors hover:bg-[#d2ec00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black sm:px-6 dark:focus-visible:outline-[#E3FF00]"
          >
            Search
          </button>
        </form>

        {/* Dedicated Generator Quick Pills */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('description')}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-black hover:bg-neutral-100 sm:h-9 sm:gap-2 sm:px-4 dark:border-white/15 dark:bg-[#101010]/85 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
          >
            <Sparkles className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
            <span>Description</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('two-words')}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E3FF00] px-3.5 text-xs font-bold text-black shadow-xs transition-colors hover:bg-[#d2ec00] sm:h-9 sm:gap-2 sm:px-4"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Two Words</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('geo')}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-black hover:bg-neutral-100 sm:h-9 sm:gap-2 sm:px-4 dark:border-white/15 dark:bg-[#101010]/85 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
          >
            <MapPin className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
            <span>Geo Domains</span>
          </button>

          <button
            type="button"
            onClick={onOpenBulkMode}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-black hover:bg-neutral-100 sm:hidden dark:border-white/15 dark:bg-[#101010]/85 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
          >
            <Globe className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
            <span>Bulk Check</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('appraisal')}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-black hover:bg-neutral-100 sm:h-9 sm:gap-2 sm:px-4 dark:border-white/15 dark:bg-[#101010]/85 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
          >
            <BadgeDollarSign className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
            <span>Appraisal</span>
          </button>
        </div>

        {/* Bottom Feature Card */}
        <div className="mt-10 flex w-full max-w-[680px] flex-col items-stretch overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left shadow-sm backdrop-blur-xl sm:flex-row sm:items-center dark:border-white/12 dark:bg-[#0D0D0D]/88 dark:shadow-2xl">
          <div className="flex items-center justify-center gap-3 border-b border-neutral-200 bg-neutral-50 px-6 py-5 sm:w-[196px] sm:shrink-0 sm:border-b-0 sm:border-r dark:border-white/10 dark:bg-white/[0.03]">
            <span className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight text-neutral-800 dark:text-white/70">
              Aa
            </span>
            <div className="flex items-center -space-x-2" aria-hidden="true">
              <span className="h-9 w-5 rounded-md bg-neutral-900 dark:bg-[#2A2E0B]/90" />
              <span className="h-10 w-5 rounded-md bg-[#98AD00] dark:bg-[#7D8C00]/85" />
              <span className="h-9 w-5 rounded-md border border-black/15 bg-[#E3FF00] dark:border-0 dark:bg-[#E3FF00]/90" />
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
                Dedicated Studios
              </p>
              <h2 className="mt-0.5 font-[family-name:var(--font-display)] text-sm font-semibold text-black dark:text-[#E3FF00]">
                Explore Geo &amp; Bulk Tools
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                Focused workspaces for local geo domains, two-word blends, and RDAP bulk checks.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('geo')}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-neutral-100 px-3.5 text-xs font-semibold text-black transition-colors hover:border-black hover:bg-[#E3FF00] sm:h-9 dark:border-white/15 dark:bg-white/8 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Open Geo</span>
              <ArrowRight className="h-3 w-3 opacity-75" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
