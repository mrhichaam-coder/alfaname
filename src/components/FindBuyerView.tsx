import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Globe,
  History,
  Loader2,
  Mail,
  MapPin,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { GeoMapsBuyerPanel } from './GeoMapsBuyerPanel.tsx';
import { escapeCsvCell } from '../../shared/domainTypes.ts';
import {
  BUYER_HOSTNAME_REGEX,
  extractDomainKeywords,
  normalizeBuyerDomain,
  normalizeKeywordList,
  sanitizeExternalUrl,
  type AffordabilityLevel,
  type BuyerCandidate,
  type FindBuyersResponse,
} from '../../shared/buyerFinderTypes.ts';
import { buildNonJsonErrorMessage, readJsonSafely } from '../utils/safeJson.ts';

type BuyerSortKey = 'rank' | 'usesName' | 'affordability' | 'leadership';

const HISTORY_STORAGE_KEY = 'alfaname-buyer-history';
const MAX_HISTORY_ITEMS = 6;
const QUICK_TRY_DOMAINS = [
  'ColdRealty.com',
  'ScanToon.com',
  'LiteEarn.com',
  'MouseHost.com',
] as const;

function loadHistory(): FindBuyersResponse[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: FindBuyersResponse[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

function ScoreBar({ score, accent = false }: { score: number; accent?: boolean }) {
  const safe = Math.max(0, Math.min(100, Math.round(score)));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
      <div
        className={`h-full rounded-full transition-all duration-300 ${
          accent
            ? 'bg-black dark:bg-[#E3FF00]'
            : safe >= 75
              ? 'bg-emerald-600 dark:bg-[#E3FF00]'
              : safe >= 50
                ? 'bg-neutral-800 dark:bg-white/75'
                : 'bg-neutral-400 dark:bg-white/35'
        }`}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

function BuyerCard({
  buyer,
  targetDomain,
  displayRank,
  highlightedTopic,
}: {
  buyer: BuyerCandidate;
  targetDomain: string;
  displayRank: number;
  highlightedTopic: BuyerSortKey;
}) {
  const [pitchOpen, setPitchOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'subject' | 'body' | null>(null);

  const safeWebsiteUrl = sanitizeExternalUrl(buyer.websiteUrl) ?? '#';

  const copyText = async (text: string, field: 'subject' | 'body') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const isTopRank = displayRank === 1;

  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-colors dark:border-[#242424] dark:bg-[#0D0D0D]">
      {/* Card Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 p-5 sm:flex-row sm:items-start dark:border-white/10">
        <div className="flex min-w-0 items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-[family-name:var(--font-mono)] text-sm font-bold tabular-nums ${
              isTopRank
                ? 'bg-[#E3FF00] text-black'
                : 'border border-neutral-300 bg-neutral-100 text-neutral-900 dark:border-white/15 dark:bg-white/8 dark:text-white'
            }`}
            aria-label={`Rank ${displayRank}`}
          >
            #{displayRank}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h3 className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-neutral-950 dark:text-white">
                {buyer.companyName}
              </h3>
              <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-800 dark:border-[#E3FF00]/30 dark:bg-[#E3FF00]/10 dark:text-[#E3FF00]">
                {buyer.tier}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
              {safeWebsiteUrl !== '#' ? (
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-[family-name:var(--font-mono)] font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-black dark:text-white/90 dark:decoration-white/25 dark:hover:text-[#E3FF00] dark:hover:decoration-[#E3FF00]"
                >
                  <span>{buyer.currentDomain}</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                </a>
              ) : (
                <span className="font-[family-name:var(--font-mono)]">{buyer.currentDomain}</span>
              )}
              <span aria-hidden="true">·</span>
              <span>{buyer.industry}</span>
              <span aria-hidden="true">·</span>
              <span>{buyer.location}</span>
            </div>

            <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              <span className="font-semibold text-black dark:text-white">
                Why better off with {targetDomain}:
              </span>{' '}
              {buyer.whyBetterOff}
            </p>
          </div>
        </div>

        {/* Overall Fit Score */}
        <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Buyer Fit
          </div>
          <div className="flex items-baseline gap-0.5 font-[family-name:var(--font-mono)] tabular-nums">
            <span className="text-3xl font-bold leading-none text-neutral-950 dark:text-[#E3FF00]">
              {buyer.overallScore}
            </span>
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">/100</span>
          </div>
        </div>
      </div>

      {/* Developed Website Bar */}
      {safeWebsiteUrl !== '#' && (
        <div className="flex flex-col justify-between gap-2.5 border-b border-neutral-200 bg-neutral-50/80 px-5 py-3 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#0A0A0A]">
          <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
            <Globe
              className={`mt-0.5 h-4 w-4 shrink-0 sm:mt-0 ${
                buyer.websiteStatus?.isLive
                  ? 'text-emerald-600 dark:text-[#E3FF00]'
                  : 'text-neutral-400 dark:text-neutral-500'
              }`}
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Developed Website
                </span>
                {buyer.websiteStatus ? (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      buyer.websiteStatus.isLive
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-[#E3FF00]/15 dark:text-[#E3FF00]'
                        : 'bg-neutral-200 text-neutral-600 dark:bg-white/10 dark:text-neutral-400'
                    }`}
                  >
                    {buyer.websiteStatus.isLive ? 'Live Site' : 'Unreachable'}
                  </span>
                ) : null}
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-[family-name:var(--font-mono)] text-xs font-semibold text-neutral-950 underline decoration-neutral-300 underline-offset-2 hover:decoration-black dark:text-white dark:decoration-white/25 dark:hover:text-[#E3FF00] dark:hover:decoration-[#E3FF00]"
                >
                  {safeWebsiteUrl.replace(/\/$/, '')}
                </a>
              </div>
              {buyer.websiteStatus?.pageTitle && (
                <p className="truncate text-[11px] text-neutral-600 dark:text-neutral-400">
                  {buyer.websiteStatus.pageTitle}
                </p>
              )}
            </div>
          </div>

          <a
            href={safeWebsiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-[11px] font-semibold text-neutral-900 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
          >
            <span>Visit Website</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {/* The 3 Outbound Research Topics */}
      <div className="grid grid-cols-1 divide-y divide-neutral-200 lg:grid-cols-3 lg:divide-x lg:divide-y-0 dark:divide-white/10">
        {/* Topic 1: Who Uses the Name */}
        <section
          className={`flex flex-col gap-2.5 p-5 transition-colors ${
            highlightedTopic === 'usesName'
              ? 'bg-[#E3FF00]/10 dark:bg-[#E3FF00]/[0.06]'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 shrink-0 text-black dark:text-[#E3FF00]" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                1. Uses the Name
              </h4>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-bold tabular-nums text-neutral-900 dark:text-[#E3FF00]">
              {buyer.usesName.score}
            </span>
          </div>

          <ScoreBar score={buyer.usesName.score} accent={highlightedTopic === 'usesName'} />

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-neutral-900 underline decoration-[#D8F200] decoration-2 underline-offset-4 dark:text-[#E3FF00]/90 dark:no-underline">
              {buyer.usesName.matchType}
            </span>
            {buyer.usesName.matchedKeywords && buyer.usesName.matchedKeywords.length > 0 && (
              <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-neutral-700 dark:bg-white/10 dark:text-neutral-200">
                {buyer.usesName.matchedKeywords.join(', ')}
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            {buyer.usesName.summary}
          </p>

          {buyer.usesName.signals.length > 0 && (
            <ul className="mt-auto space-y-1.5 pt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
              {buyer.usesName.signals.map((sig, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-neutral-400 dark:bg-[#E3FF00]/70" />
                  <span>{sig}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Topic 2: Who Could Afford It */}
        <section
          className={`flex flex-col gap-2.5 p-5 transition-colors ${
            highlightedTopic === 'affordability'
              ? 'bg-[#E3FF00]/10 dark:bg-[#E3FF00]/[0.06]'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 shrink-0 text-black dark:text-[#E3FF00]" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                2. Could Afford It
              </h4>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-bold tabular-nums text-neutral-900 dark:text-[#E3FF00]">
              {buyer.affordability.score}
            </span>
          </div>

          <ScoreBar score={buyer.affordability.score} accent={highlightedTopic === 'affordability'} />

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            <span
              className={`font-bold ${
                buyer.affordability.level === 'High'
                  ? 'text-emerald-700 dark:text-[#E3FF00]'
                  : buyer.affordability.level === 'Medium'
                    ? 'text-neutral-900 dark:text-white'
                    : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {buyer.affordability.level} Capacity
            </span>
            <span aria-hidden="true" className="text-neutral-400">·</span>
            <span className="text-neutral-600 dark:text-neutral-400">
              {buyer.affordability.companyStage}
            </span>
            <span aria-hidden="true" className="text-neutral-400">·</span>
            <span className="text-neutral-600 dark:text-neutral-400">
              {buyer.affordability.estimatedSize}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            {buyer.affordability.summary}
          </p>

          {buyer.affordability.signals.length > 0 && (
            <ul className="mt-auto space-y-1.5 pt-1 text-[11px] text-neutral-600 dark:text-neutral-400">
              {buyer.affordability.signals.map((sig, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-neutral-400 dark:bg-[#E3FF00]/70" />
                  <span>{sig}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Topic 3: Who Runs It */}
        <section
          className={`flex flex-col gap-2.5 p-5 transition-colors ${
            highlightedTopic === 'leadership'
              ? 'bg-[#E3FF00]/10 dark:bg-[#E3FF00]/[0.06]'
              : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-black dark:text-[#E3FF00]" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
                3. Who Runs It
              </h4>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-bold tabular-nums text-neutral-900 dark:text-[#E3FF00]">
              {buyer.leadership.score}
            </span>
          </div>

          <ScoreBar score={buyer.leadership.score} accent={highlightedTopic === 'leadership'} />

          <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            {buyer.leadership.summary}
          </p>

          <div className="mt-auto space-y-2 pt-1">
            {buyer.leadership.decisionMakers.length > 0 ? (
              buyer.leadership.decisionMakers.map((dm, idx) => {
                const safeProfile = sanitizeExternalUrl(dm.profileUrl);
                const linkedinLookup = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
                  `${dm.name} ${buyer.companyName}`,
                )}`;
                return (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-neutral-950 dark:text-white">
                        {dm.name}
                      </div>
                      <div className="truncate text-[11px] text-neutral-600 dark:text-neutral-400">
                        {dm.role}
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-neutral-500 dark:text-neutral-500">
                        {dm.channelHint}
                      </div>
                    </div>
                    <a
                      href={safeProfile ?? linkedinLookup}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={safeProfile ? `Open profile for ${dm.name}` : `Search ${dm.name} on LinkedIn`}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-neutral-300 bg-white px-2 text-[10px] font-semibold text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white/85 dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                    >
                      <span>{safeProfile ? 'Profile' : 'Find'}</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                );
              })
            ) : (
              <a
                href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
                  `${buyer.companyName} founder CEO`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-neutral-50 px-3 text-[11px] font-semibold text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white/85 dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                <Search className="h-3 w-3" />
                <span>Search Public Leadership</span>
              </a>
            )}
          </div>
        </section>
      </div>

      {/* Outbound Pitch Draft Drawer */}
      <div className="border-t border-neutral-200 bg-neutral-50/70 px-5 py-3 dark:border-white/10 dark:bg-[#080808]">
        <button
          type="button"
          onClick={() => setPitchOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-neutral-800 transition-colors hover:text-black dark:text-neutral-200 dark:hover:text-[#E3FF00]"
        >
          <span className="inline-flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 text-neutral-600 dark:text-[#E3FF00]" />
            <span>Personalized Outbound Pitch Draft</span>
          </span>
          {pitchOpen ? (
            <ChevronUp className="h-4 w-4 text-neutral-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-neutral-500" />
          )}
        </button>

        {pitchOpen && (
          <div className="mt-3 space-y-2.5 rounded-xl border border-neutral-200 bg-white p-4 dark:border-white/10 dark:bg-[#111111]">
            <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-2.5 dark:border-white/10">
              <div className="min-w-0 text-xs">
                <span className="font-semibold text-neutral-500 dark:text-neutral-400">
                  Subject:{' '}
                </span>
                <span className="font-medium text-neutral-950 dark:text-white">
                  {buyer.suggestedPitch.subject}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void copyText(buyer.suggestedPitch.subject, 'subject')}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-neutral-300 bg-neutral-50 px-2.5 text-[11px] font-semibold text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                {copiedField === 'subject' ? (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {buyer.suggestedPitch.body}
            </pre>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => void copyText(buyer.suggestedPitch.body, 'body')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-black px-3 text-xs font-semibold text-white transition-colors hover:bg-[#E3FF00] hover:text-black dark:bg-[#E3FF00] dark:text-black dark:hover:bg-[#d2ec00]"
              >
                {copiedField === 'body' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Pitch Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Email Draft</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

function getInitialBuyerMode(): 'brand' | 'geo' {
  if (typeof window === 'undefined') return 'brand';
  const params = new URLSearchParams(window.location.search);
  return params.get('mode') === 'geo' ? 'geo' : 'brand';
}

export function FindBuyerView() {
  const [buyerMode, setBuyerMode] = useState<'brand' | 'geo'>(getInitialBuyerMode);
  const [domainInput, setDomainInput] = useState('');
  const [keywordsInput, setKeywordsInput] = useState('');
  const [keywordsEdited, setKeywordsEdited] = useState(false);
  const [maxResults, setMaxResults] = useState<4 | 6 | 8>(6);

  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FindBuyersResponse | null>(null);
  const [history, setHistory] = useState<FindBuyersResponse[]>(loadHistory);

  const [sortKey, setSortKey] = useState<BuyerSortKey>('rank');
  const [affordabilityFilter, setAffordabilityFilter] = useState<'All' | AffordabilityLevel>('All');

  const abortRef = useRef<AbortController | null>(null);

  const handleDomainChange = (nextVal: string) => {
    setDomainInput(nextVal);
    if (!keywordsEdited) {
      const normalizedCheck = normalizeBuyerDomain(nextVal);
      if (normalizedCheck.length >= 4 && normalizedCheck.includes('.')) {
        const extracted = extractDomainKeywords(nextVal);
        setKeywordsInput(extracted.join(', '));
      } else if (!nextVal.trim()) {
        setKeywordsInput('');
      }
    }
  };

  const runResearch = async (overrideDomain?: string) => {
    const raw = overrideDomain ?? domainInput;
    const normalized = normalizeBuyerDomain(raw);
    if (!BUYER_HOSTNAME_REGEX.test(normalized)) {
      setError('Enter a valid domain name such as coldrealty.com.');
      return;
    }

    const activeKeywords = overrideDomain
      ? extractDomainKeywords(overrideDomain)
      : (() => {
          const parsedKw = normalizeKeywordList(keywordsInput ? [keywordsInput] : []);
          return parsedKw.length > 0 ? parsedKw : extractDomainKeywords(raw);
        })();

    if (overrideDomain) {
      setDomainInput(overrideDomain);
      setKeywordsInput(activeKeywords.join(', '));
      setKeywordsEdited(false);
    } else if (!keywordsInput.trim() && activeKeywords.length > 0) {
      setKeywordsInput(activeKeywords.join(', '));
    }

    setError(null);
    setIsSearching(true);
    setSortKey('rank');
    setAffordabilityFilter('All');

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/domains/find-buyers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          domain: normalized,
          keywords: activeKeywords.length > 0 ? activeKeywords : undefined,
          maxResults,
        }),
      });

      const parsed = await readJsonSafely<FindBuyersResponse & { error?: string }>(res);
      if (!parsed.ok || !parsed.data) {
        throw new Error(
          buildNonJsonErrorMessage(res, 'Could not complete outbound buyer research.'),
        );
      }
      if (!res.ok) {
        throw new Error(parsed.data.error || 'Could not complete outbound buyer research.');
      }

      const data = parsed.data;
      setResult(data);

      const nextHistory = [
        data,
        ...history.filter((item) => item.domain.toLowerCase() !== data.domain.toLowerCase()),
      ].slice(0, MAX_HISTORY_ITEMS);
      setHistory(nextHistory);
      saveHistory(nextHistory);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(
        err instanceof Error ? err.message : 'Unable to research buyers right now. Please retry.',
      );
    } finally {
      if (abortRef.current === controller) {
        setIsSearching(false);
      }
    }
  };

  const displayedBuyers = useMemo(() => {
    if (!result) return [];
    const filtered = result.buyers.filter((b) =>
      affordabilityFilter === 'All' ? true : b.affordability.level === affordabilityFilter,
    );
    const sorted = [...filtered];
    if (sortKey === 'usesName') {
      sorted.sort((a, b) => b.usesName.score - a.usesName.score);
    } else if (sortKey === 'affordability') {
      sorted.sort((a, b) => b.affordability.score - a.affordability.score);
    } else if (sortKey === 'leadership') {
      sorted.sort((a, b) => b.leadership.score - a.leadership.score);
    } else {
      sorted.sort((a, b) => a.rank - b.rank);
    }
    return sorted;
  }, [result, sortKey, affordabilityFilter]);

  const highAffordCount = useMemo(
    () => result?.buyers.filter((b) => b.affordability.level === 'High').length ?? 0,
    [result],
  );
  const directUpgradeCount = useMemo(
    () =>
      result?.buyers.filter(
        (b) =>
          b.usesName.matchType === 'Exact Match (Other TLD)' ||
          b.usesName.matchType === 'Modifier / Prefix-Suffix',
      ).length ?? 0,
    [result],
  );

  const exportCsv = () => {
    if (!result || displayedBuyers.length === 0) return;
    const headers = [
      'Rank',
      'Company',
      'Current Domain',
      'Website',
      'Website Status',
      'Website Title',
      'Industry',
      'Location',
      'Overall Score',
      'Tier',
      '1. Uses Name Score',
      'Match Type',
      'Matched Keywords',
      '2. Affordability Score',
      'Affordability Level',
      'Company Stage',
      '3. Leadership Score',
      'Decision Makers',
      'Why Better Off',
      'Pitch Subject',
    ];
    const rows = displayedBuyers.map((b, idx) => [
      String(idx + 1),
      b.companyName,
      b.currentDomain,
      b.websiteUrl,
      b.websiteStatus ? (b.websiteStatus.isLive ? 'Live' : 'Unreachable') : 'Unchecked',
      b.websiteStatus?.pageTitle ?? '',
      b.industry,
      b.location,
      String(b.overallScore),
      b.tier,
      String(b.usesName.score),
      b.usesName.matchType,
      (b.usesName.matchedKeywords ?? []).join(', '),
      String(b.affordability.score),
      b.affordability.level,
      b.affordability.companyStage,
      String(b.leadership.score),
      b.leadership.decisionMakers.map((d) => `${d.name} (${d.role})`).join('; '),
      b.whyBetterOff,
      b.suggestedPitch.subject,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `alfaname-buyers-${result.domain}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {/* Page Hero Header */}
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-[#E3FF00]/90">
          {buyerMode === 'geo' ? (
            <>
              <MapPin className="h-3.5 w-3.5" />
              <span>Google Maps Geo Buyer Finder</span>
            </>
          ) : (
            <>
              <Building2 className="h-3.5 w-3.5" />
              <span>Outbound Buyer Intelligence</span>
            </>
          )}
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
          Find a Buyer
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {buyerMode === 'geo' ? (
            <>
              Discover verified local business buyers for your{' '}
              <strong className="text-neutral-900 dark:text-white">geo domain name</strong> using{' '}
              <strong className="text-neutral-900 dark:text-white">Google Maps only</strong>, with
              public contact emails extracted directly from each business website.
            </>
          ) : (
            <>
              Research real companies that would be better off owning your domain. Every prospect is
              ranked across{' '}
              <strong className="text-neutral-900 dark:text-white">who uses the name</strong>,{' '}
              <strong className="text-neutral-900 dark:text-white">who could afford it</strong>, and{' '}
              <strong className="text-neutral-900 dark:text-white">who runs it</strong>.
            </>
          )}
        </p>

        {/* Buyer Finder Mode Switcher */}
        <div
          role="tablist"
          aria-label="Buyer finder mode"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-white/10 dark:bg-white/[0.04]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={buyerMode === 'brand'}
            onClick={() => setBuyerMode('brand')}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-bold transition-colors ${
              buyerMode === 'brand'
                ? 'bg-[#E3FF00] text-black shadow-xs'
                : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            <span>Brand / Startup Buyers</span>
            <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px] font-semibold dark:bg-white/10">
              Google Search
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={buyerMode === 'geo'}
            onClick={() => setBuyerMode('geo')}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-bold transition-colors ${
              buyerMode === 'geo'
                ? 'bg-[#E3FF00] text-black shadow-xs'
                : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Geo Domain Buyers</span>
            <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px] font-semibold dark:bg-white/10">
              Google Maps + Emails
            </span>
          </button>
        </div>
      </header>

      {buyerMode === 'geo' ? (
        <GeoMapsBuyerPanel />
      ) : (
        <>
          {/* Search Form Card */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runResearch();
            }}
            className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:p-6 dark:border-[#242424] dark:bg-[#0D0D0D]"
          >
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[1.4fr_1.1fr_0.65fr_auto] md:items-end">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Domain to Sell
            </span>
            <input
              type="text"
              value={domainInput}
              onChange={(e) => handleDomainChange(e.target.value)}
              placeholder="e.g. ColdRealty.com"
              className="h-11 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 font-[family-name:var(--font-mono)] text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Domain Keywords
            </span>
            <input
              type="text"
              value={keywordsInput}
              onChange={(e) => {
                setKeywordsInput(e.target.value);
                setKeywordsEdited(Boolean(e.target.value.trim()));
              }}
              placeholder="auto: cold, realty"
              className="h-11 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 font-[family-name:var(--font-mono)] text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Prospects
            </span>
            <select
              value={maxResults}
              onChange={(e) => setMaxResults(Number(e.target.value) as 4 | 6 | 8)}
              className="h-11 w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3 text-sm font-medium text-neutral-950 focus:border-black focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141414] dark:text-white dark:focus:border-[#E3FF00]"
            >
              <option value={4}>Top 4</option>
              <option value={6}>Top 6</option>
              <option value={8}>Top 8</option>
            </select>
          </label>

          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#E3FF00] px-5 text-sm font-bold text-black transition-colors hover:bg-[#d2ec00] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSearching ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Researching…</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>Find Buyers</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Try Domains */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-3.5 text-xs dark:border-white/10">
          <span className="text-neutral-500 dark:text-neutral-400">Quick test:</span>
          {QUICK_TRY_DOMAINS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => void runResearch(sample)}
              disabled={isSearching}
              className="rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] font-medium text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black disabled:opacity-50 dark:border-white/12 dark:bg-white/[0.04] dark:text-neutral-200 dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
            >
              {sample}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* 3-Topic Methodology Cards (visible before first search) */}
      {!result && !isSearching && (
        <section
          aria-label="How buyer ranking works"
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          {[
            {
              num: '01',
              icon: Target,
              title: 'Who Uses the Name',
              weight: '40% weight',
              desc: 'Finds companies on weaker TLDs (.io, .co, .net), prefix/suffix variants, product names, or exact category phrases that would gain instant trust from upgrading.',
            },
            {
              num: '02',
              icon: TrendingUp,
              title: 'Who Could Afford It',
              weight: '35% weight',
              desc: 'Evaluates public signals such as company stage, funding activity, estimated team size, and commercial pricing to prioritize buyers with real acquisition budget.',
            },
            {
              num: '03',
              icon: Users,
              title: 'Who Runs It',
              weight: '25% weight',
              desc: 'Identifies publicly named founders, CEOs, CMOs, and marketing leaders with verified public profile links and a ready-to-copy outbound pitch draft.',
            },
          ].map((topic) => {
            const Icon = topic.icon;
            return (
              <div
                key={topic.num}
                className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#242424] dark:bg-[#0D0D0D]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 bg-[#E3FF00] text-black">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                    {topic.num} · {topic.weight}
                  </span>
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-neutral-950 dark:text-white">
                  {topic.title}
                </h2>
                <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {topic.desc}
                </p>
              </div>
            );
          })}
        </section>
      )}

      {/* Loading Progress Skeleton */}
      {isSearching && (
        <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-[#242424] dark:bg-[#0D0D0D]">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-black dark:text-[#E3FF00]" />
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-sm font-bold text-neutral-950 dark:text-white">
                Running outbound buyer research…
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Scanning name matches, affordability signals, and public leadership. This typically takes 8–20 seconds.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 pt-2 md:grid-cols-3">
            {[
              '1. Finding who uses the name…',
              '2. Checking who could afford it…',
              '3. Identifying who runs it & ranking…',
            ].map((label) => (
              <div
                key={label}
                className="animate-pulse rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs font-medium text-neutral-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-300"
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results View */}
      {result && !isSearching && (
        <div className="space-y-5">
          {/* Executive Summary + KPI Bar */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#242424] dark:bg-[#0D0D0D]">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-neutral-950 dark:text-white">
                    Buyer Report for{' '}
                    <span className="font-[family-name:var(--font-mono)] underline decoration-[#E3FF00] decoration-3 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                      {result.domain}
                    </span>
                  </h2>
                  {result.grounded && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-[#E3FF00]/30 dark:bg-[#E3FF00]/10 dark:text-[#E3FF00]">
                      <Sparkles className="h-2.5 w-2.5" />
                      <span>Google Search Grounded</span>
                    </span>
                  )}
                </div>
                {result.keywords && result.keywords.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span>Keywords:</span>
                    {result.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold text-neutral-900 dark:border-white/15 dark:bg-white/10 dark:text-white"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
                <p className="max-w-3xl text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {result.executiveSummary}
                </p>
              </div>

              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-neutral-50 px-3.5 text-xs font-semibold text-neutral-900 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-4 dark:border-white/10">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Ranked Buyers
                </div>
                <div className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-neutral-950 dark:text-white">
                  {result.buyers.length}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Direct Upgrades
                </div>
                <div className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-neutral-950 dark:text-[#E3FF00]">
                  {directUpgradeCount}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  High Affordability
                </div>
                <div className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-emerald-700 dark:text-[#E3FF00]">
                  {highAffordCount}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  Live Websites
                </div>
                <div className="mt-0.5 font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-emerald-700 dark:text-[#E3FF00]">
                  {result.buyers.filter((b) => b.websiteStatus?.isLive).length}/{result.buyers.length}
                </div>
              </div>
            </div>
          </div>

          {/* Sort & Filter Controls */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-white/10 dark:bg-white/[0.04]">
              {(
                [
                  { id: 'rank', label: 'Overall Rank' },
                  { id: 'usesName', label: '1. Uses Name' },
                  { id: 'affordability', label: '2. Affordability' },
                  { id: 'leadership', label: '3. Who Runs It' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSortKey(tab.id)}
                  className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    sortKey === tab.id
                      ? 'bg-[#E3FF00] text-black shadow-xs'
                      : 'text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-neutral-500 dark:text-neutral-400">
                Affordability:
              </span>
              {(['All', 'High', 'Medium', 'Low'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setAffordabilityFilter(lvl)}
                  className={`h-7 rounded-md border px-2.5 text-[11px] font-semibold transition-colors ${
                    affordabilityFilter === lvl
                      ? 'border-black bg-black text-white dark:border-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                      : 'border-neutral-300 bg-white text-neutral-700 hover:border-black dark:border-white/15 dark:bg-white/5 dark:text-neutral-300 dark:hover:border-white/40'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Ranked Buyer Cards */}
          {displayedBuyers.length > 0 ? (
            <div className="space-y-4">
              {displayedBuyers.map((buyer, idx) => (
                <BuyerCard
                  key={`${buyer.companyName}-${buyer.currentDomain}`}
                  buyer={buyer}
                  targetDomain={result.domain}
                  displayRank={sortKey === 'rank' ? buyer.rank : idx + 1}
                  highlightedTopic={sortKey}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-600 dark:border-[#242424] dark:bg-[#0D0D0D] dark:text-neutral-400">
              No buyers match the current affordability filter. Select <strong>All</strong> to view all ranked prospects.
            </div>
          )}

          {/* Grounded Web Sources */}
          {result.sources.length > 0 && (
            <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#242424] dark:bg-[#0D0D0D]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                Verified Search Sources ({result.sources.length})
              </h3>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {result.sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00]/25 dark:border-white/10 dark:bg-white/[0.03] dark:text-neutral-300 dark:hover:border-[#E3FF00]/60 dark:hover:text-[#E3FF00]"
                    >
                      <span className="truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="text-center text-[11px] text-neutral-500 dark:text-neutral-500">
            Research uses publicly available web data and AI synthesis. Verify trademark clearance,
            company fit, and outreach compliance before contacting prospects.
          </p>
        </div>
      )}

      {/* Recent Buyer Research History */}
      {history.length > 0 && (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#242424] dark:bg-[#0D0D0D]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
              <History className="h-3.5 w-3.5" />
              <span>Recent Buyer Searches</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                saveHistory([]);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 transition-colors hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {history.map((item) => (
              <button
                key={item.domain}
                type="button"
                onClick={() => {
                  setResult(item);
                  setDomainInput(item.domain);
                  setSortKey('rank');
                  setAffordabilityFilter('All');
                  setError(null);
                }}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs font-medium transition-colors ${
                  result?.domain === item.domain
                    ? 'border-black bg-[#E3FF00] text-black'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-800 hover:border-black dark:border-white/12 dark:bg-white/[0.04] dark:text-neutral-200 dark:hover:border-[#E3FF00]'
                }`}
              >
                <span>{item.domain}</span>
                <span className="text-[10px] opacity-70">{item.buyers.length} buyers</span>
              </button>
            ))}
          </div>
        </section>
      )}
        </>
      )}
    </div>
  );
}
