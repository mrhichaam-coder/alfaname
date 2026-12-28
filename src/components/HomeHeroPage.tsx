import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeDollarSign,
  ChevronRight,
  Globe,
  Layers,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type { WorkspaceTab } from './Header.tsx';
import { FOR_SALE_DOMAINS } from './ForSaleBanner.tsx';
import { TurnstileWidget } from './TurnstileWidget.tsx';
import { NewYear2027Motion } from './NewYear2027Motion.tsx';

interface HomeHeroPageProps {
  theme: 'light' | 'dark';
  onNavigate: (tab: WorkspaceTab) => void;
  onGenerateFromHome: (keyword: string) => void;
  onCheckDomainFromHome: (query: string) => void;
  onOpenBulkMode: () => void;
  turnstileToken: string | null;
  turnstileError: string | null;
  turnstileResetKey: number;
  onTurnstileSuccess: (token: string) => void;
  onTurnstileExpire: () => void;
  onTurnstileError: (message: string) => void;
}

type StudioShowcaseId = 'two-words' | 'geo' | 'checker' | 'appraisal';

const FOR_SALE_FORMULA_MAP: Record<string, [string, string]> = {
  'aicompatible.com': ['ai', 'compatible'],
  'roboticblend.com': ['robotic', 'blend'],
  'coldrealty.com': ['cold', 'realty'],
  'roboteffect.com': ['robot', 'effect'],
  'liteearn.com': ['lite', 'earn'],
  'scantoon.com': ['scan', 'toon'],
  'acceptgame.com': ['accept', 'game'],
  'savereview.com': ['save', 'review'],
  'mousehost.com': ['mouse', 'host'],
  'bestsymbol.com': ['best', 'symbol'],
  'catchmachine.com': ['catch', 'machine'],
  'geniusmirror.com': ['genius', 'mirror'],
  'instantdebt.com': ['instant', 'debt'],
  'bankingenergy.com': ['banking', 'energy'],
  'airesolving.com': ['ai', 'resolving'],
  'trendwomen.com': ['trend', 'women'],
  'catchdiet.com': ['catch', 'diet'],
  'trendcopy.com': ['trend', 'copy'],
  'vitalvehicle.com': ['vital', 'vehicle'],
  'datingmoment.com': ['dating', 'moment'],
  'validhosting.com': ['valid', 'hosting'],
  'healthanalytica.com': ['health', 'analytica'],
  'innovatemagazine.com': ['innovate', 'magazine'],
  'objectknowledge.com': ['object', 'knowledge'],
  'performregistry.com': ['perform', 'registry'],
  'toptecnology.com': ['top', 'tecnology'],
  'robotics.tax': ['robotics', 'tax'],
  'rvsz.com': ['4-letter', 'brand'],
  'tloq.com': ['4-letter', 'brand'],
  'hsx.net': ['3-letter', 'brand'],
  'izvd.com': ['4-letter', 'brand'],
  'iwxb.com': ['4-letter', 'brand'],
  'zqgu.com': ['4-letter', 'brand'],
  'mofle.com': ['5-letter', 'brand'],
  'hetof.com': ['5-letter', 'brand'],
  'tohod.com': ['5-letter', 'brand'],
  'supato.com': ['6-letter', 'brand'],
};

const FOR_SALE_SPECIMENS = FOR_SALE_DOMAINS.map((domain) => {
  const lower = domain.toLowerCase();
  const dotIdx = lower.lastIndexOf('.');
  const name = dotIdx > 0 ? domain.slice(0, dotIdx) : domain;
  const tld = dotIdx > 0 ? domain.slice(dotIdx).toLowerCase() : '.com';
  const [formulaLeft, formulaRight] = FOR_SALE_FORMULA_MAP[lower] ?? [
    `${name.length}-letter`,
    'brand',
  ];
  return {
    domain,
    href: `https://${lower}`,
    name: name.toLowerCase(),
    tld,
    formulaLeft,
    formulaRight,
    isCompound: formulaRight !== 'brand',
  };
}).sort((a, b) => Number(b.isCompound) - Number(a.isCompound));

