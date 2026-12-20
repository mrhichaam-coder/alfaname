import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  HelpCircle,
  Info,
  Layers,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { parseCustomWordlistText } from '../../shared/domainTypes.ts';
import {
  buildNonJsonErrorMessage,
  readJsonSafely,
} from '../utils/safeJson.ts';
import {
  COMPOUND_SOURCE_OPTIONS,
  DEFAULT_COMPOUND_STATE,
  EXTENSION_OPTIONS,
  LENGTH_OPTIONS,
  POPULARITY_OPTIONS,
  QUICK_PRESET_TAGS,
  SHORTEN_OPTIONS,
  deduplicateCompoundResults,
  getDefaultPresetIdForSource,
  getPresetsForSource,
  mapCompoundStateToGeneratePayload,
  resolvePresetItem,
  type CompoundDomainResult,
  type CompoundGeneratorMode,
  type CompoundLengthOption,
  type CompoundPartConfig,
  type CompoundPopularityOption,
  type CompoundShortenOption,
  type CompoundSourceType,
  type CompoundWordOrder,
  type CompoundWordsGeneratorProps,
  type CompoundWordsGeneratorState,
} from '../types/compoundWords.ts';

const SAVED_DOMAINS_STORAGE_KEY = 'alfaname-saved-compounds-v1';

const MODE_LABELS: Record<CompoundGeneratorMode, { label: string; description: string }> = {
  'two-word': {
    label: 'Compound Words',
    description: 'Two-part combinatorial domain builder',
  },
  description: {
    label: 'Description',
    description: 'Generate brand names from a business pitch',
  },
  geo: {
    label: 'Geo Domains',
    description: 'Combine cities, regions, and local services',
  },
};

function loadSavedDomainsFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_DOMAINS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

interface PortalPopoverProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  align?: 'start' | 'end';
  minWidth?: number;
  maxWidth?: number;
  ariaLabel: string;
  role?: 'listbox' | 'menu' | 'dialog';
  children: ReactNode;
}

function PortalPopover({
  open,
  onClose,
  triggerRef,
  align = 'start',
  minWidth = 220,
  maxWidth = 340,
  ariaLabel,
  role = 'dialog',
  children,
}: PortalPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    placement: 'bottom' | 'top';
  } | null>(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const gutter = 8;

    const targetWidth = Math.min(
      Math.max(rect.width, minWidth),
      Math.min(maxWidth, viewportW - gutter * 2),
    );

    let left = align === 'end' ? rect.right - targetWidth : rect.left;
    left = Math.max(gutter, Math.min(left, viewportW - targetWidth - gutter));

    const spaceBelow = viewportH - rect.bottom - gutter;
    const spaceAbove = rect.top - gutter;
    const estimatedHeight = 320;
    const placeAbove = spaceBelow < 220 && spaceAbove > spaceBelow;

    const top = placeAbove
      ? Math.max(gutter, rect.top - Math.min(estimatedHeight, spaceAbove) - 6)
      : Math.min(viewportH - gutter - 120, rect.bottom + 6);

    setCoords({
      top,
      left,
      width: targetWidth,
      placement: placeAbove ? 'top' : 'bottom',
    });
  }, [align, maxWidth, minWidth, triggerRef]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        triggerRef.current?.focus();
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, onClose, triggerRef, updatePosition]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      role={role}
      aria-label={ariaLabel}
      style={{
        position: 'fixed',
        top: coords ? `${coords.top}px` : '-9999px',
        left: coords ? `${coords.left}px` : '-9999px',
        width: coords ? `${coords.width}px` : `${minWidth}px`,
        maxHeight: 'min(340px, 60vh)',
        zIndex: 60,
      }}
      data-placement={coords?.placement ?? 'bottom'}
      className="nf-scroll overflow-y-auto rounded-xl border border-border-strong bg-surface-elevated p-1.5 text-foreground shadow-lg"
    >
      {children}
    </div>,
    document.body,
  );
}

