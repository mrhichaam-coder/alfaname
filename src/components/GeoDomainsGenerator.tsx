import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Info,
  Loader2,
  MapPin,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { CombinationLanguage } from '../../shared/domainTypes.ts';
import {
  buildNonJsonErrorMessage,
  readJsonSafely,
} from '../utils/safeJson.ts';
import {
  AvailabilityIndicator,
  PortalPopover,
} from './GeneratorPrimitives.tsx';
import { deduplicateCompoundResults, type CompoundGeneratorMode } from '../types/compoundWords.ts';
import {
  DEFAULT_GEO_STATE,
  GEO_CATEGORY_PRESETS,
  GEO_COUNTRY_PRESETS,
  GEO_EXTENSION_OPTIONS,
  GEO_LANGUAGE_OPTIONS,
  GEO_LENGTH_OPTIONS,
  GEO_LOCATION_SOURCE_OPTIONS,
  GEO_NICHE_PRESETS,
  GEO_QUICK_PRESETS,
  GEO_SERVICE_SOURCE_OPTIONS,
  GEO_SHORTEN_OPTIONS,
  mapGeoStateToGeneratePayload,
  parseDelimitedTokens,
  type GeoDomainResult,
  type GeoDomainsGeneratorProps,
  type GeoDomainsGeneratorState,
  type GeoLengthOption,
  type GeoLocationPartState,
  type GeoLocationSourceType,
  type GeoPresetItem,
  type GeoServicePartState,
  type GeoServiceSourceType,
  type GeoShortenOption,
  type GeoWordOrderOption,
} from '../types/geoDomains.ts';

const SAVED_GEO_STORAGE_KEY = 'alfaname-saved-geo-v1';

const MODE_LABELS: Record<CompoundGeneratorMode, { label: string; description: string }> = {
  geo: {
    label: 'Geo Domains',
    description: 'Combine cities, regions, and local services',
  },
  'two-word': {
    label: 'Compound Words',
    description: 'Two-part combinatorial domain builder',
  },
  description: {
    label: 'Description',
    description: 'Generate brand names from a business pitch',
  },
};

function loadSavedGeoFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_GEO_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function GeoDomainsGenerator({
  initialState,
  mode = 'geo',
  onModeChange,
  onGenerate,
  onAnalyzeDomain,
  onSaveDomain,
  savedDomains: controlledSavedDomains,
  apiEndpoint = '/api/domains/generate',
  count = 20,
  className = '',
}: GeoDomainsGeneratorProps) {
  const [state, setState] = useState<GeoDomainsGeneratorState>(() => ({
    location: { ...DEFAULT_GEO_STATE.location, ...initialState?.location },
    service: { ...DEFAULT_GEO_STATE.service, ...initialState?.service },
    filters: { ...DEFAULT_GEO_STATE.filters, ...initialState?.filters },
  }));

  // Popover states
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [locSourceOpen, setLocSourceOpen] = useState(false);
  const [locPresetOpen, setLocPresetOpen] = useState(false);
  const [locCustomOpen, setLocCustomOpen] = useState(false);
  const [svcSourceOpen, setSvcSourceOpen] = useState(false);
  const [svcPresetOpen, setSvcPresetOpen] = useState(false);
  const [svcCustomOpen, setSvcCustomOpen] = useState(false);
  const [lengthMenuOpen, setLengthMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [shortenMenuOpen, setShortenMenuOpen] = useState(false);
  const [extMenuOpen, setExtMenuOpen] = useState(false);

  const [locSearch, setLocSearch] = useState('');
  const [svcSearch, setSvcSearch] = useState('');

  // Results & UI feedback
  const [results, setResults] = useState<GeoDomainResult[]>([]);
  const [relatedWords, setRelatedWords] = useState<string[]>([]);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stats, setStats] = useState<{ checkedCount: number; takenCount: number }>({
    checkedCount: 0,
    takenCount: 0,
  });

  const [internalSavedDomains, setInternalSavedDomains] = useState<string[]>(
    loadSavedGeoFromStorage,
  );
  const [copiedDomain, setCopiedDomain] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Refs for portals & cancellation
  const modeBtnRef = useRef<HTMLButtonElement>(null);
  const infoBtnRef = useRef<HTMLButtonElement>(null);
  const locSourceBtnRef = useRef<HTMLButtonElement>(null);
  const locPresetBtnRef = useRef<HTMLButtonElement>(null);
  const locCustomBtnRef = useRef<HTMLButtonElement>(null);
  const svcSourceBtnRef = useRef<HTMLButtonElement>(null);
  const svcPresetBtnRef = useRef<HTMLButtonElement>(null);
  const svcCustomBtnRef = useRef<HTMLButtonElement>(null);
  const lengthBtnRef = useRef<HTMLButtonElement>(null);
  const langBtnRef = useRef<HTMLButtonElement>(null);
  const shortenBtnRef = useRef<HTMLButtonElement>(null);
  const extBtnRef = useRef<HTMLButtonElement>(null);

  const abortRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headingId = useId();

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const activeSavedSet = useMemo(() => {
    const list = controlledSavedDomains ?? internalSavedDomains;
    return new Set(list.map((d) => d.toLowerCase()));
  }, [controlledSavedDomains, internalSavedDomains]);

  // Location active preset
  const activeLocSourceMeta =
    GEO_LOCATION_SOURCE_OPTIONS.find((o) => o.id === state.location.sourceType) ??
    GEO_LOCATION_SOURCE_OPTIONS[0];

  const activeLocPreset: GeoPresetItem = useMemo(
    () =>
      GEO_COUNTRY_PRESETS.find((p) => p.id === state.location.presetId) ??
      GEO_COUNTRY_PRESETS[1],
    [state.location.presetId],
  );

  // Service active preset
  const activeSvcSourceMeta =
    GEO_SERVICE_SOURCE_OPTIONS.find((o) => o.id === state.service.sourceType) ??
    GEO_SERVICE_SOURCE_OPTIONS[0];

  const servicePresetsForSource = useMemo(() => {
    if (state.service.sourceType === 'niche') return GEO_NICHE_PRESETS;
    return GEO_CATEGORY_PRESETS;
  }, [state.service.sourceType]);

  const activeSvcPreset: GeoPresetItem = useMemo(
    () =>
      servicePresetsForSource.find((p) => p.id === state.service.presetId) ??
      servicePresetsForSource[1] ??
      servicePresetsForSource[0],
    [servicePresetsForSource, state.service.presetId],
  );

  const customLocationsCount = useMemo(
    () => parseDelimitedTokens(state.location.customText).length,
    [state.location.customText],
  );

  const customServicesCount = useMemo(
    () => parseDelimitedTokens(state.service.customText).length,
    [state.service.customText],
  );

  const validateGeoState = (target: GeoDomainsGeneratorState): string | null => {
    if (target.location.sourceType === 'none' && target.service.sourceType === 'none') {
      return 'At least one of Part 1 (Location) or Part 2 (Service) must remain active.';
    }
    if (
      target.location.sourceType === 'custom' &&
      parseDelimitedTokens(target.location.customText).length === 0
    ) {
      return 'Enter at least one city, state, or region in Custom Locations.';
    }
    if (
      target.service.sourceType === 'custom' &&
      parseDelimitedTokens(target.service.customText).length === 0
    ) {
      return 'Enter at least one trade, job, or service in Custom Services.';
    }
    return null;
  };

  const runGenerate = useCallback(
    async (overrideState?: GeoDomainsGeneratorState) => {
      const targetState = overrideState ?? state;
      const validationErr = validateGeoState(targetState);
      if (validationErr) {
        setErrorMessage(validationErr);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setErrorMessage(null);
      setIsGenerating(true);

      try {
        let responseDomains: GeoDomainResult[] = [];
        let responseRelated: string[] = [];
        let checkedCount = 0;
        let takenCount = 0;

        if (onGenerate) {
          const customRes = await onGenerate(targetState, controller.signal);
          responseDomains = customRes.domains;
          responseRelated = customRes.relatedWords ?? [];
          checkedCount = customRes.checkedCount ?? customRes.domains.length;
          takenCount = customRes.takenCount ?? 0;
        } else {
          const payload = mapGeoStateToGeneratePayload(targetState, count);
          const res = await fetch(apiEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify(payload),
          });
          const parsed = await readJsonSafely<{
            domains?: GeoDomainResult[];
            relatedWords?: string[];
            checkedCount?: number;
            takenCount?: number;
            error?: string;
          }>(res);
          if (!parsed.ok || !parsed.data) {
            throw new Error(
              buildNonJsonErrorMessage(res, 'Unable to generate geo domain names.'),
            );
          }
          if (!res.ok) {
            throw new Error(parsed.data.error || 'Unable to generate geo domain names.');
          }
          responseDomains = Array.isArray(parsed.data.domains) ? parsed.data.domains : [];
          responseRelated = Array.isArray(parsed.data.relatedWords)
            ? parsed.data.relatedWords
            : [];
          checkedCount =
            typeof parsed.data.checkedCount === 'number'
              ? parsed.data.checkedCount
              : responseDomains.length;
          takenCount =
            typeof parsed.data.takenCount === 'number' ? parsed.data.takenCount : 0;
        }

        const deduped = deduplicateCompoundResults(responseDomains);
        setResults(deduped);
        setRelatedWords(responseRelated);
        setStats({ checkedCount, takenCount });
        setHasGenerated(true);
        setShowSavedOnly(false);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setErrorMessage(
          err instanceof Error ? err.message : 'Something went wrong while generating.',
        );
      } finally {
        if (abortRef.current === controller) {
          setIsGenerating(false);
        }
      }
    },
    [apiEndpoint, count, onGenerate, state],
  );

  const handleResetAll = () => {
    abortRef.current?.abort();
    setState({
      location: {
        ...DEFAULT_GEO_STATE.location,
        selectedItems: [...DEFAULT_GEO_STATE.location.selectedItems],
      },
      service: {
        ...DEFAULT_GEO_STATE.service,
        selectedItems: [...DEFAULT_GEO_STATE.service.selectedItems],
      },
      filters: {
        ...DEFAULT_GEO_STATE.filters,
        languages: [...DEFAULT_GEO_STATE.filters.languages],
        extensions: [...DEFAULT_GEO_STATE.filters.extensions],
      },
    });
    setResults([]);
    setRelatedWords([]);
    setHasGenerated(false);
    setErrorMessage(null);
    setIsGenerating(false);
    setShowSavedOnly(false);
  };

  const handleCycleCountry = () => {
    const idx = GEO_COUNTRY_PRESETS.findIndex((p) => p.id === activeLocPreset.id);
    const next = GEO_COUNTRY_PRESETS[(idx + 1) % GEO_COUNTRY_PRESETS.length];
    setState((prev) => ({
      ...prev,
      location: {
        ...prev.location,
        sourceType: 'country',
        presetId: next.id,
        selectedItems: next.items.slice(0, 3),
      },
    }));
  };

  const handleCycleCategory = () => {
    const idx = servicePresetsForSource.findIndex((p) => p.id === activeSvcPreset.id);
    const next = servicePresetsForSource[(idx + 1) % servicePresetsForSource.length];
    setState((prev) => ({
      ...prev,
      service: {
        ...prev.service,
        presetId: next.id,
        selectedItems:
          prev.service.sourceType === 'niche' ? [next.id] : next.items.slice(0, 3),
      },
    }));
  };

  const handleToggleLocationItem = (city: string) => {
    setState((prev) => {
      const exists = prev.location.selectedItems.includes(city);
      return {
        ...prev,
        location: {
          ...prev.location,
          selectedItems: exists
            ? prev.location.selectedItems.filter((c) => c !== city)
            : [...prev.location.selectedItems, city].slice(0, 20),
        },
      };
    });
  };

  const handleToggleServiceItem = (item: string) => {
    setState((prev) => {
      const exists = prev.service.selectedItems.includes(item);
      return {
        ...prev,
        service: {
          ...prev.service,
          selectedItems: exists
            ? prev.service.selectedItems.filter((j) => j !== item)
            : [...prev.service.selectedItems, item].slice(0, 20),
        },
      };
    });
  };

  const handleApplyQuickPreset = (preset: (typeof GEO_QUICK_PRESETS)[number]) => {
    setState((prev) => {
      const nextLocation: GeoLocationPartState = preset.countryPresetId
        ? {
            sourceType: 'country',
            presetId: preset.countryPresetId,
            selectedItems: preset.defaultCities ?? [],
            customText: prev.location.customText,
          }
        : prev.location;

      const nextService: GeoServicePartState = preset.categoryPresetId
        ? {
            sourceType: 'category',
            presetId: preset.categoryPresetId,
            selectedItems: preset.defaultJobs ?? [],
            customText: prev.service.customText,
          }
        : prev.service;

      return {
        ...prev,
        location: nextLocation,
        service: nextService,
      };
    });
  };

  const handleToggleLanguage = (lang: CombinationLanguage) => {
    setState((prev) => {
      const exists = prev.filters.languages.includes(lang);
      if (exists && prev.filters.languages.length === 1) return prev;
      return {
        ...prev,
        filters: {
          ...prev.filters,
          languages: exists
            ? prev.filters.languages.filter((l) => l !== lang)
            : [...prev.filters.languages, lang],
        },
      };
    });
  };

  const handleToggleExtension = (tld: string) => {
    setState((prev) => {
      const exists = prev.filters.extensions.includes(tld);
      if (exists && prev.filters.extensions.length === 1) return prev;
      return {
        ...prev,
        filters: {
          ...prev.filters,
          extensions: exists
            ? prev.filters.extensions.filter((t) => t !== tld)
            : [...prev.filters.extensions, tld],
        },
      };
    });
  };

  const handleCopyDomain = async (domain: string) => {
    try {
      await navigator.clipboard.writeText(domain);
      setCopiedDomain(domain);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedDomain(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleToggleSave = (item: GeoDomainResult) => {
    const key = item.domain.toLowerCase();
    const currentlySaved = activeSavedSet.has(key);
    const nextSavedState = !currentlySaved;

    if (onSaveDomain) {
      onSaveDomain(item, nextSavedState);
      return;
    }

    setInternalSavedDomains((prev) => {
      const next = nextSavedState
        ? Array.from(new Set([...prev, key]))
        : prev.filter((d) => d.toLowerCase() !== key);
      try {
        localStorage.setItem(SAVED_GEO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const visibleResults = useMemo(() => {
    return results.filter((item) => {
      if (showSavedOnly && !activeSavedSet.has(item.domain.toLowerCase())) {
        return false;
      }
      if (state.filters.availableOnly && item.availabilityStatus === 'Taken') {
        return false;
      }
      if (
        state.filters.extensions.length > 0 &&
        !state.filters.extensions.includes(item.tld)
      ) {
        return false;
      }
      return true;
    });
  }, [
    activeSavedSet,
    results,
    showSavedOnly,
    state.filters.availableOnly,
    state.filters.extensions,
  ]);

  const handleCopyAllVisible = async () => {
    if (visibleResults.length === 0) return;
    try {
      await navigator.clipboard.writeText(visibleResults.map((r) => r.domain).join('\n'));
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const filteredLocItems = useMemo(() => {
    const q = locSearch.trim().toLowerCase();
    if (!q) return activeLocPreset.items;
    return activeLocPreset.items.filter((c) => c.toLowerCase().includes(q));
  }, [activeLocPreset, locSearch]);

  const filteredSvcItems = useMemo(() => {
    const items =
      state.service.sourceType === 'niche'
        ? GEO_NICHE_PRESETS.map((n) => n.label)
        : activeSvcPreset.items;
    const q = svcSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter((j) => j.toLowerCase().includes(q));
  }, [activeSvcPreset, state.service.sourceType, svcSearch]);

  const currentLengthLabel =
    GEO_LENGTH_OPTIONS.find((l) => l.id === state.filters.length)?.label ?? 'Any';
  const currentShortenLabel =
    GEO_SHORTEN_OPTIONS.find((s) => s.id === state.filters.shorten)?.label ?? 'Off';

  return (
    <section
      aria-labelledby={headingId}
      className={`mx-auto w-full max-w-6xl space-y-6 ${className}`}
    >
      {/* 1. Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1
            id={headingId}
            className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Geo Domains
          </h1>

          {/* Optional Mode Switcher Dropdown */}
          {onModeChange && (
            <div>
              <button
                ref={modeBtnRef}
                type="button"
                onClick={() => setModeMenuOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={modeMenuOpen}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>{MODE_LABELS[mode].label}</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <PortalPopover
                open={modeMenuOpen}
                onClose={() => setModeMenuOpen(false)}
                triggerRef={modeBtnRef}
                minWidth={230}
                maxWidth={280}
                ariaLabel="Generator mode"
                role="listbox"
              >
                <div className="flex flex-col gap-0.5">
                  {(['geo', 'two-word', 'description'] as const).map((m) => {
                    const selected = mode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setModeMenuOpen(false);
                          onModeChange(m);
                        }}
                        className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                          selected
                            ? 'bg-primary text-primary-foreground'
                            : 'text-foreground hover:bg-muted'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold">
                            {MODE_LABELS[m].label}
                          </div>
                          <div
                            className={`text-[11px] ${
                              selected
                                ? 'text-primary-foreground opacity-85'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {MODE_LABELS[m].description}
                          </div>
                        </div>
                        {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </PortalPopover>
            </div>
          )}

          {/* Info Tooltip Icon */}
          <div>
            <button
              ref={infoBtnRef}
              type="button"
              onClick={() => setInfoOpen((v) => !v)}
              aria-haspopup="dialog"
              aria-expanded={infoOpen}
              aria-label="How Geo Domain generation works"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
            </button>
            <PortalPopover
              open={infoOpen}
              onClose={() => setInfoOpen(false)}
              triggerRef={infoBtnRef}
              minWidth={260}
              maxWidth={320}
              ariaLabel="Geo Domain Generator details"
              role="dialog"
            >
              <div className="space-y-1.5 p-2 text-xs leading-relaxed text-muted-foreground">
                <p className="font-semibold text-foreground">
                  Two-Part Local Geo Engine
                </p>
                <p>
                  Pair cities, states, or regions in Part 1 with local trades, jobs,
                  or niches in Part 2—including multi-language localizations and
                  city abbreviations.
                </p>
              </div>
            </PortalPopover>
          </div>
        </div>

        {activeSavedSet.size > 0 && (
          <button
            type="button"
            onClick={() => setShowSavedOnly((v) => !v)}
            aria-pressed={showSavedOnly}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
              showSavedOnly
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-surface text-foreground hover:border-border-strong'
            }`}
          >
            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saved</span>
            <span className="font-mono tabular-nums">{activeSavedSet.size}</span>
          </button>
        )}
      </header>

      {/* 2. Two-Part Combinatorial Builder Card */}
      <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
        <div className="space-y-4">
          {/* Two Side-by-Side Part Columns */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Part 1: Location */}
            <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Part 1 · Location
                  </span>
                  {state.location.sourceType !== 'none' &&
                    state.location.sourceType !== 'custom' &&
                    state.location.selectedItems.length > 0 && (
                      <span className="truncate text-xs text-muted-foreground">
                        · {state.location.selectedItems.slice(0, 2).join(', ')}
                        {state.location.selectedItems.length > 2
                          ? ` +${state.location.selectedItems.length - 2}`
                          : ''}
                      </span>
                    )}
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {activeLocSourceMeta.label}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(140px,0.85fr)_minmax(0,1.15fr)_auto]">
                {/* Location Source Dropdown */}
                <div>
                  <button
                    ref={locSourceBtnRef}
                    type="button"
                    onClick={() => setLocSourceOpen((v) => !v)}
                    aria-haspopup="listbox"
                    aria-expanded={locSourceOpen}
                    aria-label={`Location source type: ${activeLocSourceMeta.label}`}
                    className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="truncate">{activeLocSourceMeta.label}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                  <PortalPopover
                    open={locSourceOpen}
                    onClose={() => setLocSourceOpen(false)}
                    triggerRef={locSourceBtnRef}
                    minWidth={240}
                    maxWidth={300}
                    ariaLabel="Location source options"
                    role="listbox"
                  >
                    <div className="flex flex-col gap-0.5">
                      {GEO_LOCATION_SOURCE_OPTIONS.map((opt) => {
                        const disabled =
                          opt.id === 'none' && state.service.sourceType === 'none';
                        const selected = state.location.sourceType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            disabled={disabled}
                            onClick={() => {
                              setState((prev) => ({
                                ...prev,
                                location: {
                                  ...prev.location,
                                  sourceType: opt.id as GeoLocationSourceType,
                                },
                              }));
                              setLocSourceOpen(false);
                            }}
                            className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                              selected
                                ? 'bg-primary text-primary-foreground'
                                : 'text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-semibold">{opt.label}</div>
                              <div
                                className={`mt-0.5 text-[11px] ${
                                  selected
                                    ? 'text-primary-foreground opacity-85'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {disabled
                                  ? 'Part 2 is already None'
                                  : opt.description}
                              </div>
                            </div>
                            {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </PortalPopover>
                </div>

                {/* Country / Cities Selector */}
                <div className="min-w-0">
                  {state.location.sourceType === 'custom' ? (
                    <button
                      ref={locPresetBtnRef}
                      type="button"
                      onClick={() => setLocCustomOpen(true)}
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong"
                    >
                      <span className="truncate">
                        {customLocationsCount > 0
                          ? 'Custom Locations'
                          : 'Add locations...'}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                        {customLocationsCount}
                      </span>
                    </button>
                  ) : state.location.sourceType === 'none' ? (
                    <div className="flex h-10 w-full items-center rounded-lg border border-dashed border-border bg-muted px-3 text-xs text-muted-foreground">
                      Disabled (service-only)
                    </div>
                  ) : (
                    <>
                      <button
                        ref={locPresetBtnRef}
                        type="button"
                        onClick={() => setLocPresetOpen((v) => !v)}
                        aria-haspopup="listbox"
                        aria-expanded={locPresetOpen}
                        className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className="truncate">{activeLocPreset.label}</span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {activeLocPreset.count.toLocaleString()}
                          </span>
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                        </span>
                      </button>

                      <PortalPopover
                        open={locPresetOpen}
                        onClose={() => setLocPresetOpen(false)}
                        triggerRef={locPresetBtnRef}
                        minWidth={250}
                        maxWidth={320}
                        ariaLabel="Country city lists"
                        role="listbox"
                      >
                        <div className="flex flex-col gap-0.5">
                          {GEO_COUNTRY_PRESETS.map((preset) => {
                            const selected = preset.id === activeLocPreset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  setState((prev) => ({
                                    ...prev,
                                    location: {
                                      ...prev.location,
                                      presetId: preset.id,
                                      selectedItems: preset.items.slice(0, 3),
                                    },
                                  }));
                                  setLocPresetOpen(false);
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                  selected
                                    ? 'bg-primary font-semibold text-primary-foreground'
                                    : 'text-foreground hover:bg-muted'
                                }`}
                              >
                                <span className="truncate">{preset.label}</span>
                                <span
                                  className={`font-mono text-[11px] tabular-nums ${
                                    selected
                                      ? 'text-primary-foreground opacity-85'
                                      : 'text-muted-foreground'
                                  }`}
                                >
                                  {preset.count.toLocaleString()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </PortalPopover>
                    </>
                  )}
                </div>

                {/* Quick-navigate (>) & Customizer (...) */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCycleCountry}
                    disabled={state.location.sourceType === 'none'}
                    aria-label="Next country market"
                    title="Next country market"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-border-strong hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    ref={locCustomBtnRef}
                    type="button"
                    onClick={() => setLocCustomOpen((v) => !v)}
                    aria-haspopup="dialog"
                    aria-expanded={locCustomOpen}
                    aria-label="Customize Part 1 locations"
                    title="Select cities or enter custom locations"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-border-strong hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <PortalPopover
                    open={locCustomOpen}
                    onClose={() => setLocCustomOpen(false)}
                    triggerRef={locCustomBtnRef}
                    align="end"
                    minWidth={290}
                    maxWidth={360}
                    ariaLabel="Part 1 location picker"
                    role="dialog"
                  >
                    <div className="space-y-3 p-1.5">
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <span className="text-xs font-semibold text-foreground">
                          Select Cities ({state.location.selectedItems.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              location: {
                                ...DEFAULT_GEO_STATE.location,
                                selectedItems: [...DEFAULT_GEO_STATE.location.selectedItems],
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                      </div>

                      {state.location.sourceType === 'custom' ? (
                        <textarea
                          rows={4}
                          value={state.location.customText}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              location: {
                                ...prev.location,
                                customText: e.target.value,
                              },
                            }))
                          }
                          placeholder="Austin, Round Rock, Miami, Coral Gables"
                          className="w-full resize-y rounded-lg border border-border bg-background p-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                        />
                      ) : (
                        <>
                          <div className="relative">
                            <Search
                              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <input
                              type="search"
                              value={locSearch}
                              onChange={(e) => setLocSearch(e.target.value)}
                              placeholder={`Filter ${activeLocPreset.count} cities...`}
                              className="h-8 w-full rounded-lg border border-border bg-background pr-2.5 pl-8 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                            />
                          </div>
                          <div className="nf-scroll flex max-h-40 flex-wrap gap-1 overflow-y-auto pr-0.5">
                            {filteredLocItems.slice(0, 72).map((city) => {
                              const active = state.location.selectedItems.includes(city);
                              return (
                                <button
                                  key={city}
                                  type="button"
                                  onClick={() => handleToggleLocationItem(city)}
                                  aria-pressed={active}
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                    active
                                      ? 'border-primary bg-primary text-primary-foreground'
                                      : 'border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground'
                                  }`}
                                >
                                  {city}
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </PortalPopover>
                </div>
              </div>

              {state.location.sourceType === 'custom' && customLocationsCount === 0 && (
                <textarea
                  rows={2}
                  value={state.location.customText}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      location: { ...prev.location, customText: e.target.value },
                    }))
                  }
                  placeholder="Enter cities or regions (e.g., Austin, Scottsdale, Miami)..."
                  aria-label="Custom locations"
                  className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                />
              )}
            </div>

            {/* Part 2: Service / Niche */}
            <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Part 2 · Service & Niche
                  </span>
                  {state.service.sourceType !== 'none' &&
                    state.service.sourceType !== 'custom' &&
                    state.service.selectedItems.length > 0 && (
                      <span className="truncate text-xs text-muted-foreground">
                        · {state.service.selectedItems.slice(0, 2).join(', ')}
                        {state.service.selectedItems.length > 2
                          ? ` +${state.service.selectedItems.length - 2}`
                          : ''}
                      </span>
                    )}
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {activeSvcSourceMeta.label}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(140px,0.85fr)_minmax(0,1.15fr)_auto]">
                {/* Service Source Dropdown */}
                <div>
                  <button
                    ref={svcSourceBtnRef}
                    type="button"
                    onClick={() => setSvcSourceOpen((v) => !v)}
                    aria-haspopup="listbox"
                    aria-expanded={svcSourceOpen}
                    aria-label={`Service source type: ${activeSvcSourceMeta.label}`}
                    className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="truncate">{activeSvcSourceMeta.label}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                  <PortalPopover
                    open={svcSourceOpen}
                    onClose={() => setSvcSourceOpen(false)}
                    triggerRef={svcSourceBtnRef}
                    minWidth={240}
                    maxWidth={300}
                    ariaLabel="Service source options"
                    role="listbox"
                  >
                    <div className="flex flex-col gap-0.5">
                      {GEO_SERVICE_SOURCE_OPTIONS.map((opt) => {
                        const disabled =
                          opt.id === 'none' && state.location.sourceType === 'none';
                        const selected = state.service.sourceType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            disabled={disabled}
                            onClick={() => {
                              const nextSource = opt.id as GeoServiceSourceType;
                              const nextPresetId =
                                nextSource === 'niche'
                                  ? GEO_NICHE_PRESETS[0].id
                                  : 'Home Services & Trades';
                              setState((prev) => ({
                                ...prev,
                                service: {
                                  ...prev.service,
                                  sourceType: nextSource,
                                  presetId: nextPresetId,
                                  selectedItems:
                                    nextSource === 'niche'
                                      ? [nextPresetId]
                                      : prev.service.selectedItems,
                                },
                              }));
                              setSvcSourceOpen(false);
                            }}
                            className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                              selected
                                ? 'bg-primary text-primary-foreground'
                                : 'text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-semibold">{opt.label}</div>
                              <div
                                className={`mt-0.5 text-[11px] ${
                                  selected
                                    ? 'text-primary-foreground opacity-85'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {disabled
                                  ? 'Part 1 is already None'
                                  : opt.description}
                              </div>
                            </div>
                            {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </PortalPopover>
                </div>

                {/* Category / Niche Selector */}
                <div className="min-w-0">
                  {state.service.sourceType === 'custom' ? (
                    <button
                      ref={svcPresetBtnRef}
                      type="button"
                      onClick={() => setSvcCustomOpen(true)}
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong"
                    >
                      <span className="truncate">
                        {customServicesCount > 0
                          ? 'Custom Services'
                          : 'Add services...'}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                        {customServicesCount}
                      </span>
                    </button>
                  ) : state.service.sourceType === 'none' ? (
                    <div className="flex h-10 w-full items-center rounded-lg border border-dashed border-border bg-muted px-3 text-xs text-muted-foreground">
                      Disabled (location-only)
                    </div>
                  ) : (
                    <>
                      <button
                        ref={svcPresetBtnRef}
                        type="button"
                        onClick={() => setSvcPresetOpen((v) => !v)}
                        aria-haspopup="listbox"
                        aria-expanded={svcPresetOpen}
                        className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className="truncate">{activeSvcPreset.label}</span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {activeSvcPreset.count.toLocaleString()}
                          </span>
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                        </span>
                      </button>

                      <PortalPopover
                        open={svcPresetOpen}
                        onClose={() => setSvcPresetOpen(false)}
                        triggerRef={svcPresetBtnRef}
                        minWidth={260}
                        maxWidth={340}
                        ariaLabel="Service categories and niches"
                        role="listbox"
                      >
                        <div className="flex flex-col gap-0.5">
                          {servicePresetsForSource.map((preset) => {
                            const selected = preset.id === activeSvcPreset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  setState((prev) => ({
                                    ...prev,
                                    service: {
                                      ...prev.service,
                                      presetId: preset.id,
                                      selectedItems:
                                        prev.service.sourceType === 'niche'
                                          ? [preset.id]
                                          : preset.items.slice(0, 3),
                                    },
                                  }));
                                  setSvcPresetOpen(false);
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                  selected
                                    ? 'bg-primary font-semibold text-primary-foreground'
                                    : 'text-foreground hover:bg-muted'
                                }`}
                              >
                                <span className="truncate">{preset.label}</span>
                                <span
                                  className={`font-mono text-[11px] tabular-nums ${
                                    selected
                                      ? 'text-primary-foreground opacity-85'
                                      : 'text-muted-foreground'
                                  }`}
                                >
                                  {preset.count.toLocaleString()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </PortalPopover>
                    </>
                  )}
                </div>

                {/* Quick-navigate (>) & Customizer (...) */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCycleCategory}
                    disabled={state.service.sourceType === 'none'}
                    aria-label="Next service category"
                    title="Next service category"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-border-strong hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    ref={svcCustomBtnRef}
                    type="button"
                    onClick={() => setSvcCustomOpen((v) => !v)}
                    aria-haspopup="dialog"
                    aria-expanded={svcCustomOpen}
                    aria-label="Customize Part 2 services"
                    title="Select jobs or enter custom services"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-border-strong hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <PortalPopover
                    open={svcCustomOpen}
                    onClose={() => setSvcCustomOpen(false)}
                    triggerRef={svcCustomBtnRef}
                    align="end"
                    minWidth={290}
                    maxWidth={360}
                    ariaLabel="Part 2 service picker"
                    role="dialog"
                  >
                    <div className="space-y-3 p-1.5">
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <span className="text-xs font-semibold text-foreground">
                          Select Services ({state.service.selectedItems.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              service: {
                                ...DEFAULT_GEO_STATE.service,
                                selectedItems: [...DEFAULT_GEO_STATE.service.selectedItems],
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                      </div>

                      {state.service.sourceType === 'custom' ? (
                        <textarea
                          rows={4}
                          value={state.service.customText}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              service: {
                                ...prev.service,
                                customText: e.target.value,
                              },
                            }))
                          }
                          placeholder="Solar Installer, MedSpa, Roofing, Notary"
                          className="w-full resize-y rounded-lg border border-border bg-background p-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                        />
                      ) : (
                        <>
                          <div className="relative">
                            <Search
                              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <input
                              type="search"
                              value={svcSearch}
                              onChange={(e) => setSvcSearch(e.target.value)}
                              placeholder={`Filter ${activeSvcPreset.count} items...`}
                              className="h-8 w-full rounded-lg border border-border bg-background pr-2.5 pl-8 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                            />
                          </div>
                          <div className="nf-scroll flex max-h-40 flex-wrap gap-1 overflow-y-auto pr-0.5">
                            {filteredSvcItems.slice(0, 72).map((item) => {
                              const active = state.service.selectedItems.includes(item);
                              return (
                                <button
                                  key={item}
                                  type="button"
                                  onClick={() => handleToggleServiceItem(item)}
                                  aria-pressed={active}
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                                    active
                                      ? 'border-primary bg-primary text-primary-foreground'
                                      : 'border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground'
                                  }`}
                                >
                                  {item}
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </PortalPopover>
                </div>
              </div>

              {state.service.sourceType === 'custom' && customServicesCount === 0 && (
                <textarea
                  rows={2}
                  value={state.service.customText}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      service: { ...prev.service, customText: e.target.value },
                    }))
                  }
                  placeholder="Enter custom jobs or niches (e.g., Solar Installer, MedSpa, Notary)..."
                  aria-label="Custom services"
                  className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                />
              )}
            </div>
          </div>

          {/* Quick-Preset Tag Pills Row */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3.5">
            <span className="mr-1 text-[11px] font-medium text-muted-foreground">
              Quick presets:
            </span>
            {GEO_QUICK_PRESETS.map((preset) => {
              const isActive =
                (preset.categoryPresetId &&
                  state.service.sourceType === 'category' &&
                  state.service.presetId === preset.categoryPresetId) ||
                (preset.countryPresetId &&
                  !preset.categoryPresetId &&
                  state.location.sourceType === 'country' &&
                  state.location.presetId === preset.countryPresetId);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyQuickPreset(preset)}
                  aria-pressed={Boolean(isActive)}
                  className={`inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    isActive
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* 3. Filter & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {/* Order Segmented Control */}
              <div
                role="group"
                aria-label="Geo domain word order"
                className="inline-flex h-9 items-center gap-0.5 rounded-lg border border-border bg-background p-0.5"
              >
                {(
                  [
                    { id: 'city-first', label: 'City + Service' },
                    { id: 'service-first', label: 'Service + City' },
                    { id: 'mixed', label: 'Mixed' },
                  ] as const
                ).map((opt) => {
                  const active = state.filters.order === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          filters: {
                            ...prev.filters,
                            order: opt.id as GeoWordOrderOption,
                          },
                        }))
                      }
                      aria-pressed={active}
                      className={`h-7.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Length Dropdown */}
              <div>
                <button
                  ref={lengthBtnRef}
                  type="button"
                  onClick={() => setLengthMenuOpen((v) => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={lengthMenuOpen}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="text-muted-foreground">Length:</span>
                  <span>{currentLengthLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </button>
                <PortalPopover
                  open={lengthMenuOpen}
                  onClose={() => setLengthMenuOpen(false)}
                  triggerRef={lengthBtnRef}
                  minWidth={200}
                  maxWidth={250}
                  ariaLabel="Domain length filter"
                  role="listbox"
                >
                  <div className="flex flex-col gap-0.5">
                    {GEO_LENGTH_OPTIONS.map((opt) => {
                      const selected = state.filters.length === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setState((prev) => ({
                              ...prev,
                              filters: {
                                ...prev.filters,
                                length: opt.id as GeoLengthOption,
                              },
                            }));
                            setLengthMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                            selected
                              ? 'bg-primary font-semibold text-primary-foreground'
                              : 'text-foreground hover:bg-muted'
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              selected
                                ? 'text-primary-foreground opacity-85'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {opt.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </PortalPopover>
              </div>

              {/* Languages Dropdown */}
              <div>
                <button
                  ref={langBtnRef}
                  type="button"
                  onClick={() => setLangMenuOpen((v) => !v)}
                  aria-haspopup="dialog"
                  aria-expanded={langMenuOpen}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="text-muted-foreground">Language:</span>
                  <span>
                    {state.filters.languages.length === 1
                      ? state.filters.languages[0]
                      : `${state.filters.languages[0]} +${state.filters.languages.length - 1}`}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </button>
                <PortalPopover
                  open={langMenuOpen}
                  onClose={() => setLangMenuOpen(false)}
                  triggerRef={langBtnRef}
                  minWidth={230}
                  maxWidth={280}
                  ariaLabel="Geo domain languages"
                  role="dialog"
                >
                  <div className="flex flex-col gap-0.5 p-1">
                    {GEO_LANGUAGE_OPTIONS.map((lang) => {
                      const active = state.filters.languages.includes(lang);
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => handleToggleLanguage(lang)}
                          aria-pressed={active}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'bg-primary font-semibold text-primary-foreground'
                              : 'text-foreground hover:bg-muted'
                          }`}
                        >
                          <span>{lang}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </PortalPopover>
              </div>

              {/* Shorten Dropdown */}
              <div>
                <button
                  ref={shortenBtnRef}
                  type="button"
                  onClick={() => setShortenMenuOpen((v) => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={shortenMenuOpen}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="text-muted-foreground">Shorten:</span>
                  <span>{currentShortenLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </button>
                <PortalPopover
                  open={shortenMenuOpen}
                  onClose={() => setShortenMenuOpen(false)}
                  triggerRef={shortenBtnRef}
                  minWidth={240}
                  maxWidth={300}
                  ariaLabel="Shorten options"
                  role="listbox"
                >
                  <div className="flex flex-col gap-0.5">
                    {GEO_SHORTEN_OPTIONS.map((opt) => {
                      const selected = state.filters.shorten === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setState((prev) => ({
                              ...prev,
                              filters: {
                                ...prev.filters,
                                shorten: opt.id as GeoShortenOption,
                              },
                            }));
                            setShortenMenuOpen(false);
                          }}
                          className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                            selected
                              ? 'bg-primary text-primary-foreground'
                              : 'text-foreground hover:bg-muted'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold">{opt.label}</div>
                            <div
                              className={`text-[11px] ${
                                selected
                                  ? 'text-primary-foreground opacity-85'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {opt.description}
                            </div>
                          </div>
                          {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </PortalPopover>
              </div>

              {/* Extension Filter */}
              <div>
                <button
                  ref={extBtnRef}
                  type="button"
                  onClick={() => setExtMenuOpen((v) => !v)}
                  aria-haspopup="dialog"
                  aria-expanded={extMenuOpen}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="text-muted-foreground">Extensions:</span>
                  <span className="font-mono">
                    {state.filters.availableOnly ? 'Available · ' : ''}
                    {state.filters.extensions.slice(0, 2).join(', ')}
                    {state.filters.extensions.length > 2
                      ? ` +${state.filters.extensions.length - 2}`
                      : ''}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </button>
                <PortalPopover
                  open={extMenuOpen}
                  onClose={() => setExtMenuOpen(false)}
                  triggerRef={extBtnRef}
                  minWidth={240}
                  maxWidth={290}
                  ariaLabel="Extension and availability filter"
                  role="dialog"
                >
                  <div className="space-y-2.5 p-1.5">
                    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-2 text-xs font-medium text-foreground">
                      <span>Available domains only</span>
                      <input
                        type="checkbox"
                        checked={state.filters.availableOnly}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            filters: {
                              ...prev.filters,
                              availableOnly: e.target.checked,
                            },
                          }))
                        }
                        className="h-4 w-4 accent-primary"
                      />
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {GEO_EXTENSION_OPTIONS.map((tld) => {
                        const active = state.filters.extensions.includes(tld);
                        return (
                          <button
                            key={tld}
                            type="button"
                            onClick={() => handleToggleExtension(tld)}
                            aria-pressed={active}
                            className={`rounded-md border px-2 py-1.5 font-mono text-xs font-semibold transition-colors ${
                              active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground'
                            }`}
                          >
                            {tld}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </PortalPopover>
              </div>
            </div>

            {/* Right-aligned Reset + Primary Generate CTA */}
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={() => void runGenerate()}
                disabled={isGenerating}
                className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Generate</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-status-danger-surface px-4 py-3 text-xs text-status-danger"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => void runGenerate()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:border-border-strong"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* 4. State & Results Area */}
      {isGenerating && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Synthesizing local geo domain combinations...</span>
            <span className="font-mono tabular-nums">Checking live availability</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-xl border border-border bg-surface p-4"
              >
                <div className="h-5 w-2/3 rounded bg-muted" />
                <div className="mt-3 h-3 w-1/2 rounded bg-muted" />
                <div className="mt-4 h-3 w-full rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!isGenerating && !hasGenerated && (
        <div className="mx-auto flex max-w-md flex-col items-center justify-center py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted text-foreground">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
            Ready to generate
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Choose locations in Part 1 and local services in Part 2 or pick a quick
            preset, then press Generate to find geo domains.
          </p>
        </div>
      )}

      {!isGenerating && hasGenerated && visibleResults.length === 0 && (
        <div className="mx-auto max-w-xl rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
            No matching geo domains found
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
            {stats.checkedCount > 0
              ? `Checked ${stats.checkedCount} candidates (${stats.takenCount} taken). `
              : ''}
            Try selecting more cities, turning off Available-only, or enabling City
            Abbreviation shortening.
          </p>
          <button
            type="button"
            onClick={() => {
              const nextState: GeoDomainsGeneratorState = {
                ...state,
                filters: { ...state.filters, availableOnly: false },
              };
              setState(nextState);
              void runGenerate(nextState);
            }}
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Include All Statuses</span>
          </button>
        </div>
      )}

      {!isGenerating && visibleResults.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                <span className="font-mono tabular-nums">{visibleResults.length}</span>{' '}
                geo domains
              </span>
              {stats.checkedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {stats.checkedCount} checked
                  </span>
                </>
              )}
              {stats.takenCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {stats.takenCount} taken filtered
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleCopyAllVisible()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong"
            >
              {copiedAll ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copiedAll ? 'Copied All' : 'Copy All'}</span>
            </button>
          </div>

          {relatedWords.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2.5">
              <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                Related local keywords:
              </span>
              {relatedWords.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    const nextState: GeoDomainsGeneratorState = {
                      ...state,
                      service: {
                        sourceType: 'jobs',
                        presetId: state.service.presetId,
                        selectedItems: [word],
                        customText: state.service.customText,
                      },
                    };
                    setState(nextState);
                    void runGenerate(nextState);
                  }}
                  className="rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-muted"
                >
                  {word}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleResults.map((item) => {
              const isSaved = activeSavedSet.has(item.domain.toLowerCase());
              const isCopied = copiedDomain === item.domain;
              const sldDisplay =
                item.name ||
                item.domain.replace(new RegExp(`${item.tld.replace('.', '\\.')}$`, 'i'), '');

              return (
                <article
                  key={item.domain}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          {onAnalyzeDomain ? (
                            <button
                              type="button"
                              onClick={() => onAnalyzeDomain(item)}
                              className="truncate text-left font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              {sldDisplay}
                            </button>
                          ) : (
                            <h3 className="truncate font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-foreground">
                              {sldDisplay}
                            </h3>
                          )}
                          <span className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                            {item.tld}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleCopyDomain(item.domain)}
                          aria-label={
                            isCopied
                              ? `Copied ${item.domain}`
                              : `Copy ${item.domain}`
                          }
                          title={isCopied ? 'Copied!' : 'Copy domain'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-status-available" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleSave(item)}
                          aria-pressed={isSaved}
                          aria-label={
                            isSaved
                              ? `Remove ${item.domain} from saved`
                              : `Save ${item.domain}`
                          }
                          title={isSaved ? 'Saved' : 'Save domain'}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                            isSaved
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-transparent text-muted-foreground hover:border-border hover:bg-background hover:text-foreground'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <AvailabilityIndicator status={item.availabilityStatus} />
                      <span className="text-[11px] text-muted-foreground">
                        {item.style}
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">
                          {item.domain.length - item.tld.length}ch
                        </span>
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.rationale}
                    </p>
                  </div>

                  {onAnalyzeDomain && (
                    <div className="flex items-center justify-end border-t border-border pt-2.5">
                      <button
                        type="button"
                        onClick={() => onAnalyzeDomain(item)}
                        className="text-xs font-medium text-foreground hover:underline"
                      >
                        Inspect Brandability
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