const ALFA_STUDIO_SHOWCASES: Array<{
  id: StudioShowcaseId;
  tabLabel: string;
  ctaLabel: string;
  title: string;
  description: string;
  formulaLeft: string;
  formulaRight: string;
  previewDomain: string;
  previewTld: string;
}> = [
  {
    id: 'two-words',
    tabLabel: 'Compound',
    ctaLabel: 'Open Compound',
    title: 'Two-Word Brand Combinator',
    description:
      'Pair prefixes, suffixes, topics, and custom wordlists across Part 1 and Part 2 to generate 100+ compound names.',
    formulaLeft: FOR_SALE_SPECIMENS[0]?.formulaLeft ?? 'ai',
    formulaRight: FOR_SALE_SPECIMENS[0]?.formulaRight ?? 'compatible',
    previewDomain: FOR_SALE_SPECIMENS[0]?.name ?? 'aicompatible',
    previewTld: FOR_SALE_SPECIMENS[0]?.tld ?? '.com',
  },
  {
    id: 'geo',
    tabLabel: 'Geo',
    ctaLabel: 'Open Geo',
    title: 'Local Geo Domain Studio',
    description:
      'Combine cities, regions, and neighborhoods with niche trades and local services, checked live via RDAP.',
    formulaLeft: 'austin',
    formulaRight: 'solar',
    previewDomain: 'austinsolar',
    previewTld: '.com',
  },
  {
    id: 'checker',
    tabLabel: 'Bulk',
    ctaLabel: 'Open Bulk',
    title: 'RDAP Bulk Availability',
    description:
      'Paste or import domain batches and inspect live registry availability, WHOIS signals, and clean export rows.',
    formulaLeft: 'rdap',
    formulaRight: 'batch',
    previewDomain: 'alfaname',
    previewTld: '.io',
  },
  {
    id: 'appraisal',
    tabLabel: 'Appraisal',
    ctaLabel: 'Open Appraisal',
    title: 'Brand Value Appraisal',
    description:
      'Evaluate memorability, syllable cadence, commercial extension strength, and estimated domain market fit.',
    formulaLeft: 'short',
    formulaRight: 'brand',
    previewDomain: 'alfacraft',
    previewTld: '.com',
  },
];

