import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildNonJsonErrorMessage,
  readJsonSafely,
} from '../utils/safeJson.ts';
import {
  COMBINATION_LANGUAGES,
  GENERATE_COUNTS,
  GEO_CITIES,
  GEO_COUNTRIES,
  GEO_JOB_CATEGORIES,
  GEO_JOBS,
  GEO_JOBS_BY_CATEGORY,
  GEO_ORDERS,
  INDUSTRIES,
  NAMING_STYLES,
  NICHE_RELATED_WORDS,
  TLDS,
  TWO_WORD_ORDERS,
  TWO_WORD_POWER_WORDS,
  type CombinationLanguage,
  type GeoCountry,
  type GeoJobCategory,
} from '../../shared/domainTypes.ts';

export interface GeneratorFormState {
  mode: 'description' | 'two-word' | 'geo';
  keyword: string;
  industry: string;
  customIndustry: string;
  wordOne: string;
  wordOneNiche: string;
  wordOneCustomNiche: string;
  wordTwo: string;
  wordTwoNiche: string;
  wordTwoCustomNiche: string;
  wordOrder: (typeof TWO_WORD_ORDERS)[number];
  geoCities: string[];
  geoCustomCity: string;
  geoJobs: string[];
  geoCustomJob: string;
  geoNiches: string[];
  geoCustomNiche: string;
  geoOrder: (typeof GEO_ORDERS)[number];
  styles: (typeof NAMING_STYLES)[number][];
  tlds: (typeof TLDS)[number][];
  maxLength: number;
  count: (typeof GENERATE_COUNTS)[number];
  /** NameStation-style modifier controls */
  allowHyphens?: boolean;
  allowNumbers?: boolean;
  prefixWord?: string;
  suffixWord?: string;
  languages?: CombinationLanguage[];
}

interface ControlSidebarProps {
  form: GeneratorFormState;
  onChange: (next: GeneratorFormState) => void;
  onSubmit: () => void;
  onReset?: () => void;
  isGenerating: boolean;
  validationError: string | null;
  onCloseMobile?: () => void;
  isMobileOverlay?: boolean;
  lockedMode?: 'description' | 'two-word' | 'geo';
  isWidePanel?: boolean;
  onToggleWidePanel?: () => void;
}

const NAMESTATION_PRESETS: Array<{
  label: string;
  patch: Partial<GeneratorFormState>;
}> = [
  {
    label: 'Startup .com/.ai',
    patch: {
      mode: 'description',
      industry: 'SaaS / Tech',
      styles: ['Brandable/Abstract', 'Short & Punchy', 'Invented/Portmanteau'],
      tlds: ['.com', '.ai', '.io'],
      maxLength: 12,
    },
  },
  {
    label: 'Compound Brand',
    patch: {
      mode: 'two-word',
      wordOrder: 'Word 1 + Word 2',
      styles: ['Two-Word Compound', 'Prefix/Suffix'],
      tlds: ['.com', '.co'],
      maxLength: 16,
    },
  },
  {
    label: 'Local SEO Geo',
    patch: {
      mode: 'geo',
      geoOrder: 'City + Service',
      styles: ['Exact-Match SEO', 'Two-Word Compound'],
      tlds: ['.com'],
      maxLength: 20,
    },
  },
];

