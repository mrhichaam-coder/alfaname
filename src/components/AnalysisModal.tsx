import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
  Layers,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import {
  buildRegistrarUrls,
  TLDS,
  type AvailabilityStatus,
  type DeepAnalysis,
  type DomainIdea,
} from '../../shared/domainTypes.ts';

export type ReviewStage = 'Saved' | 'Shortlisted' | 'Finalist';

export interface AnalysisModalProps {
  idea: DomainIdea | null;
  analysis: DeepAnalysis | null;
  isLoading: boolean;
  error: string | null;
  isShortlisted: boolean;
  isGeneratingVariations: boolean;
  reviewStage?: ReviewStage;
  reviewNote?: string;
  onClose: () => void;
  onRetry: () => void;
  onToggleShortlist: (idea: DomainIdea) => void;
  onGenerateVariations: (idea: DomainIdea) => void;
  onUpdateReview?: (
    domain: string,
    patch: { stage?: ReviewStage; note?: string },
  ) => void;
  onBulkCheckTlds?: (domains: string[]) => void;
}

type ModalTab = 'overview' | 'extensions' | 'review';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const COPY_FEEDBACK_MS = 1500;
const REVIEW_STAGES: ReviewStage[] = ['Saved', 'Shortlisted', 'Finalist'];

const AVAILABILITY_META: Record<
  AvailabilityStatus,
  { label: string; description: string; badgeClass: string }
> = {
  Available: {
    label: 'Available (RDAP Checked)',
    description:
      'No active registry record found. Confirm pricing and register at a registrar.',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  },
  'Likely Available': {
    label: 'Likely Available (DNS Checked)',
    description:
      'No active DNS records found. Confirm live registration status at a registrar.',
    badgeClass:
      'bg-lime-400/20 text-neutral-900 border-lime-500/40 dark:text-[#E3FF00]',
  },
  Taken: {
    label: 'Registered / Taken',
    description:
      'Active registration detected. Check aftermarket listings or WHOIS for details.',
    badgeClass:
      'bg-neutral-200 text-neutral-700 border-neutral-300 dark:bg-[#1E1E1E] dark:text-neutral-300 dark:border-[#333333]',
  },
  Unknown: {
    label: 'Status Unknown',
    description:
      'Registry lookup was inconclusive. Verify directly with a registrar.',
    badgeClass:
      'bg-amber-500/15 text-amber-800 border-amber-500/30 dark:text-amber-300',
  },
  'Check Availability': {
    label: 'Check Availability (Unverified)',
    description: 'Confirm live registration status directly at a registrar.',
    badgeClass:
      'bg-neutral-100 text-neutral-700 border-neutral-300 dark:bg-[#181818] dark:text-neutral-300 dark:border-[#2E2E2E]',
  },
};

function isElementFocusable(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') {
    return false;
  }
  return el.getClientRects().length > 0;
}

function useLatestRef<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref;
}

function useClipboardCopy() {
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const [copyFailedValue, setCopyFailedValue] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearTimer();
    setCopiedValue(null);
    setCopyFailedValue(null);
  }, [clearTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  const copy = useCallback(
    async (value: string) => {
      clearTimer();
      try {
        if (!navigator.clipboard?.writeText) {
          throw new Error('Clipboard API unavailable');
        }
        await navigator.clipboard.writeText(value);
        setCopyFailedValue(null);
        setCopiedValue(value);
      } catch {
        setCopiedValue(null);
        setCopyFailedValue(value);
      }

      timerRef.current = window.setTimeout(() => {
        setCopiedValue((cur) => (cur === value ? null : cur));
        setCopyFailedValue((cur) => (cur === value ? null : cur));
        timerRef.current = null;
      }, COPY_FEEDBACK_MS);
    },
    [clearTimer],
  );

  return { copiedValue, copyFailedValue, copy, reset };
}