export function HomeHeroPage({
  theme,
  onNavigate,
  onGenerateFromHome,
  onCheckDomainFromHome,
  onOpenBulkMode,
  turnstileToken,
  turnstileError,
  turnstileResetKey,
  onTurnstileSuccess,
  onTurnstileExpire,
  onTurnstileError,
}: HomeHeroPageProps) {
  const [heroMode, setHeroMode] = useState<'generate' | 'check'>('generate');
  const [query, setQuery] = useState('');
  const [activeStudio, setActiveStudio] = useState<StudioShowcaseId>('two-words');
  const [forSaleIndex, setForSaleIndex] = useState(0);
  const [isSpecimenPaused, setIsSpecimenPaused] = useState(false);
  const [celebrationBurst, setCelebrationBurst] = useState(0);

  useEffect(() => {
    if (activeStudio !== 'two-words' || isSpecimenPaused || FOR_SALE_SPECIMENS.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setForSaleIndex((prev) => (prev + 1) % FOR_SALE_SPECIMENS.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [activeStudio, isSpecimenPaused]);

  const currentStudio =
    ALFA_STUDIO_SHOWCASES.find((studio) => studio.id === activeStudio) ?? ALFA_STUDIO_SHOWCASES[0];
  const activeForSale = FOR_SALE_SPECIMENS[forSaleIndex] ?? FOR_SALE_SPECIMENS[0];
  const showingForSale = activeStudio === 'two-words' && Boolean(activeForSale);

  const handleOpenStudio = (studioId: StudioShowcaseId) => {
    if (studioId === 'checker') {
      onOpenBulkMode();
      return;
    }
    onNavigate(studioId);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      onNavigate(heroMode === 'check' ? 'checker' : 'description');
      return;
    }
    if (!turnstileToken) {
      onTurnstileError(
        heroMode === 'check'
          ? 'Please complete the verification check before checking domains.'
          : 'Please complete the verification check before generating domains.',
      );
      return;
    }
    if (heroMode === 'check') {
      onCheckDomainFromHome(trimmed);
      return;
    }
    onGenerateFromHome(trimmed);
  };

  return (
    <section
      className="relative flex min-h-[calc(100svh-108px)] w-full flex-col items-center justify-center overflow-hidden bg-white px-4 py-10 text-neutral-950 transition-colors sm:min-h-[calc(100vh-60px)] sm:px-6 sm:py-16 lg:px-8 dark:bg-black dark:text-white"
      aria-label="Alfa Name Home"
    >
      {/* Atmospheric black-to-lime radial aura (dark mode only) */}
      <div
        aria-hidden="true"
        className="nf-2027-aura pointer-events-none absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(58% 64% at 50% 38%, rgba(227, 255, 0, 0.24) 0%, rgba(245, 197, 66, 0.1) 28%, rgba(124, 145, 0, 0.14) 44%, rgba(18, 20, 4, 0.92) 72%, #000000 100%)',
        }}
      />
      {/* Subtle warm champagne & lime glow (light mode only) */}
      <div
        aria-hidden="true"
        className="nf-2027-aura pointer-events-none absolute inset-0 dark:hidden"
        style={{
          background:
            'radial-gradient(48% 52% at 50% 32%, rgba(227, 255, 0, 0.16) 0%, rgba(245, 197, 66, 0.08) 38%, transparent 74%)',
        }}
      />
      {/* New Year 2027 Fireworks & Ambient Celebration Canvas */}
      <NewYear2027Motion theme={theme} burstTrigger={celebrationBurst} />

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
        {/* Clean Unboxed Welcome 2027 Kicker & Interactive Replay */}
        <div
          className="nf-2027-rise mb-4 flex flex-col items-center gap-1.5"
          style={{ animationDelay: '40ms' }}
        >
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-300">
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="nf-2027-star h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-[#E3FF00]"
            >
              <path
                d="M8 1v14M1 8h14M3.2 3.2l9.6 9.6M12.8 3.2l-9.6 9.6"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-[family-name:var(--font-display)] font-semibold tracking-tight text-neutral-900 dark:text-white">
              Welcome <span className="tabular-nums text-neutral-950 underline decoration-[#D8F200] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">2027</span>
            </span>
            <span aria-hidden="true" className="text-neutral-300 dark:text-white/25">
              ·
            </span>
            <button
              type="button"
              onClick={() => setCelebrationBurst((count) => count + 1)}
              className="whitespace-nowrap shrink-0 text-xs font-medium text-neutral-600 underline decoration-neutral-300 underline-offset-4 transition-colors hover:text-neutral-950 hover:decoration-[#D8F200] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-neutral-300 dark:decoration-white/25 dark:hover:text-[#E3FF00] dark:hover:decoration-[#E3FF00] dark:focus-visible:outline-[#E3FF00]"
            >
              Launch fireworks
            </button>
          </div>
          <div
            aria-hidden="true"
            className="nf-2027-shimmer-bar h-px w-36 bg-neutral-200 dark:bg-white/15"
          />
        </div>

        <h1
          className="nf-2027-rise font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-balance text-neutral-950 sm:text-5xl lg:text-[56px] lg:leading-[1.08] dark:text-white"
          style={{ animationDelay: '100ms' }}
        >
          Name your next{' '}
          <span className="inline-block rounded-lg bg-[#E3FF00] px-2.5 py-0.5 text-black dark:bg-transparent dark:p-0 dark:text-[#E3FF00]">
            brand
          </span>
        </h1>
        <p
          className="nf-2027-rise mt-3 text-sm font-medium text-neutral-600 sm:text-base dark:text-neutral-300"
          style={{ animationDelay: '160ms' }}
        >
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
            className={`h-9 whitespace-nowrap shrink-0 rounded-full px-4 text-xs font-semibold transition-colors sm:h-8 ${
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
            className={`h-9 whitespace-nowrap shrink-0 rounded-full px-4 text-xs font-semibold transition-colors sm:h-8 ${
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
            className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-black sm:inline-flex dark:text-white/85 dark:hover:bg-white/10 dark:hover:text-[#E3FF00]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Bulk Mode</span>
          </button>

          <button
            type="submit"
            disabled={query.trim().length > 0 && !turnstileToken}
            title={
              query.trim().length > 0 && !turnstileToken
                ? 'Complete the verification check below first'
                : undefined
            }
            className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#E3FF00] px-4 text-xs font-bold text-black shadow-xs transition-colors hover:bg-[#d2ec00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-55 sm:px-6 dark:focus-visible:outline-[#E3FF00]"
          >
            Search
          </button>
        </form>

        {/* Cloudflare Turnstile (Home Page Only — Required for Generate & Check Domain) */}
        <TurnstileWidget
          theme={theme}
          onSuccess={onTurnstileSuccess}
          onExpire={onTurnstileExpire}
          onError={onTurnstileError}
          resetKey={turnstileResetKey}
          error={turnstileError}
          className="mt-4 w-full max-w-[360px] space-y-2"
        />

        {/* Dedicated Generator Quick Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('description')}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-black hover:bg-neutral-100 sm:h-9 sm:gap-2 sm:px-4 dark:border-white/15 dark:bg-[#101010]/85 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
          >
            <Sparkles className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
            <span>Description</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('two-words')}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#E3FF00] px-3.5 text-xs font-bold text-black shadow-xs transition-colors hover:bg-[#d2ec00] sm:h-9 sm:gap-2 sm:px-4"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Two Words</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('geo')}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-black hover:bg-neutral-100 sm:h-9 sm:gap-2 sm:px-4 dark:border-white/15 dark:bg-[#101010]/85 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
          >
            <MapPin className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
            <span>Geo Domains</span>
          </button>

          <button
            type="button"
            onClick={onOpenBulkMode}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-black hover:bg-neutral-100 sm:hidden dark:border-white/15 dark:bg-[#101010]/85 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
          >
            <Globe className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
            <span>Bulk Check</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('appraisal')}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-black hover:bg-neutral-100 sm:h-9 sm:gap-2 sm:px-4 dark:border-white/15 dark:bg-[#101010]/85 dark:text-white dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
          >
            <BadgeDollarSign className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
            <span>Appraisal</span>
          </button>
        </div>

        {/* Alfa Name Exclusive Studio Showcase */}
        <div className="mt-10 grid w-full max-w-[680px] overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left shadow-sm backdrop-blur-xl sm:grid-cols-[224px_1fr] dark:border-white/12 dark:bg-[#0D0D0D]/90 dark:shadow-2xl">
          {/* Alfa Name Brand Prism & Live Synthesis Specimen */}
          <div className="relative flex flex-col justify-between gap-4 overflow-hidden border-b border-neutral-200 bg-neutral-50/90 p-5 sm:border-b-0 sm:border-r dark:border-white/10 dark:bg-[#080808]">
            {/* Bespoke Alfa Apex Geometry Backdrop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 148"
              fill="none"
              className="pointer-events-none absolute inset-0 h-full w-full text-neutral-950 dark:text-white"
            >
              <path
                d="M28 148 L96 18 L164 148"
                stroke="currentColor"
                strokeOpacity="0.06"
                strokeWidth="1.25"
              />
              <path
                d="M96 18 L178 148"
                stroke="#C2DC00"
                strokeOpacity="0.32"
                strokeWidth="1.5"
              />
              <circle
                cx="132"
                cy="76"
                r="13"
                stroke="currentColor"
                strokeOpacity="0.08"
                strokeWidth="1.25"
              />
              <path
                d="M96 8 V28 M86 18 H106 M89 11 L103 25 M103 11 L89 25"
                stroke="#C2DC00"
                strokeOpacity="0.45"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>

            <div className="relative z-10 flex items-center gap-2.5">
              <img
                src="/assets/alfaname-icon-black.png"
                alt="Alfa Name emblem"
                className="block h-7 w-7 shrink-0 object-contain dark:hidden"
              />
              <img
                src="/assets/alfaname-icon-white.png"
                alt="Alfa Name emblem"
                className="hidden h-7 w-7 shrink-0 object-contain dark:block"
              />
              <div className="min-w-0">
                <span className="block font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-neutral-950 dark:text-white">
                  Alfa<span className="dark:text-[#E3FF00]">Name</span>
                </span>
                <span className="block text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Signature Studio
                </span>
              </div>
            </div>

            <div
              className="relative z-10 border-t border-neutral-200/80 pt-3 dark:border-white/10"
              onMouseEnter={() => setIsSpecimenPaused(true)}
              onMouseLeave={() => setIsSpecimenPaused(false)}
              onFocus={() => setIsSpecimenPaused(true)}
              onBlur={() => setIsSpecimenPaused(false)}
            >
              <div className="flex items-center justify-between gap-2 font-[family-name:var(--font-mono)] text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate">
                    {showingForSale ? activeForSale.formulaLeft : currentStudio.formulaLeft}
                  </span>
                  <span aria-hidden="true">+</span>
                  <span className="truncate">
                    {showingForSale ? activeForSale.formulaRight : currentStudio.formulaRight}
                  </span>
                </div>
                {showingForSale && (
                  <button
                    type="button"
                    onClick={() =>
                      setForSaleIndex((prev) => (prev + 1) % FOR_SALE_SPECIMENS.length)
                    }
                    aria-label="Show next domain for sale"
                    title="Next domain for sale"
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-neutral-200 bg-white/80 text-neutral-600 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </button>
                )}
              </div>

              {showingForSale ? (
                <>
                  <a
                    href={activeForSale.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Buy ${activeForSale.domain}`}
                    className={`group mt-1 inline-flex max-w-full items-baseline gap-1 font-[family-name:var(--font-mono)] font-semibold tracking-tight text-neutral-950 tabular-nums transition-colors hover:text-black dark:text-white dark:hover:text-[#E3FF00] ${
                      activeForSale.domain.length > 16 ? 'text-[13px]' : 'text-[15px]'
                    }`}
                  >
                    <span className="truncate">
                      {activeForSale.name}
                      <span className="text-neutral-950 underline decoration-[#D8F200] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                        {activeForSale.tld}
                      </span>
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 self-center text-neutral-400 transition-colors group-hover:text-black dark:text-white/40 dark:group-hover:text-[#E3FF00]" />
                  </a>
                  <div className="mt-1 flex items-center justify-between text-[10px] font-medium text-neutral-500 dark:text-neutral-400">
                    <span className="uppercase tracking-wider text-neutral-700 dark:text-[#E3FF00]/90">
                      For Sale
                    </span>
                    <span className="tabular-nums">
                      {forSaleIndex + 1} / {FOR_SALE_SPECIMENS.length}
                    </span>
                  </div>
                </>
              ) : (
                <div className="mt-1 flex items-baseline font-[family-name:var(--font-mono)] text-base font-semibold tracking-tight text-neutral-950 tabular-nums dark:text-white">
                  <span>{currentStudio.previewDomain}</span>
                  <span className="text-neutral-950 underline decoration-[#D8F200] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                    {currentStudio.previewTld}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Alfa Name Workspace Switcher */}
          <div className="flex flex-col justify-between gap-4 p-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                <span>Alfa Name Studios</span>
                <span aria-hidden="true">·</span>
                <span>4 tools</span>
              </div>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-base font-semibold tracking-tight text-neutral-950 dark:text-[#E3FF00]">
                {currentStudio.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {currentStudio.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div
                role="tablist"
                aria-label="Alfa Name studios"
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-100/90 p-1 dark:border-white/10 dark:bg-white/[0.04]"
              >
                {ALFA_STUDIO_SHOWCASES.map((studio) => {
                  const isSelected = studio.id === activeStudio;
                  return (
                    <button
                      key={studio.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveStudio(studio.id)}
                      className={`h-10 shrink-0 whitespace-nowrap rounded-md px-2.5 text-xs font-semibold transition-colors sm:h-8 ${
                        isSelected
                          ? 'bg-neutral-950 text-white shadow-xs dark:bg-[#E3FF00] dark:text-black'
                          : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white'
                      }`}
                    >
                      {studio.tabLabel}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => handleOpenStudio(currentStudio.id)}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-neutral-100 px-4 text-xs font-semibold text-neutral-950 transition-colors hover:border-black hover:bg-[#E3FF00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black sm:h-9 sm:px-3.5 dark:border-white/15 dark:bg-white/8 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black dark:focus-visible:outline-[#E3FF00]"
              >
                <span>{currentStudio.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-80" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