export function ControlSidebar({
  form,
  onChange,
  onSubmit,
  onReset,
  isGenerating,
  validationError,
  onCloseMobile,
  isMobileOverlay = false,
  lockedMode,
  isWidePanel = false,
  onToggleWidePanel,
}: ControlSidebarProps) {
  const [extraWordsBySlot, setExtraWordsBySlot] = useState<{
    wordOne: Record<string, string[]>;
    wordTwo: Record<string, string[]>;
  }>({ wordOne: {}, wordTwo: {} });
  const [loadingWordsSlot, setLoadingWordsSlot] = useState<
    'wordOne' | 'wordTwo' | null
  >(null);
  const [wordsError, setWordsError] = useState<string | null>(null);
  const [activeCountry, setActiveCountry] = useState<'All' | GeoCountry>('US');
  const [activeJobCategory, setActiveJobCategory] = useState<'All' | GeoJobCategory>(
    'Home Services & Trades',
  );
  const [geoFilter, setGeoFilter] = useState('');
  const [powerWordTarget, setPowerWordTarget] = useState<'wordOne' | 'wordTwo'>('wordOne');
  const [powerWordFilter, setPowerWordFilter] = useState('');
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [showModifiers, setShowModifiers] = useState(
    Boolean(
      form.prefixWord ||
        form.suffixWord ||
        form.allowHyphens ||
        form.allowNumbers,
    ),
  );

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const selectableNiches = useMemo(
    () => INDUSTRIES.filter((n) => n !== 'Custom'),
    [],
  );

  const visibleGeoCities = useMemo(() => {
    const base =
      activeCountry === 'All'
        ? GEO_COUNTRIES.flatMap((c) => [...GEO_CITIES[c]])
        : [...GEO_CITIES[activeCountry]];
    const q = geoFilter.trim().toLowerCase();
    return q ? base.filter((city) => city.toLowerCase().includes(q)) : base;
  }, [activeCountry, geoFilter]);

  const visibleGeoJobs = useMemo(() => {
    const q = geoFilter.trim().toLowerCase();
    const base =
      q || activeJobCategory === 'All'
        ? GEO_JOBS
        : GEO_JOBS_BY_CATEGORY[activeJobCategory];
    if (!q) return [...base];
    return base.filter((job) => job.toLowerCase().includes(q));
  }, [activeJobCategory, geoFilter]);

  const visiblePowerWords = useMemo(() => {
    const q = powerWordFilter.trim().toLowerCase();
    if (!q) return [...TWO_WORD_POWER_WORDS];
    return TWO_WORD_POWER_WORDS.filter((word) => word.toLowerCase().includes(q));
  }, [powerWordFilter]);

  const toggleGeoItem = (
    field: 'geoCities' | 'geoJobs' | 'geoNiches',
    value: string,
  ) => {
    const list = form[field];
    const exists = list.includes(value);
    onChange({
      ...form,
      [field]: exists
        ? list.filter((item) => item !== value)
        : [...list, value],
    });
  };

  const getSlotNicheKey = (slot: 'wordOne' | 'wordTwo') => {
    if (slot === 'wordOne') {
      return form.wordOneNiche === 'Custom'
        ? form.wordOneCustomNiche.trim()
        : form.wordOneNiche;
    }
    return form.wordTwoNiche === 'Custom'
      ? form.wordTwoCustomNiche.trim()
      : form.wordTwoNiche;
  };

  const getRelatedWords = (slot: 'wordOne' | 'wordTwo'): string[] => {
    const niche = slot === 'wordOne' ? form.wordOneNiche : form.wordTwoNiche;
    const key = getSlotNicheKey(slot);
    const customList = key
      ? (extraWordsBySlot[slot][key.toLowerCase()] ?? [])
      : [];
    const baseList =
      niche === 'Custom' ? [] : [...(NICHE_RELATED_WORDS[niche] ?? [])];
    return customList.length > 0 ? customList : baseList;
  };

  const fetchMoreWords = async (slot: 'wordOne' | 'wordTwo') => {
    const nicheLabel = getSlotNicheKey(slot);
    if (nicheLabel.length < 2) {
      setWordsError('Enter a custom niche name first to suggest words.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setWordsError(null);
    setLoadingWordsSlot(slot);
    const currentWords = getRelatedWords(slot);

    try {
      const res = await fetch('/api/domains/related-words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          niche: nicheLabel,
          excludeWords: currentWords,
          count: 10,
        }),
      });
      const parsed = await readJsonSafely<{ words?: string[]; error?: string }>(res);
      if (!parsed.ok || !parsed.data) {
        throw new Error(buildNonJsonErrorMessage(res, 'Could not load related words.'));
      }
      const payload = parsed.data;
      if (!res.ok) {
        throw new Error(payload.error || 'Could not load related words.');
      }
      if (Array.isArray(payload?.words) && payload.words.length > 0) {
        setExtraWordsBySlot((prev) => ({
          ...prev,
          [slot]: {
            ...prev[slot],
            [nicheLabel.toLowerCase()]: payload.words as string[],
          },
        }));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setWordsError(
        err instanceof Error ? err.message : 'Unable to fetch more words.',
      );
    } finally {
      if (abortRef.current === controller) {
        setLoadingWordsSlot(null);
      }
    }
  };

  const toggleStyle = (style: (typeof NAMING_STYLES)[number]) => {
    const exists = form.styles.includes(style);
    if (exists && form.styles.length === 1) return;
    onChange({
      ...form,
      styles: exists
        ? form.styles.filter((s) => s !== style)
        : [...form.styles, style],
    });
  };

  const toggleTld = (tld: (typeof TLDS)[number]) => {
    const exists = form.tlds.includes(tld);
    if (exists && form.tlds.length === 1) return;
    onChange({
      ...form,
      tlds: exists ? form.tlds.filter((t) => t !== tld) : [...form.tlds, tld],
    });
  };

  const swapWords = () => {
    onChange({
      ...form,
      wordOne: form.wordTwo,
      wordOneNiche: form.wordTwoNiche,
      wordOneCustomNiche: form.wordTwoCustomNiche,
      wordTwo: form.wordOne,
      wordTwoNiche: form.wordOneNiche,
      wordTwoCustomNiche: form.wordOneCustomNiche,
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const idPrefix = isMobileOverlay ? 'nf-m' : 'nf';

  return (
    <form
      onSubmit={handleFormSubmit}
      className={`flex h-full flex-col bg-white dark:bg-[#0A0A0A] ${
        isMobileOverlay
          ? ''
          : 'border-r border-neutral-200 dark:border-[#262626]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5 sm:px-5 dark:border-[#262626]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-black dark:text-[#E3FF00]" />
          <h2 className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-black dark:text-white">
            {lockedMode === 'geo'
              ? 'Geo Domains'
              : lockedMode === 'two-word'
                ? 'Two Words'
                : lockedMode === 'description'
                  ? 'Description Generator'
                  : 'NameStation Builder'}
          </h2>
        </div>
        <div className="flex items-center gap-1">
          {!isMobileOverlay && onToggleWidePanel && (
            <button
              type="button"
              onClick={onToggleWidePanel}
              className="hidden h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-neutral-500 hover:bg-neutral-100 hover:text-black lg:inline-flex dark:text-neutral-400 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
              title={isWidePanel ? 'Make sidebar narrower' : 'Make sidebar wider (or drag right edge)'}
              aria-label={isWidePanel ? 'Make input panel smaller' : 'Make input panel bigger'}
            >
              {isWidePanel ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span>{isWidePanel ? 'Compact' : 'Wider'}</span>
            </button>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-9 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-black sm:h-8 sm:px-2 sm:text-[11px] dark:text-neutral-400 dark:hover:bg-[#1A1A1A] dark:hover:text-white"
              title="Reset filters"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
          {isMobileOverlay && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-black dark:text-neutral-400 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
              aria-label="Close generator controls"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="nf-scroll flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-5">
        {!lockedMode && (
          <>
            {/* Quick Recipes (NameStation-style presets) */}
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Quick Recipes
              </span>
              <div className="flex flex-wrap gap-1.5">
                {NAMESTATION_PRESETS.map((preset) => {
                  const active = form.mode === preset.patch.mode;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onChange({ ...form, ...preset.patch })}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-black bg-black text-[#E3FF00] dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-black hover:text-black dark:border-[#262626] dark:bg-[#111111] dark:text-neutral-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-[#161616]">
              {(
                [
                  { id: 'description', label: 'Description' },
                  { id: 'two-word', label: 'Two Words' },
                  { id: 'geo', label: 'Geo' },
                ] as const
              ).map(({ id, label }) => {
                const active = form.mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChange({ ...form, mode: id })}
                    aria-pressed={active}
                    className={`h-8 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#E3FF00] text-black shadow-xs'
                        : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {form.mode === 'geo' ? (
          <div className="space-y-4">
            <input
              type="search"
              value={geoFilter}
              onChange={(e) => setGeoFilter(e.target.value)}
              placeholder="Filter cities or services..."
              aria-label="Filter cities or services"
              className="h-10 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 text-base text-black placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none sm:h-8 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white dark:focus:border-[#E3FF00]"
            />

            {/* 1. Cities */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5 dark:border-[#262626] dark:bg-[#111111]">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-black dark:text-white">
                  1. Cities
                </span>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {form.geoCities.length} selected
                  </span>
                  {form.geoCities.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onChange({ ...form, geoCities: [] })}
                      className="font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 dark:text-[#E3FF00]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="mb-2.5 grid grid-cols-5 gap-1 rounded-md bg-neutral-200/70 p-0.5 dark:bg-black">
                {([...GEO_COUNTRIES, 'All'] as const).map(
                  (country) => {
                    const active = activeCountry === country;
                    const labelMap: Record<'All' | GeoCountry, string> = {
                      US: 'US',
                      UK: 'UK',
                      Australia: 'AU',
                      Canada: 'CA',
                      Spain: 'ES',
                      Portugal: 'PT',
                      Italy: 'IT',
                      France: 'FR',
                      UAE: 'UAE',
                      All: 'All',
                    };
                    const label = labelMap[country];
                    return (
                      <button
                        key={country}
                        type="button"
                        onClick={() => setActiveCountry(country)}
                        title={country === 'All' ? 'All countries' : country}
                        className={`h-9 rounded text-[11px] font-semibold transition-colors sm:h-7 ${
                          active
                            ? 'bg-black text-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                            : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  },
                )}
              </div>

              <div className="nf-scroll flex h-40 min-h-[96px] max-h-[420px] resize-y flex-wrap content-start gap-1.5 overflow-y-auto pr-0.5">
                {visibleGeoCities.map((city) => {
                  const active = form.geoCities.includes(city);
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => toggleGeoItem('geoCities', city)}
                      aria-pressed={active}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:border-black hover:text-black dark:border-[#2A2A2A] dark:bg-black dark:text-neutral-300 dark:hover:border-[#E3FF00]/60'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>

              <label htmlFor={`${idPrefix}-geo-custom-city`} className="sr-only">
                Custom city
              </label>
              <input
                id={`${idPrefix}-geo-custom-city`}
                type="text"
                value={form.geoCustomCity}
                onChange={(e) =>
                  onChange({ ...form, geoCustomCity: e.target.value })
                }
                placeholder="Or add a custom city (e.g., Brooklyn)"
                maxLength={40}
                className="mt-2.5 h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-8 sm:px-2.5 sm:text-xs dark:border-[#2E2E2E] dark:bg-black dark:text-white dark:focus:border-[#E3FF00]"
              />
            </div>

            {/* 2. Jobs & Services */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5 dark:border-[#262626] dark:bg-[#111111]">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-black dark:text-white">
                  2. Jobs & Services
                </span>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {form.geoJobs.length} selected
                  </span>
                  {form.geoJobs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onChange({ ...form, geoJobs: [] })}
                      className="font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 dark:text-[#E3FF00]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="mb-2.5 grid grid-cols-3 gap-1 rounded-md bg-neutral-200/70 p-0.5 sm:grid-cols-4 dark:bg-black">
                {(['Home Services & Trades', ...GEO_JOB_CATEGORIES.slice(1), 'All'] as const).map(
                  (category) => {
                    const active = activeJobCategory === category;
                    const labelMap: Record<'All' | GeoJobCategory, string> = {
                      'Home Services & Trades': 'Home',
                      'Legal, Financial & Business Services': 'Legal/Biz',
                      'Real Estate & Housing': 'Estate',
                      'Healthcare, Medical & Wellness': 'Health',
                      'Automotive & Transport': 'Auto',
                      'Beauty & Personal Care': 'Beauty',
                      'Travel, Hospitality & Food': 'Travel',
                      'Events, Creative & Media': 'Events',
                      'Education & Training': 'Edu',
                      'Pets & Animal Care': 'Pets',
                      'Repairs, Apparel & Security': 'Repair',
                      All: 'All',
                    };
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setActiveJobCategory(category)}
                        title={category === 'All' ? 'All jobs & services' : category}
                        className={`h-8 truncate rounded px-1 text-[11px] font-semibold transition-colors sm:h-7 sm:text-[10px] ${
                          active
                            ? 'bg-black text-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                            : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                        }`}
                      >
                        {labelMap[category]}
                      </button>
                    );
                  },
                )}
              </div>

              <div className="nf-scroll flex h-40 min-h-[96px] max-h-[420px] resize-y flex-wrap content-start gap-1.5 overflow-y-auto pr-0.5">
                {visibleGeoJobs.map((job) => {
                  const active = form.geoJobs.includes(job);
                  return (
                    <button
                      key={job}
                      type="button"
                      onClick={() => toggleGeoItem('geoJobs', job)}
                      aria-pressed={active}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:border-black hover:text-black dark:border-[#2A2A2A] dark:bg-black dark:text-neutral-300 dark:hover:border-[#E3FF00]/60'
                      }`}
                    >
                      {job}
                    </button>
                  );
                })}
                {visibleGeoJobs.length === 0 && (
                  <p className="py-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                    No matching services. Add a custom one below.
                  </p>
                )}
              </div>

              <label htmlFor={`${idPrefix}-geo-custom-job`} className="sr-only">
                Custom job or service
              </label>
              <input
                id={`${idPrefix}-geo-custom-job`}
                type="text"
                value={form.geoCustomJob}
                onChange={(e) =>
                  onChange({ ...form, geoCustomJob: e.target.value })
                }
                placeholder="Or add a custom job / service"
                maxLength={40}
                className="mt-2.5 h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-8 sm:px-2.5 sm:text-xs dark:border-[#2E2E2E] dark:bg-black dark:text-white dark:focus:border-[#E3FF00]"
              />
            </div>

            {/* 3. Niches */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5 dark:border-[#262626] dark:bg-[#111111]">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-black dark:text-white">
                  3. Niches (optional)
                </span>
                <span className="font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                  {form.geoNiches.length} selected
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {selectableNiches.map((niche) => {
                  const active = form.geoNiches.includes(niche);
                  return (
                    <button
                      key={niche}
                      type="button"
                      onClick={() => toggleGeoItem('geoNiches', niche)}
                      aria-pressed={active}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:border-black hover:text-black dark:border-[#2A2A2A] dark:bg-black dark:text-neutral-300 dark:hover:border-[#E3FF00]/60'
                      }`}
                    >
                      {niche}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={form.geoCustomNiche}
                onChange={(e) =>
                  onChange({ ...form, geoCustomNiche: e.target.value })
                }
                placeholder="Or add a custom niche (e.g., Weddings)"
                maxLength={60}
                className="mt-2.5 h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-8 sm:px-2.5 sm:text-xs dark:border-[#2E2E2E] dark:bg-black dark:text-white dark:focus:border-[#E3FF00]"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-geo-order`}
                className="mb-1.5 block text-xs font-semibold text-black dark:text-white"
              >
                Domain pattern
              </label>
              <select
                id={`${idPrefix}-geo-order`}
                value={form.geoOrder}
                onChange={(e) =>
                  onChange({
                    ...form,
                    geoOrder: e.target.value as GeneratorFormState['geoOrder'],
                  })
                }
                className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base text-black focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white dark:focus:border-[#E3FF00]"
              >
                {GEO_ORDERS.map((order) => (
                  <option key={order} value={order}>
                    {order}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : form.mode === 'description' ? (
          <>
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor={`${idPrefix}-keyword`}
                  className="block text-xs font-semibold text-black dark:text-white"
                >
                  Business description or keywords
                </label>
                <button
                  type="button"
                  onClick={() => setIsDescriptionExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-black dark:text-neutral-400 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
                  title={
                    isDescriptionExpanded
                      ? 'Make text box smaller (or drag bottom corner)'
                      : 'Make text box bigger (or drag bottom corner)'
                  }
                >
                  {isDescriptionExpanded ? (
                    <>
                      <Minimize2 className="h-3 w-3" />
                      <span>Smaller</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3 w-3" />
                      <span>Bigger</span>
                    </>
                  )}
                </button>
              </div>
              <textarea
                id={`${idPrefix}-keyword`}
                rows={isDescriptionExpanded ? 7 : 3}
                value={form.keyword}
                onChange={(e) => onChange({ ...form, keyword: e.target.value })}
                placeholder="e.g., AI bookkeeping tool for freelancers, or artisanal coffee roaster"
                maxLength={1000}
                className="min-h-[88px] max-h-[380px] w-full resize-y rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2.5 text-base leading-relaxed text-black placeholder:text-neutral-400 transition-colors focus:border-black focus:bg-white focus:outline-none sm:text-sm dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white dark:focus:border-[#E3FF00] dark:focus:bg-black"
              />
              <div className="mt-1.5 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                <span>Drag corner or toggle size for longer briefs</span>
                <span className="font-mono tabular-nums">
                  {form.keyword.length}/1000
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-industry`}
                className="mb-2 block text-xs font-semibold text-black dark:text-white"
              >
                Industry / niche
              </label>
              <select
                id={`${idPrefix}-industry`}
                value={form.industry}
                onChange={(e) => onChange({ ...form, industry: e.target.value })}
                className="h-11 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 text-base text-black focus:border-black focus:bg-white focus:outline-none sm:h-10 sm:text-sm dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white dark:focus:border-[#E3FF00]"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>

              {form.industry === 'Custom' && (
                <input
                  type="text"
                  value={form.customIndustry}
                  onChange={(e) =>
                    onChange({ ...form, customIndustry: e.target.value })
                  }
                  placeholder="Enter your custom niche"
                  maxLength={60}
                  className="mt-2.5 h-11 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 text-base text-black placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none sm:h-10 sm:text-sm dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white dark:focus:border-[#E3FF00]"
                />
              )}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            {(['wordOne', 'wordTwo'] as const).map((slot, idx) => {
              const isFirst = slot === 'wordOne';
              const wordValue = isFirst ? form.wordOne : form.wordTwo;
              const nicheValue = isFirst ? form.wordOneNiche : form.wordTwoNiche;
              const customNicheValue = isFirst
                ? form.wordOneCustomNiche
                : form.wordTwoCustomNiche;
              const relatedWords = getRelatedWords(slot);

              return (
                <div
                  key={slot}
                  className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5 dark:border-[#262626] dark:bg-[#111111]"
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-black dark:text-white">
                      Word {idx + 1}
                    </span>
                    {isFirst ? (
                      <button
                        type="button"
                        onClick={swapWords}
                        className="text-[11px] font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 dark:text-[#E3FF00]"
                      >
                        Swap words
                      </button>
                    ) : (
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Optional seed word
                      </span>
                    )}
                  </div>

                  <input
                    id={`${idPrefix}-${slot}`}
                    type="text"
                    value={wordValue}
                    onChange={(e) =>
                      onChange({
                        ...form,
                        [isFirst ? 'wordOne' : 'wordTwo']: e.target.value,
                      })
                    }
                    placeholder={
                      isFirst
                        ? 'e.g., Ledger (or leave blank)'
                        : 'e.g., Pulse (or leave blank)'
                    }
                    maxLength={30}
                    className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-9 sm:text-sm dark:border-[#2E2E2E] dark:bg-black dark:text-white dark:focus:border-[#E3FF00]"
                  />

                  <select
                    id={`${idPrefix}-${slot}-niche`}
                    value={nicheValue}
                    onChange={(e) =>
                      onChange({
                        ...form,
                        [isFirst ? 'wordOneNiche' : 'wordTwoNiche']:
                          e.target.value,
                      })
                    }
                    className="mt-2.5 h-10 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-base text-black focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-black dark:text-white dark:focus:border-[#E3FF00]"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>

                  {nicheValue === 'Custom' && (
                    <input
                      type="text"
                      value={customNicheValue}
                      onChange={(e) =>
                        onChange({
                          ...form,
                          [isFirst
                            ? 'wordOneCustomNiche'
                            : 'wordTwoCustomNiche']: e.target.value,
                        })
                      }
                      placeholder={`Custom niche for Word ${idx + 1}`}
                      maxLength={60}
                      className="mt-2 h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-black dark:text-white dark:focus:border-[#E3FF00]"
                    />
                  )}

                  <div className="mt-3 border-t border-neutral-200/80 pt-2.5 dark:border-[#262626]">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                        Related words
                      </span>
                      <button
                        type="button"
                        onClick={() => void fetchMoreWords(slot)}
                        disabled={loadingWordsSlot === slot}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-black hover:underline disabled:opacity-60 dark:text-[#E3FF00]"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${loadingWordsSlot === slot ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {loadingWordsSlot === slot ? 'Loading...' : 'More'}
                        </span>
                      </button>
                    </div>
                    {relatedWords.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {relatedWords.map((word) => {
                          const active =
                            wordValue.trim().toLowerCase() ===
                            word.toLowerCase();
                          return (
                            <button
                              key={word}
                              type="button"
                              onClick={() =>
                                onChange({
                                  ...form,
                                  [isFirst ? 'wordOne' : 'wordTwo']: active
                                    ? ''
                                    : word,
                                })
                              }
                              aria-pressed={active}
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                active
                                  ? 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]'
                                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-black hover:text-black dark:border-[#2A2A2A] dark:bg-black dark:text-neutral-300 dark:hover:border-[#E3FF00]/60'
                              }`}
                            >
                              {word}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                        Enter your custom niche and click More for word ideas.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Power Words Library */}
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5 dark:border-[#262626] dark:bg-[#111111]">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-black dark:text-white">
                  Power words
                </span>
                <div className="inline-flex rounded-md bg-neutral-200/70 p-0.5 dark:bg-black">
                  {(['wordOne', 'wordTwo'] as const).map((slot) => {
                    const active = powerWordTarget === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setPowerWordTarget(slot)}
                        className={`h-6 rounded px-2 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-black text-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                            : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                        }`}
                      >
                        {slot === 'wordOne' ? 'Word 1' : 'Word 2'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="search"
                value={powerWordFilter}
                onChange={(e) => setPowerWordFilter(e.target.value)}
                placeholder={`Filter ${TWO_WORD_POWER_WORDS.length} power words...`}
                aria-label="Filter power words"
                className="mb-2.5 h-10 w-full rounded-lg border border-neutral-300 bg-white px-2.5 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-8 sm:text-xs dark:border-[#2E2E2E] dark:bg-black dark:text-white dark:focus:border-[#E3FF00]"
              />

              <div className="nf-scroll flex h-40 min-h-[104px] max-h-[380px] resize-y flex-wrap content-start gap-1.5 overflow-y-auto pr-0.5">
                {visiblePowerWords.map((word) => {
                  const targetVal =
                    powerWordTarget === 'wordOne' ? form.wordOne : form.wordTwo;
                  const active =
                    targetVal.trim().toLowerCase() === word.toLowerCase();
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...form,
                          [powerWordTarget]: active ? '' : word,
                        })
                      }
                      aria-pressed={active}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:border-black hover:text-black dark:border-[#2A2A2A] dark:bg-black dark:text-neutral-300 dark:hover:border-[#E3FF00]/60'
                      }`}
                    >
                      {word}
                    </button>
                  );
                })}
                {visiblePowerWords.length === 0 && (
                  <p className="py-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    No matching power words.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-word-order`}
                className="mb-1.5 block text-xs font-semibold text-black dark:text-white"
              >
                Combination order
              </label>
              <select
                id={`${idPrefix}-word-order`}
                value={form.wordOrder}
                onChange={(e) =>
                  onChange({
                    ...form,
                    wordOrder: e.target.value as GeneratorFormState['wordOrder'],
                  })
                }
                className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-base text-black focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white dark:focus:border-[#E3FF00]"
              >
                {TWO_WORD_ORDERS.map((order) => (
                  <option key={order} value={order}>
                    {order}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {wordsError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {wordsError}
          </p>
        )}

        {/* Combination Languages (Multi-Language) */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-black dark:text-white">
              Combination languages
            </span>
            <span className="font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
              {(form.languages && form.languages.length > 0 ? form.languages : ['English']).length} selected
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COMBINATION_LANGUAGES.map((lang) => {
              const selected =
                form.languages && form.languages.length > 0 ? form.languages : ['English'];
              const active = selected.includes(lang);
              const handleToggleLanguage = () => {
                if (active) {
                  if (selected.length === 1) return;
                  onChange({
                    ...form,
                    languages: selected.filter((l) => l !== lang) as CombinationLanguage[],
                  });
                } else {
                  onChange({
                    ...form,
                    languages: [...selected, lang] as CombinationLanguage[],
                  });
                }
              };
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={handleToggleLanguage}
                  aria-pressed={active}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-black hover:text-black dark:border-[#2A2A2A] dark:bg-[#111111] dark:text-neutral-300 dark:hover:border-[#E3FF00]/60'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">
            Select one or more languages to mix combinations. Accents are removed and Arabic is romanized for valid DNS names.
          </p>
        </div>

        {/* Naming Styles */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-black dark:text-white">
            Naming styles
          </span>
          <div className="flex flex-wrap gap-1.5">
            {NAMING_STYLES.map((style) => {
              const active = form.styles.includes(style);
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => toggleStyle(style)}
                  aria-pressed={active}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:border-black dark:border-[#2A2A2A] dark:bg-[#111111] dark:text-neutral-300'
                  }`}
                >
                  {style}
                </button>
              );
            })}
          </div>
        </div>

        {/* Extensions (TLDs) */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-black dark:text-white">
            Extensions
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TLDS.map((tld) => {
              const active = form.tlds.includes(tld);
              return (
                <button
                  key={tld}
                  type="button"
                  onClick={() => toggleTld(tld)}
                  aria-pressed={active}
                  className={`rounded-md border px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-black bg-black text-[#E3FF00] dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                      : 'border-neutral-200 bg-white text-neutral-600 hover:border-black dark:border-[#2A2A2A] dark:bg-[#111111] dark:text-neutral-300'
                  }`}
                >
                  {tld}
                </button>
              );
            })}
          </div>
        </div>

        {/* Length & Batch Count */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`${idPrefix}-max-length`}
              className="mb-1.5 flex items-center justify-between text-xs font-semibold text-black dark:text-white"
            >
              <span>Max length</span>
              <span className="font-mono tabular-nums text-neutral-500">
                {form.maxLength}
              </span>
            </label>
            <input
              id={`${idPrefix}-max-length`}
              type="range"
              min={6}
              max={22}
              value={form.maxLength}
              onChange={(e) =>
                onChange({ ...form, maxLength: Number(e.target.value) })
              }
              className="w-full accent-black dark:accent-[#E3FF00]"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-black dark:text-white">
              Results
            </span>
            <div className="grid grid-cols-5 gap-1 rounded-lg bg-neutral-100 p-0.5 dark:bg-[#161616]">
              {GENERATE_COUNTS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onChange({ ...form, count: cnt })}
                  aria-pressed={form.count === cnt}
                  className={`h-7 rounded-md font-mono text-[11px] font-semibold transition-colors ${
                    form.count === cnt
                      ? 'bg-black text-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                      : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* NameStation-style Modifiers */}
        <div className="rounded-xl border border-neutral-200 dark:border-[#262626]">
          <button
            type="button"
            onClick={() => setShowModifiers((v) => !v)}
            aria-expanded={showModifiers}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-black dark:text-white"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Prefixes, Suffixes & Rules</span>
            </span>
            <span className="text-[11px] text-neutral-400">
              {showModifiers ? 'Hide' : 'Show'}
            </span>
          </button>

          {showModifiers && (
            <div className="space-y-3 border-t border-neutral-200 px-3.5 py-3 dark:border-[#262626]">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.prefixWord ?? ''}
                  onChange={(e) =>
                    onChange({ ...form, prefixWord: e.target.value })
                  }
                  placeholder="Prefix (e.g., get)"
                  maxLength={16}
                  className="h-10 rounded-lg border border-neutral-300 bg-white px-2.5 text-base text-black sm:h-8 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white"
                />
                <input
                  type="text"
                  value={form.suffixWord ?? ''}
                  onChange={(e) =>
                    onChange({ ...form, suffixWord: e.target.value })
                  }
                  placeholder="Suffix (e.g., hq)"
                  maxLength={16}
                  className="h-10 rounded-lg border border-neutral-300 bg-white px-2.5 text-base text-black sm:h-8 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white"
                />
              </div>
              <div className="flex items-center gap-4 text-xs text-neutral-600 dark:text-neutral-300">
                <label className="inline-flex min-h-[36px] items-center gap-2 sm:min-h-0 sm:gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(form.allowHyphens)}
                    onChange={(e) =>
                      onChange({ ...form, allowHyphens: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-black dark:accent-[#E3FF00]"
                  />
                  <span>Hyphens</span>
                </label>
                <label className="inline-flex min-h-[36px] items-center gap-2 sm:min-h-0 sm:gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(form.allowNumbers)}
                    onChange={(e) =>
                      onChange({ ...form, allowNumbers: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-black dark:accent-[#E3FF00]"
                  />
                  <span>Numbers</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Footer CTA */}
      <div className="border-t border-neutral-200 bg-neutral-50 px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5 dark:border-[#262626] dark:bg-[#111111]">
        {validationError && (
          <div
            role="alert"
            className="mb-2.5 flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isGenerating}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E3FF00] px-4 text-sm font-bold text-black transition-colors hover:bg-[#d2ec00] disabled:opacity-60 sm:h-10 sm:text-xs"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating {form.count} domains...</span>
            </>
          ) : (
            <span>Generate {form.count} Names</span>
          )}
        </button>
      </div>
    </form>
  );
}