interface AvailabilityBadgeProps {
  status: CompoundDomainResult['availabilityStatus'];
}

function AvailabilityIndicator({ status }: AvailabilityBadgeProps) {
  if (status === 'Available') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-status-available-surface px-2 py-0.5 text-[11px] font-medium text-status-available">
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Available</span>
      </span>
    );
  }
  if (status === 'Likely Available') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-status-available-surface px-2 py-0.5 text-[11px] font-medium text-status-available">
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Likely Available</span>
      </span>
    );
  }
  if (status === 'Taken') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-status-danger-surface px-2 py-0.5 text-[11px] font-medium text-status-danger">
        <X className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Taken</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-status-warning-surface px-2 py-0.5 text-[11px] font-medium text-status-warning">
      <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Check Availability</span>
    </span>
  );
}

interface PartColumnProps {
  slot: 'part1' | 'part2';
  label: string;
  part: CompoundPartConfig;
  otherSource: CompoundSourceType;
  isTargetedForPresets: boolean;
  onFocusSlot: () => void;
  onChange: (next: CompoundPartConfig) => void;
  onSwapParts: () => void;
  onResetPart: () => void;
}

function PartColumn({
  slot,
  label,
  part,
  otherSource,
  isTargetedForPresets,
  onFocusSlot,
  onChange,
  onSwapParts,
  onResetPart,
}: PartColumnProps) {
  const [sourceOpen, setSourceOpen] = useState(false);
  const [presetOpen, setPresetOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [wordSearch, setWordSearch] = useState('');

  const sourceBtnRef = useRef<HTMLButtonElement>(null);
  const presetBtnRef = useRef<HTMLButtonElement>(null);
  const customizerBtnRef = useRef<HTMLButtonElement>(null);

  const activeSourceMeta =
    COMPOUND_SOURCE_OPTIONS.find((opt) => opt.id === part.sourceType) ??
    COMPOUND_SOURCE_OPTIONS[2];

  const presets = useMemo(
    () => getPresetsForSource(part.sourceType),
    [part.sourceType],
  );

  const activePreset = useMemo(
    () => resolvePresetItem(part.sourceType, part.presetId, slot),
    [part.presetId, part.sourceType, slot],
  );

  const customWordsCount = useMemo(
    () => parseCustomWordlistText(part.customWordsText).length,
    [part.customWordsText],
  );

  const filteredWords = useMemo(() => {
    const words = activePreset?.words ?? [];
    const q = wordSearch.trim().toLowerCase();
    if (!q) return words;
    return words.filter((w) => w.toLowerCase().includes(q));
  }, [activePreset, wordSearch]);

  const handleCyclePreset = () => {
    onFocusSlot();
    if (presets.length === 0) {
      setCustomizerOpen(true);
      return;
    }
    const idx = presets.findIndex((p) => p.id === activePreset?.id);
    const next = presets[(idx + 1) % presets.length];
    onChange({
      ...part,
      presetId: next.id,
      seedWord: '',
    });
  };

  const handleSelectSource = (nextSource: CompoundSourceType) => {
    onFocusSlot();
    const defaultPreset = getDefaultPresetIdForSource(nextSource, slot);
    onChange({
      ...part,
      sourceType: nextSource,
      presetId: defaultPreset,
      seedWord: nextSource === 'keyword' ? part.seedWord : '',
    });
    setSourceOpen(false);
  };

  return (
    <div
      onClick={onFocusSlot}
      className={`flex flex-col gap-2.5 rounded-xl border bg-background p-3.5 transition-colors ${
        isTargetedForPresets ? 'border-border-strong' : 'border-border'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">{label}</span>
          {part.seedWord.trim() && (
            <span className="truncate text-xs text-muted-foreground">
              · Seed: <strong className="font-medium text-foreground">{part.seedWord.trim()}</strong>
            </span>
          )}
        </div>
        <span className="text-[11px] font-medium text-muted-foreground">
          {activeSourceMeta.label}
        </span>
      </div>

      {/* Source-type + Preset selector + Quick-navigate (>) + Customizer (...) */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(140px,0.85fr)_minmax(0,1.15fr)_auto]">
        {/* Source Type Portal Dropdown */}
        <div>
          <button
            ref={sourceBtnRef}
            type="button"
            onClick={() => {
              onFocusSlot();
              setSourceOpen((v) => !v);
            }}
            aria-haspopup="listbox"
            aria-expanded={sourceOpen}
            aria-label={`${label} source type: ${activeSourceMeta.label}`}
            className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="truncate">{activeSourceMeta.label}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>

          <PortalPopover
            open={sourceOpen}
            onClose={() => setSourceOpen(false)}
            triggerRef={sourceBtnRef}
            minWidth={240}
            maxWidth={300}
            ariaLabel={`${label} word source options`}
            role="listbox"
          >
            <div className="flex flex-col gap-0.5">
              {COMPOUND_SOURCE_OPTIONS.map((opt) => {
                const disabled = opt.id === 'none' && otherSource === 'none';
                const selected = part.sourceType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={disabled}
                    onClick={() => handleSelectSource(opt.id)}
                    className={`flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      selected
                        ? 'bg-primary text-primary-foreground'
                        : 'text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-tight">
                        {opt.label}
                      </div>
                      <div
                        className={`mt-0.5 text-[11px] leading-snug ${
                          selected ? 'text-primary-foreground opacity-85' : 'text-muted-foreground'
                        }`}
                      >
                        {disabled ? 'Other part is already None' : opt.description}
                      </div>
                    </div>
                    {selected && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </PortalPopover>
        </div>

        {/* Preset / Wordlist Selector OR Direct Input */}
        <div className="min-w-0">
          {part.sourceType === 'keyword' ? (
            <input
              type="text"
              value={part.seedWord}
              onChange={(e) => {
                onFocusSlot();
                onChange({ ...part, seedWord: e.target.value });
              }}
              placeholder={
                slot === 'part1'
                  ? 'Keyword (e.g., cloud, mint)'
                  : 'Keyword (e.g., pay, flow)'
              }
              aria-label={`${label} keyword input`}
              maxLength={80}
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
            />
          ) : part.sourceType === 'custom-wordlist' ? (
            <button
              ref={presetBtnRef}
              type="button"
              onClick={() => {
                onFocusSlot();
                setCustomizerOpen(true);
              }}
              aria-label={`${label} custom wordlist (${customWordsCount} words)`}
              className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="truncate">
                {customWordsCount > 0
                  ? 'Custom Wordlist'
                  : 'Add custom words...'}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {customWordsCount}
              </span>
            </button>
          ) : part.sourceType === 'none' ? (
            <div className="flex h-10 w-full items-center justify-between rounded-lg border border-dashed border-border bg-muted px-3 text-xs text-muted-foreground">
              <span className="truncate">Disabled (single-part mode)</span>
            </div>
          ) : (
            <>
              <button
                ref={presetBtnRef}
                type="button"
                onClick={() => {
                  onFocusSlot();
                  setPresetOpen((v) => !v);
                }}
                aria-haspopup="listbox"
                aria-expanded={presetOpen}
                aria-label={`${label} list preset: ${activePreset?.label ?? 'Select list'}`}
                className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-left text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="truncate">{activePreset?.label ?? 'Select preset'}</span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {activePreset && (
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {activePreset.count.toLocaleString()}
                    </span>
                  )}
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </span>
              </button>

              <PortalPopover
                open={presetOpen}
                onClose={() => setPresetOpen(false)}
                triggerRef={presetBtnRef}
                minWidth={260}
                maxWidth={340}
                ariaLabel={`${label} preset lists`}
                role="listbox"
              >
                <div className="flex flex-col gap-0.5">
                  {presets.map((preset) => {
                    const selected = preset.id === activePreset?.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onFocusSlot();
                          onChange({
                            ...part,
                            presetId: preset.id,
                            seedWord: '',
                          });
                          setPresetOpen(false);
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
                            selected ? 'text-primary-foreground opacity-85' : 'text-muted-foreground'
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

        {/* Quick-navigate arrow (>) & Customizer (...) */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleCyclePreset}
            disabled={part.sourceType === 'none'}
            aria-label={`Next preset for ${label}`}
            title={presets.length > 0 ? 'Next list preset' : 'Open word options'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-border-strong hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            ref={customizerBtnRef}
            type="button"
            onClick={() => {
              onFocusSlot();
              setCustomizerOpen((v) => !v);
            }}
            aria-haspopup="dialog"
            aria-expanded={customizerOpen}
            aria-label={`Customize ${label}`}
            title={`Customize ${label}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-border-strong hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          <PortalPopover
            open={customizerOpen}
            onClose={() => setCustomizerOpen(false)}
            triggerRef={customizerBtnRef}
            align="end"
            minWidth={290}
            maxWidth={360}
            ariaLabel={`Customize ${label} options`}
            role="dialog"
          >
            <div className="space-y-3 p-1.5">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-semibold text-foreground">
                  {label} Options
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSwapParts();
                      setCustomizerOpen(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                    <span>Swap</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetPart();
                      setCustomizerOpen(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {part.sourceType === 'custom-wordlist' ? (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-muted-foreground">
                    Custom words (comma or newline separated)
                  </label>
                  <textarea
                    rows={4}
                    value={part.customWordsText}
                    onChange={(e) =>
                      onChange({ ...part, customWordsText: e.target.value })
                    }
                    placeholder="Nova, Crest, Harbor, Peak, Ember"
                    maxLength={2500}
                    className="w-full resize-y rounded-lg border border-border bg-background p-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                  />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="font-mono tabular-nums">
                      {customWordsCount} words loaded
                    </span>
                    {customWordsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onChange({ ...part, customWordsText: '' })}
                        className="font-medium text-foreground underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      Priority seed word (optional)
                    </label>
                    <input
                      type="text"
                      value={part.seedWord}
                      onChange={(e) =>
                        onChange({ ...part, seedWord: e.target.value })
                      }
                      placeholder="Pin a preferred word..."
                      maxLength={60}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-muted-foreground">
                      Pattern or style hint (optional)
                    </label>
                    <input
                      type="text"
                      value={part.filterHint}
                      onChange={(e) =>
                        onChange({ ...part, filterHint: e.target.value })
                      }
                      placeholder="e.g., max 5 letters, starts with S"
                      maxLength={80}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                    />
                  </div>
                </>
              )}

              {activePreset && activePreset.words.length > 0 && (
                <div className="space-y-2 border-t border-border pt-2.5">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Pick word from {activePreset.label}</span>
                    <span className="font-mono tabular-nums">
                      {activePreset.words.length}
                    </span>
                  </div>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={wordSearch}
                      onChange={(e) => setWordSearch(e.target.value)}
                      placeholder="Filter words..."
                      className="h-8 w-full rounded-lg border border-border bg-background pr-2.5 pl-8 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
                    />
                  </div>
                  <div className="nf-scroll flex max-h-36 flex-wrap gap-1 overflow-y-auto pr-0.5">
                    {filteredWords.slice(0, 60).map((word) => {
                      const active =
                        part.seedWord.trim().toLowerCase() === word.toLowerCase();
                      return (
                        <button
                          key={word}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...part,
                              seedWord: active ? '' : word,
                            })
                          }
                          aria-pressed={active}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground'
                          }`}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </PortalPopover>
        </div>
      </div>

      {/* Inline quick editor when Custom Wordlist has 0 words or Hint is relevant */}
      {part.sourceType === 'custom-wordlist' && customWordsCount === 0 && (
        <textarea
          rows={2}
          value={part.customWordsText}
          onChange={(e) => {
            onFocusSlot();
            onChange({ ...part, customWordsText: e.target.value });
          }}
          placeholder={`Paste ${label} words separated by commas or lines...`}
          aria-label={`${label} custom words`}
          className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-border-strong focus-visible:outline-none sm:text-xs"
        />
      )}
    </div>
  );
}

export function CompoundWordsGenerator({
  initialState,
  mode = 'two-word',
  onModeChange,
  onGenerate,
  onAnalyzeDomain,
  onSaveDomain,
  savedDomains: controlledSavedDomains,
  apiEndpoint = '/api/domains/generate',
  count = 20,
  className = '',
}: CompoundWordsGeneratorProps) {
  const [state, setState] = useState<CompoundWordsGeneratorState>(() => ({
    part1: { ...DEFAULT_COMPOUND_STATE.part1, ...initialState?.part1 },
    part2: { ...DEFAULT_COMPOUND_STATE.part2, ...initialState?.part2 },
    filters: { ...DEFAULT_COMPOUND_STATE.filters, ...initialState?.filters },
  }));

  const [activePresetSlot, setActivePresetSlot] = useState<'part1' | 'part2'>('part2');
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [lengthMenuOpen, setLengthMenuOpen] = useState(false);
  const [popularityMenuOpen, setPopularityMenuOpen] = useState(false);
  const [shortenMenuOpen, setShortenMenuOpen] = useState(false);
  const [extMenuOpen, setExtMenuOpen] = useState(false);

  const [results, setResults] = useState<CompoundDomainResult[]>([]);
  const [relatedWords, setRelatedWords] = useState<string[]>([]);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stats, setStats] = useState<{ checkedCount: number; takenCount: number }>({
    checkedCount: 0,
    takenCount: 0,
  });

  const [internalSavedDomains, setInternalSavedDomains] = useState<string[]>(
    loadSavedDomainsFromStorage,
  );
  const [copiedDomain, setCopiedDomain] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const modeBtnRef = useRef<HTMLButtonElement>(null);
  const infoBtnRef = useRef<HTMLButtonElement>(null);
  const lengthBtnRef = useRef<HTMLButtonElement>(null);
  const popularityBtnRef = useRef<HTMLButtonElement>(null);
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

  const validateState = (target: CompoundWordsGeneratorState): string | null => {
    if (target.part1.sourceType === 'none' && target.part2.sourceType === 'none') {
      return 'At least one of Part 1 or Part 2 must remain active.';
    }
    if (target.part1.sourceType === 'keyword' && !target.part1.seedWord.trim()) {
      return 'Enter a keyword for Part 1.';
    }
    if (target.part2.sourceType === 'keyword' && !target.part2.seedWord.trim()) {
      return 'Enter a keyword for Part 2.';
    }
    if (
      target.part1.sourceType === 'custom-wordlist' &&
      parseCustomWordlistText(target.part1.customWordsText).length === 0
    ) {
      return 'Add at least one word to the Part 1 Custom Wordlist.';
    }
    if (
      target.part2.sourceType === 'custom-wordlist' &&
      parseCustomWordlistText(target.part2.customWordsText).length === 0
    ) {
      return 'Add at least one word to the Part 2 Custom Wordlist.';
    }
    return null;
  };

  const runGenerate = useCallback(
    async (overrideState?: CompoundWordsGeneratorState) => {
      const targetState = overrideState ?? state;
      const validationErr = validateState(targetState);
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
        let responseDomains: CompoundDomainResult[] = [];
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
          const payload = mapCompoundStateToGeneratePayload(targetState, count);
          const res = await fetch(apiEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify(payload),
          });
          const parsed = await readJsonSafely<{
            domains?: CompoundDomainResult[];
            relatedWords?: string[];
            checkedCount?: number;
            takenCount?: number;
            error?: string;
          }>(res);
          if (!parsed.ok || !parsed.data) {
            throw new Error(
              buildNonJsonErrorMessage(res, 'Unable to generate domain combinations.'),
            );
          }
          if (!res.ok) {
            throw new Error(parsed.data.error || 'Unable to generate domain combinations.');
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
      part1: { ...DEFAULT_COMPOUND_STATE.part1 },
      part2: { ...DEFAULT_COMPOUND_STATE.part2 },
      filters: {
        ...DEFAULT_COMPOUND_STATE.filters,
        extensions: [...DEFAULT_COMPOUND_STATE.filters.extensions],
      },
    });
    setResults([]);
    setRelatedWords([]);
    setHasGenerated(false);
    setErrorMessage(null);
    setIsGenerating(false);
    setShowSavedOnly(false);
  };

  const handleSwapParts = () => {
    setState((prev) => ({
      ...prev,
      part1: { ...prev.part2 },
      part2: { ...prev.part1 },
    }));
  };

  const handleApplyQuickPreset = (
    presetId: string,
    defaultSlot: 'part1' | 'part2',
  ) => {
    const targetSlot =
      presetId === 'corporate-prefixes' ? 'part1' : activePresetSlot || defaultSlot;
    setActivePresetSlot(targetSlot);
    setState((prev) => ({
      ...prev,
      [targetSlot]: {
        ...prev[targetSlot],
        sourceType: 'wordlist',
        presetId,
        seedWord: '',
      },
    }));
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
            ? prev.filters.extensions.filter((item) => item !== tld)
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

  const handleToggleSave = (item: CompoundDomainResult) => {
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
        localStorage.setItem(SAVED_DOMAINS_STORAGE_KEY, JSON.stringify(next));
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
      if (
        state.filters.availableOnly &&
        item.availabilityStatus === 'Taken'
      ) {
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

  const currentLengthLabel =
    LENGTH_OPTIONS.find((l) => l.id === state.filters.length)?.label ?? 'Any';
  const currentPopularityLabel =
    POPULARITY_OPTIONS.find((p) => p.id === state.filters.popularity)?.label ??
    'Any Popularity';
  const currentShortenLabel =
    SHORTEN_OPTIONS.find((s) => s.id === state.filters.shorten)?.label ?? 'Off';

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
            Compound Words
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
                  {(['two-word', 'description', 'geo'] as const).map((m) => {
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
              aria-label="How Compound Words domain generation works"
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
              ariaLabel="Compound Words engine details"
              role="dialog"
            >
              <div className="space-y-1.5 p-2 text-xs leading-relaxed text-muted-foreground">
                <p className="font-semibold text-foreground">
                  Two-Part Combinatorial Engine
                </p>
                <p>
                  Pair any word source in Part 1 with any source in Part 2—curated
                  prefixes, suffixes, industry topics, custom lists, or invented
                  syllables—then tune order, length, popularity, and shortening.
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
            <PartColumn
              slot="part1"
              label="Part 1"
              part={state.part1}
              otherSource={state.part2.sourceType}
              isTargetedForPresets={activePresetSlot === 'part1'}
              onFocusSlot={() => setActivePresetSlot('part1')}
              onChange={(nextPart1) =>
                setState((prev) => ({ ...prev, part1: nextPart1 }))
              }
              onSwapParts={handleSwapParts}
              onResetPart={() =>
                setState((prev) => ({
                  ...prev,
                  part1: { ...DEFAULT_COMPOUND_STATE.part1 },
                }))
              }
            />

            <PartColumn
              slot="part2"
              label="Part 2"
              part={state.part2}
              otherSource={state.part1.sourceType}
              isTargetedForPresets={activePresetSlot === 'part2'}
              onFocusSlot={() => setActivePresetSlot('part2')}
              onChange={(nextPart2) =>
                setState((prev) => ({ ...prev, part2: nextPart2 }))
              }
              onSwapParts={handleSwapParts}
              onResetPart={() =>
                setState((prev) => ({
                  ...prev,
                  part2: { ...DEFAULT_COMPOUND_STATE.part2 },
                }))
              }
            />
          </div>

          {/* Quick-Preset Tag Pills Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                Quick presets:
              </span>
              {QUICK_PRESET_TAGS.map((tag) => {
                const isActive =
                  (state.part1.sourceType === 'wordlist' &&
                    state.part1.presetId === tag.id) ||
                  (state.part2.sourceType === 'wordlist' &&
                    state.part2.presetId === tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleApplyQuickPreset(tag.id, tag.defaultSlot)}
                    aria-pressed={isActive}
                    className={`inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      isActive
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground'
                    }`}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-border bg-background p-0.5 text-[11px]">
              <span className="px-2 text-muted-foreground">Load into</span>
              {(['part1', 'part2'] as const).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setActivePresetSlot(slot)}
                  aria-pressed={activePresetSlot === slot}
                  className={`rounded-md px-2 py-1 font-medium transition-colors ${
                    activePresetSlot === slot
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {slot === 'part1' ? 'Part 1' : 'Part 2'}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Filter & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {/* Word Order Segmented Control */}
              <div
                role="group"
                aria-label="Word order"
                className="inline-flex h-9 items-center gap-0.5 rounded-lg border border-border bg-background p-0.5"
              >
                {(
                  [
                    { id: 'natural', label: 'Natural' },
                    { id: 'reversed', label: 'Reversed' },
                    { id: 'mixed', label: 'Mixed' },
                  ] as const
                ).map((opt) => {
                  const active = state.filters.wordOrder === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          filters: {
                            ...prev.filters,
                            wordOrder: opt.id as CompoundWordOrder,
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
                    {LENGTH_OPTIONS.map((opt) => {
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
                                length: opt.id as CompoundLengthOption,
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

              {/* Word Popularity Dropdown */}
              <div>
                <button
                  ref={popularityBtnRef}
                  type="button"
                  onClick={() => setPopularityMenuOpen((v) => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={popularityMenuOpen}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="text-muted-foreground">Popularity:</span>
                  <span>{currentPopularityLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </button>
                <PortalPopover
                  open={popularityMenuOpen}
                  onClose={() => setPopularityMenuOpen(false)}
                  triggerRef={popularityBtnRef}
                  minWidth={240}
                  maxWidth={290}
                  ariaLabel="Word popularity filter"
                  role="listbox"
                >
                  <div className="flex flex-col gap-0.5">
                    {POPULARITY_OPTIONS.map((opt) => {
                      const selected = state.filters.popularity === opt.id;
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
                                popularity: opt.id as CompoundPopularityOption,
                              },
                            }));
                            setPopularityMenuOpen(false);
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
                    {SHORTEN_OPTIONS.map((opt) => {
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
                                shorten: opt.id as CompoundShortenOption,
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

              {/* Extension Filter Dropdown */}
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
                      {EXTENSION_OPTIONS.map((tld) => {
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
            <span>Synthesizing two-word domain combinations...</span>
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
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
            Ready to generate
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Configure Part 1 and Part 2 above or pick a quick preset, then press
            Generate to synthesize deduplicated two-word domains.
          </p>
        </div>
      )}

      {!isGenerating && hasGenerated && visibleResults.length === 0 && (
        <div className="mx-auto max-w-xl rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center">
          <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
            No matching domains found
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
            {stats.checkedCount > 0
              ? `Checked ${stats.checkedCount} candidates (${stats.takenCount} taken). `
              : ''}
            Try expanding selected extensions, turning off the Available-only filter,
            or switching to Mixed word order.
          </p>
          <button
            type="button"
            onClick={() => {
              setState((prev) => ({
                ...prev,
                filters: { ...prev.filters, availableOnly: false },
              }));
              void runGenerate({
                ...state,
                filters: { ...state.filters, availableOnly: false },
              });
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
          {/* Results Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                <span className="font-mono tabular-nums">{visibleResults.length}</span>{' '}
                combinations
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

          {/* Related Keywords Strip */}
          {relatedWords.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2.5">
              <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                Related keywords:
              </span>
              {relatedWords.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    const nextState: CompoundWordsGeneratorState = {
                      ...state,
                      [activePresetSlot]: {
                        ...state[activePresetSlot],
                        sourceType: 'keyword',
                        seedWord: word,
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

          {/* Deduplicated Domain Results Grid */}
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