function useModalLifecycle(
  isOpen: boolean,
  onClose: () => void,
  panelRef: React.RefObject<HTMLDivElement | null>,
  initialFocusRef: React.RefObject<HTMLElement | null>,
) {
  const onCloseRef = useLatestRef(onClose);
  const previousFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFrame = window.requestAnimationFrame(() => {
      (initialFocusRef.current ?? panelRef.current)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;

      const panel = panelRef.current;
      if (!panel) return;

      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(isElementFocusable);

      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      const opener = previousFocusedRef.current;
      if (opener && opener.isConnected) opener.focus();
      previousFocusedRef.current = null;
    };
  }, [isOpen, onCloseRef, panelRef, initialFocusRef]);
}

function CopyIconButton({
  value,
  copiedValue,
  copyFailedValue,
  onCopy,
  ariaLabel,
  className = '',
  children,
}: {
  value: string;
  copiedValue: string | null;
  copyFailedValue: string | null;
  onCopy: (value: string) => void;
  ariaLabel: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => onCopy(value)}
      aria-label={ariaLabel}
      className={className}
    >
      {children}
      {copiedValue === value ? (
        <Check className="h-3.5 w-3.5 text-black dark:text-[#E3FF00]" />
      ) : copyFailedValue === value ? (
        <AlertCircle className="h-3.5 w-3.5 text-red-500" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

export function AnalysisModal({
  idea,
  analysis,
  isLoading,
  error,
  isShortlisted,
  isGeneratingVariations,
  reviewStage = 'Saved',
  reviewNote = '',
  onClose,
  onRetry,
  onToggleShortlist,
  onGenerateVariations,
  onUpdateReview,
  onBulkCheckTlds,
}: AnalysisModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('overview');
  const [noteDraft, setNoteDraft] = useState(reviewNote);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const { copiedValue, copyFailedValue, copy, reset: resetCopy } =
    useClipboardCopy();

  useEffect(() => {
    resetCopy();
    setActiveTab('overview');
    setNoteDraft(reviewNote);
  }, [idea?.domain, reviewNote, resetCopy]);

  useModalLifecycle(Boolean(idea), onClose, panelRef, closeButtonRef);

  const extensionRows = useMemo(() => {
    if (!idea) return [];
    const baseName = idea.name.toLowerCase().replace(/[^a-z0-9-]/g, '');
    return TLDS.map((tld) => {
      const candidate = `${baseName}${tld}`;
      return {
        tld,
        domain: candidate,
        isCurrent: candidate === idea.domain.toLowerCase(),
        urls: buildRegistrarUrls(candidate),
      };
    });
  }, [idea]);

  if (!idea) return null;

  const statusKey: AvailabilityStatus =
    idea.availabilityStatus ?? 'Check Availability';
  const statusMeta = AVAILABILITY_META[statusKey];
  const primaryUrls = buildRegistrarUrls(idea.domain);

  const handleCommitNote = () => {
    onUpdateReview?.(idea.domain, { note: noteDraft.trim() });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analysis-modal-title"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/75 backdrop-blur-xs"
        onClick={onClose}
      />

      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative z-10 flex h-[92dvh] max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-neutral-200 bg-white shadow-2xl focus:outline-none sm:h-auto sm:max-h-[90vh] sm:rounded-2xl dark:border-[#262626] dark:bg-[#0A0A0A]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5 dark:border-[#262626]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="analysis-modal-title"
                className="truncate font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-black sm:text-3xl dark:text-white"
              >
                <span>{idea.name}</span>
                <span className="font-medium text-neutral-400 dark:text-neutral-500">
                  {idea.tld}
                </span>
              </h2>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
            </div>

            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              <span>{idea.style}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Brandability {idea.brandabilityScore}/100
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                SEO {idea.seoScore}/100
              </span>
              {analysis && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Radio {analysis.radioTestScore}/100
                  </span>
                </>
              )}
            </p>
            <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">
              {idea.tagline}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onToggleShortlist(idea)}
              aria-pressed={isShortlisted}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors sm:h-9 sm:px-3 ${
                isShortlisted
                  ? 'border-black bg-[#E3FF00] text-black hover:bg-[#d2ec00] dark:border-[#E3FF00]'
                  : 'border-neutral-300 bg-white text-black hover:border-black hover:bg-neutral-100 dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]'
              }`}
            >
              <Star
                className="h-3.5 w-3.5"
                fill={isShortlisted ? 'currentColor' : 'none'}
              />
              <span className="hidden sm:inline">
                {isShortlisted ? 'Shortlisted' : 'Shortlist'}
              </span>
            </button>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close analysis modal"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-black sm:h-9 sm:w-9 dark:text-neutral-400 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* NameStation-style Sub-Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Domain analysis sections"
          className="flex items-center gap-1 overflow-x-auto whitespace-nowrap border-b border-neutral-200 bg-neutral-50/70 px-4 sm:px-6 dark:border-[#262626] dark:bg-[#101010]"
        >
          {(
            [
              { id: 'overview', label: 'Brand & Radio Test', icon: Sparkles },
              {
                id: 'extensions',
                label: `TLD Matrix (${extensionRows.length})`,
                icon: Globe,
              },
              { id: 'review', label: 'Shortlist & Notes', icon: Layers },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-semibold transition-colors sm:py-2.5 ${
                  active
                    ? 'border-black text-black dark:border-[#E3FF00] dark:text-[#E3FF00]'
                    : 'border-transparent text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="nf-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          {/* Registrar Strip */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-[#262626] dark:bg-[#111111]">
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              {statusMeta.description}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={primaryUrls.namecheap}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 text-xs font-medium text-black transition-colors hover:border-black hover:bg-[#E3FF00] dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                <span>Namecheap</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={primaryUrls.godaddy}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 text-xs font-medium text-black transition-colors hover:border-black hover:bg-[#E3FF00] dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                <span>GoDaddy</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={primaryUrls.whois}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 text-xs font-medium text-black transition-colors hover:border-black hover:bg-[#E3FF00] dark:border-[#333333] dark:bg-[#1A1A1A] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                <span>Whois</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {activeTab === 'overview' && (
            <>
              {isLoading && (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex flex-col items-center justify-center py-14 text-center"
                >
                  <Loader2 className="h-7 w-7 animate-spin text-black dark:text-[#E3FF00]" />
                  <p className="mt-3 text-sm font-medium text-black dark:text-white">
                    Running deep brandability analysis for {idea.domain}...
                  </p>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    Evaluating radio-test clarity, handles, and 3 visual identity directions
                  </p>
                </div>
              )}

              {!isLoading && error && (
                <div
                  role="alert"
                  className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/70 px-6 py-10 text-center dark:border-red-900/50 dark:bg-red-950/30"
                >
                  <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
                  <p className="mt-2.5 text-sm font-medium text-red-800 dark:text-red-200">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-4 inline-flex h-9 items-center rounded-lg bg-black px-4 text-xs font-semibold text-[#E3FF00] hover:bg-neutral-800 dark:bg-[#E3FF00] dark:text-black dark:hover:bg-[#d2ec00]"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {!isLoading && !error && analysis && (
                <div className="space-y-8">
                  <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-black dark:text-white">
                          <Volume2 className="h-4 w-4 text-black dark:text-[#E3FF00]" />
                          <span>Radio Test & Clarity</span>
                        </h3>
                        <span className="font-mono text-sm font-semibold tabular-nums text-black dark:text-[#E3FF00]">
                          {analysis.radioTestScore}/100
                        </span>
                      </div>
                      <div
                        role="meter"
                        aria-label="Radio test score"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={analysis.radioTestScore}
                        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-[#222222]"
                      >
                        <div
                          className="h-full rounded-full bg-black dark:bg-[#E3FF00]"
                          style={{ width: `${analysis.radioTestScore}%` }}
                        />
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                        {analysis.radioTestVerdict}
                      </p>
                      <div className="mt-3 border-t border-neutral-100 pt-3 dark:border-[#1F1F1F]">
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          Pronunciation:{' '}
                          <span className="font-mono font-medium text-black dark:text-white">
                            {analysis.phoneticSpelling}
                          </span>
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                          {analysis.pronunciationTip}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-black dark:text-white">
                          Suggested Social Handles
                        </h3>
                        <CopyIconButton
                          value={analysis.socialHandle}
                          copiedValue={copiedValue}
                          copyFailedValue={copyFailedValue}
                          onCopy={copy}
                          ariaLabel={`Copy primary handle ${analysis.socialHandle}`}
                          className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 hover:bg-[#E3FF00] dark:text-[#E3FF00] dark:no-underline dark:hover:underline"
                        >
                          <span>{analysis.socialHandle}</span>
                        </CopyIconButton>
                      </div>
                      <div className="mt-3 divide-y divide-neutral-100 border-y border-neutral-100 dark:divide-[#1F1F1F] dark:border-[#1F1F1F]">
                        {analysis.socialPlatforms.map((item) => (
                          <div
                            key={`${item.platform}-${item.handleFormat}`}
                            className="flex items-start justify-between gap-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-black dark:text-white">
                                {item.platform}
                                <span className="ml-2 font-mono text-neutral-500 dark:text-neutral-400">
                                  {item.handleFormat}
                                </span>
                              </p>
                              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                                {item.tip}
                              </p>
                            </div>
                            <CopyIconButton
                              value={item.handleFormat}
                              copiedValue={copiedValue}
                              copyFailedValue={copyFailedValue}
                              onCopy={copy}
                              ariaLabel={`Copy ${item.handleFormat}`}
                              className="shrink-0 rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-black dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  <section className="border-t border-neutral-200 pt-6 dark:border-[#262626]">
                    <h3 className="text-sm font-semibold text-black dark:text-white">
                      3 Visual Brand Directions
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                      {analysis.brandDirections.map((dir, index) => (
                        <div
                          key={`${dir.title}-${index}`}
                          className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-[#262626] dark:bg-[#111111]"
                        >
                          <div>
                            <p className="font-mono text-[11px] tabular-nums text-neutral-400">
                              {String(index + 1).padStart(2, '0')}
                            </p>
                            <h4 className="mt-1 font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
                              {dir.title}
                            </h4>
                            <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                              {dir.mood}
                            </p>
                          </div>
                          <div className="mt-4">
                            <div className="grid grid-cols-4 gap-1.5">
                              {dir.palette.map((hex, hexIndex) => (
                                <button
                                  key={`${dir.title}-${hex}-${hexIndex}`}
                                  type="button"
                                  onClick={() => copy(hex)}
                                  title={`Copy ${hex}`}
                                  className="group flex flex-col items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-black dark:focus-visible:outline-[#E3FF00]"
                                >
                                  <span
                                    className="block h-10 w-full rounded-md border border-black/10 dark:border-white/10"
                                    style={{ backgroundColor: hex }}
                                  />
                                  <span className="font-mono text-[10px] uppercase text-neutral-500 dark:text-neutral-400">
                                    {copiedValue === hex ? 'Copied' : hex.slice(1)}
                                  </span>
                                </button>
                              ))}
                            </div>
                            <p className="mt-3 border-t border-neutral-200 pt-2.5 text-xs text-neutral-600 dark:border-[#262626] dark:text-neutral-400">
                              <span className="font-medium text-black dark:text-white">
                                Type:{' '}
                              </span>
                              {dir.fontVibe}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="grid grid-cols-1 gap-6 border-t border-neutral-200 pt-6 md:grid-cols-2 dark:border-[#262626]">
                    <div>
                      <h3 className="text-sm font-semibold text-black dark:text-white">
                        Key Strengths
                      </h3>
                      <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                        {analysis.strengths.map((s, i) => (
                          <li key={`${i}-${s}`} className="flex gap-2">
                            <span className="font-mono font-bold text-black dark:text-[#E3FF00]">
                              +
                            </span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-black dark:text-white">
                        Considerations & Risks
                      </h3>
                      <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
                        {analysis.risks.map((r, i) => (
                          <li key={`${i}-${r}`} className="flex gap-2">
                            <span className="font-mono font-bold text-neutral-500 dark:text-neutral-400">
                              !
                            </span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>
                </div>
              )}
            </>
          )}

          {activeTab === 'extensions' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-black dark:text-white">
                    Companion TLD Matrix for “{idea.name}”
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Copy the full set for bulk checking or open individual registrars.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copy(extensionRows.map((r) => r.domain).join('\n'))
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 px-3 text-xs font-semibold text-black hover:bg-neutral-100 dark:border-[#333333] dark:text-white dark:hover:bg-[#1A1A1A]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy all TLDs</span>
                  </button>
                  {onBulkCheckTlds && (
                    <button
                      type="button"
                      onClick={() =>
                        onBulkCheckTlds(extensionRows.map((r) => r.domain))
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E3FF00] px-3 text-xs font-semibold text-black hover:bg-[#d2ec00]"
                    >
                      <span>Bulk check</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-[#262626] dark:border-[#262626]">
                {extensionRows.map((row) => (
                  <div
                    key={row.domain}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-black dark:text-white">
                        {row.domain}
                      </span>
                      {row.isCurrent && (
                        <span className="rounded bg-[#E3FF00] px-1.5 py-0.5 text-[10px] font-bold text-black">
                          Selected
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <CopyIconButton
                        value={row.domain}
                        copiedValue={copiedValue}
                        copyFailedValue={copyFailedValue}
                        onCopy={copy}
                        ariaLabel={`Copy ${row.domain}`}
                        className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-black dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
                      />
                      <a
                        href={row.urls.namecheap}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-neutral-700 hover:text-black dark:text-neutral-300 dark:hover:text-[#E3FF00]"
                      >
                        <span>Check</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'review' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-black dark:text-white">
                  Shortlist Stage
                </h3>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  Move candidates through review stages before registering.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {REVIEW_STAGES.map((stage) => {
                    const selected = reviewStage === stage;
                    return (
                      <button
                        key={stage}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          onUpdateReview?.(idea.domain, { stage })
                        }
                        className={`inline-flex h-9 items-center rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-black bg-[#E3FF00] text-black dark:border-[#E3FF00]'
                            : 'border-neutral-300 bg-white text-neutral-700 hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-neutral-300'
                        }`}
                      >
                        {stage}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="domain-review-note"
                  className="flex items-center gap-1.5 text-sm font-semibold text-black dark:text-white"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  <span>Stakeholder / Naming Notes</span>
                </label>
                <textarea
                  id="domain-review-note"
                  rows={4}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  onBlur={handleCommitNote}
                  placeholder="Add trademark thoughts, client feedback, or positioning notes..."
                  className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:text-sm dark:border-[#2E2E2E] dark:bg-[#111111] dark:text-white dark:focus:border-[#E3FF00]"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleCommitNote}
                    className="inline-flex h-10 items-center rounded-lg bg-black px-4 text-xs font-semibold text-[#E3FF00] sm:h-8 sm:px-3 dark:bg-[#E3FF00] dark:text-black"
                  >
                    Save note
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-neutral-200 bg-neutral-50 px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-3.5 dark:border-[#262626] dark:bg-[#111111]">
          <button
            type="button"
            onClick={() => {
              onGenerateVariations(idea);
              onClose();
            }}
            disabled={isGeneratingVariations}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#E3FF00] px-3.5 text-xs font-semibold text-black transition-colors hover:bg-[#d2ec00] disabled:opacity-60 sm:h-9"
          >
            {isGeneratingVariations ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <GitBranch className="h-3.5 w-3.5" />
            )}
            <span>Generate variations like this</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-lg px-4 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-200/70 hover:text-black sm:h-9 dark:text-neutral-300 dark:hover:bg-[#1A1A1A] dark:hover:text-white"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}