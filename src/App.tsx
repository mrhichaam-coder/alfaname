import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeDollarSign,
  BookOpen,
  GitBranch,
  Home,
  Layers,
  MapPin,
  RefreshCw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  escapeCsvCell,
  estimateSyllables,
  parseCustomWordlistText,
  TLDS,
  type BulkCheckResultItem,
  type DeepAnalysis,
  type DomainIdea,
  type SortOption,
} from '../shared/domainTypes.ts';
import { Header, type WorkspaceTab } from './components/Header.tsx';
import { HomeHeroPage } from './components/HomeHeroPage.tsx';
import {
  ControlSidebar,
  type GeneratorFormState,
} from './components/ControlSidebar.tsx';
import { CompoundWordsGenerator } from './components/CompoundWordsGenerator.tsx';
import { GeoDomainsGenerator } from './components/GeoDomainsGenerator.tsx';
import {
  ResultsToolbar,
  type ResultsViewMode,
} from './components/ResultsToolbar.tsx';
import { DomainCard } from './components/DomainCard.tsx';
import { DomainTable } from './components/DomainTable.tsx';
import { DomainSkeletons } from './components/DomainSkeletons.tsx';
import { BulkCheckerView } from './components/BulkCheckerView.tsx';
import { FindBuyerView } from './components/FindBuyerView.tsx';
import { AppraisalView } from './components/AppraisalView.tsx';
import { InfoPagesView, type InfoPageTab } from './components/InfoPagesView.tsx';
import { ArticlesView } from './components/ArticlesView.tsx';
import { SeoIdeasView } from './components/SeoIdeasView.tsx';
import { AnalysisModal } from './components/AnalysisModal.tsx';
import { SeoContentSection } from './components/SeoContentSection.tsx';
import {
  DEFAULT_SEO,
  getNichePresetFromHash,
  type NicheSeoPreset,
} from './data/seoPresets.ts';
import type { SeoIdeaGeneratorLaunch } from './data/seoIdeas.ts';
import type { CompoundWordsGeneratorState } from './types/compoundWords.ts';
import type { GeoDomainsGeneratorState } from './types/geoDomains.ts';
import { resolveRouteSeo, SITE_ORIGIN } from '../shared/seoMetadata.ts';
import { HumanVerifyModal } from './components/HumanVerifyModal.tsx';
import {
  checkHumanVerificationStatus,
  humanFetch,
  isSearchOrSocialCrawler,
  subscribeCaptchaRequired,
} from './utils/humanVerify.ts';
import {
  buildNonJsonErrorMessage,
  readJsonSafely,
} from './utils/safeJson.ts';
import { NameBioMarketBar } from './components/NameBioMarketBar.tsx';
import {
  getAllCachedTldStats,
  subscribeNameBioCache,
} from './utils/namebioClient.ts';
import type { TldStatsResponse } from '../shared/namebioTypes.ts';

const THEME_STORAGE_KEY = 'nameforge-theme';
const SIDEBAR_WIDTH_STORAGE_KEY = 'alfaname-sidebar-width-v1';
const DEFAULT_SIDEBAR_WIDTH = 348;
const MIN_SIDEBAR_WIDTH = 290;
const MAX_SIDEBAR_WIDTH = 620;

function loadInitialSidebarWidth(): number {
  try {
    const raw = localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (!raw) return DEFAULT_SIDEBAR_WIDTH;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_SIDEBAR_WIDTH;
    return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(parsed)));
  } catch {
    return DEFAULT_SIDEBAR_WIDTH;
  }
}

interface StarterPrompt {
  label: string;
  keyword: string;
  industry: string;
}

const STARTER_PROMPTS: StarterPrompt[] = [
  {
    label: 'AI bookkeeping for freelancers',
    keyword: 'AI bookkeeping tool that categorizes invoices and taxes for freelancers',
    industry: 'Finance / Fintech',
  },
  {
    label: 'Artisanal coffee roaster',
    keyword: 'Small-batch artisanal coffee roaster with direct-trade single origins',
    industry: 'E-Commerce',
  },
  {
    label: 'Boutique design studio',
    keyword: 'Boutique architectural and brand identity studio for hospitality spaces',
    industry: 'Creative / Agency',
  },
  {
    label: 'Developer observability CLI',
    keyword: 'Fast terminal-first observability and log tracing tool for backend engineers',
    industry: 'SaaS / Tech',
  },
];

const INITIAL_FORM: GeneratorFormState = {
  mode: 'description',
  keyword: '',
  industry: 'SaaS / Tech',
  customIndustry: '',
  wordOne: '',
  wordOneSource: 'topic',
  wordOneWordlist: 'Power Words',
  wordOneNiche: 'Finance / Fintech',
  wordOneCustomNiche: '',
  wordOneConcept: 'Trust & Security',
  wordOneCustomWords: '',
  wordOneDictHint: '',
  wordTwo: '',
  wordTwoSource: 'wordlist',
  wordTwoWordlist: 'Power Words',
  wordTwoNiche: 'AI / Crypto',
  wordTwoCustomNiche: '',
  wordTwoConcept: 'Speed & Agility',
  wordTwoCustomWords: '',
  wordTwoDictHint: '',
  wordOrder: 'Either Order',
  geoCities: ['Austin', 'London'],
  geoCustomCity: '',
  geoCountry: 'US',
  geoJobs: ['Plumber', 'Dentist'],
  geoCustomJob: '',
  geoNiches: [],
  geoCustomNiche: '',
  geoOrder: 'City + Service',
  styles: ['Brandable/Abstract', 'Two-Word Compound', 'Short & Punchy'],
  tlds: ['.com', '.ai', '.io', '.co'],
  maxLength: 16,
  count: 10,
  allowHyphens: false,
  allowNumbers: false,
  prefixWord: '',
  suffixWord: '',
  languages: ['English'],
};

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage error
  }
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  }
  return 'light';
}

function getCurrentRouteString(): string {
  if (typeof window === 'undefined') return '/';
  const h = window.location.hash.replace(/^#/, '');
  if (h && h !== '/') return h.toLowerCase().replace(/\/+$/, '');
  const p = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  return p || '/';
}

function getInitialPreset(): NicheSeoPreset | null {
  if (typeof window === 'undefined') return null;
  return getNichePresetFromHash(getCurrentRouteString());
}

function getInitialTabFromHash(): WorkspaceTab {
  if (typeof window === 'undefined') return 'home';
  const r = getCurrentRouteString();
  if (r === '/description') return 'description';
  if (r === '/two-words') return 'two-words';
  if (r === '/geo') return 'geo';
  if (r === '/checker') return 'checker';
  if (r === '/find-buyer') return 'find-buyer';
  if (r === '/appraisal') return 'appraisal';
  if (r === '/ideas' || r.startsWith('/ideas/')) return 'ideas';
  if (r === '/articles' || r.startsWith('/articles/')) return 'articles';
  if (r === '/privacy') return 'privacy';
  if (r === '/terms') return 'terms';
  if (r === '/about') return 'about';
  if (r === '/contact') return 'contact';
  if (r.startsWith('/niche/')) {
    const preset = getNichePresetFromHash(r);
    if (preset?.formPatch?.mode === 'geo') return 'geo';
    if (preset?.formPatch?.mode === 'two-word') return 'two-words';
    return 'description';
  }
  return 'home';
}

function getInitialArticleSlugFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  const r = getCurrentRouteString();
  const match = r.match(/^\/articles\/([a-z0-9-]+)$/i);
  return match ? match[1].toLowerCase() : null;
}

function getInitialSeoIdeaSlugFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  const r = getCurrentRouteString();
  const match = r.match(/^\/ideas\/([a-z0-9-]+)$/i);
  return match ? match[1].toLowerCase() : null;
}

function isInfoPage(tab: WorkspaceTab): tab is InfoPageTab {
  return tab === 'privacy' || tab === 'terms' || tab === 'about' || tab === 'contact';
}

function tabToPath(tab: WorkspaceTab): string {
  if (tab === 'home') return '/';
  return `/${tab}`;
}

function pushCleanPath(nextPath: string): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname !== nextPath || window.location.hash) {
    window.history.pushState(null, '', nextPath);
  }
}

function tabToMode(tab: WorkspaceTab): 'description' | 'two-word' | 'geo' | null {
  if (tab === 'description') return 'description';
  if (tab === 'two-words') return 'two-word';
  if (tab === 'geo') return 'geo';
  return null;
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(getInitialTabFromHash);
  const [articleSlug, setArticleSlug] = useState<string | null>(getInitialArticleSlugFromHash);
  const [seoIdeaSlug, setSeoIdeaSlug] = useState<string | null>(getInitialSeoIdeaSlugFromHash);
  const [compoundSeed, setCompoundSeed] = useState<{
    key: number;
    state: Partial<CompoundWordsGeneratorState>;
  } | null>(null);
  const [geoSeed, setGeoSeed] = useState<{
    key: number;
    state: Partial<GeoDomainsGeneratorState>;
  } | null>(null);
  const [viewMode, setViewMode] = useState<ResultsViewMode>('grid');
  const [bulkSeedDomains, setBulkSeedDomains] = useState<string[] | undefined>(undefined);
  const [bulkInitialMode, setBulkInitialMode] = useState<'root' | 'bulk' | undefined>(undefined);
  const [activePreset, setActivePreset] = useState<NicheSeoPreset | null>(getInitialPreset);
  const [form, setForm] = useState<GeneratorFormState>(() => {
    const preset = getInitialPreset();
    const initTab = getInitialTabFromHash();
    const initMode = tabToMode(initTab);
    const base = preset ? { ...INITIAL_FORM, ...preset.formPatch } : INITIAL_FORM;
    return initMode ? { ...base, mode: initMode } : base;
  });
  const [validationError, setValidationError] = useState<string | null>(null);

  const [results, setResults] = useState<DomainIdea[]>([]);
  const [relatedWords, setRelatedWords] = useState<string[]>([]);
  const [availabilityStats, setAvailabilityStats] = useState<{
    checkedCount: number;
    takenCount: number;
    hasGenerated: boolean;
  }>({ checkedCount: 0, takenCount: 0, hasGenerated: false });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const [variationSeed, setVariationSeed] = useState<string | null>(null);
  const [variations, setVariations] = useState<DomainIdea[]>([]);
  const [variationTakenCount, setVariationTakenCount] = useState(0);
  const [activeVariationDomain, setActiveVariationDomain] = useState<string | null>(null);
  const [variationError, setVariationError] = useState<string | null>(null);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [tldFilter, setTldFilter] = useState('all');
  const [styleFilter, setStyleFilter] = useState('all');
  const [minScore, setMinScore] = useState(0);
  const [availableOnlyFilter, setAvailableOnlyFilter] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('brandability');

  // Mobile sidebar overlay & desktop resizable sidebar width
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(loadInitialSidebarWidth);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);

  // Deep analysis modal + cache
  const [selectedIdea, setSelectedIdea] = useState<DomainIdea | null>(null);
  const [captchaOpen, setCaptchaOpen] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktopViewport(e.matches);
    setIsDesktopViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleTurnstileSuccess = useCallback((token: string) => {
    setTurnstileToken(token);
    setTurnstileError(null);
  }, []);

  const handleTurnstileExpire = useCallback(() => {
    setTurnstileToken(null);
    setTurnstileError('Verification expired. Please complete the check again.');
  }, []);

  const handleTurnstileError = useCallback((message: string) => {
    setTurnstileToken(null);
    setTurnstileError(message);
  }, []);

  const resetTurnstile = useCallback(() => {
    setTurnstileToken(null);
    setTurnstileResetKey((prev) => prev + 1);
  }, []);

  const activeLanguages =
    form.languages && form.languages.length > 0 ? form.languages : ['English'];
  const formRequiresTurnstile =
    form.count === 10 &&
    activeLanguages.length === 1 &&
    activeLanguages[0] === 'English' &&
    !form.prefixWord?.trim() &&
    !form.suffixWord?.trim() &&
    !form.allowHyphens &&
    !form.allowNumbers;
  const [analysisCache, setAnalysisCache] = useState<Record<string, DeepAnalysis>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [tldStatsByExt, setTldStatsByExt] = useState<Record<string, TldStatsResponse>>(
    () => getAllCachedTldStats(),
  );

  useEffect(() => {
    setTldStatsByExt(getAllCachedTldStats());
    return subscribeNameBioCache(() => {
      setTldStatsByExt(getAllCachedTldStats());
    });
  }, []);

  // SEO-safe human verification gate: crawlers stay unblocked for indexing/previews,
  // while human visitors verify once per session and protected APIs enforce the server token.
  useEffect(() => {
    let cancelled = false;
    const unsubscribe = subscribeCaptchaRequired(() => {
      setCaptchaOpen(true);
    });
    if (!isSearchOrSocialCrawler()) {
      void checkHumanVerificationStatus().then((verified) => {
        if (!cancelled && !verified) {
          setCaptchaOpen(true);
        }
      });
    }
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  // Abort controllers for async requests
  const generateAbortRef = useRef<AbortController | null>(null);
  const variationsAbortRef = useRef<AbortController | null>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      generateAbortRef.current?.abort();
      variationsAbortRef.current?.abort();
      analyzeAbortRef.current?.abort();
    };
  }, []);

  // Sync theme class + localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(sidebarWidth));
    } catch {
      // Ignore storage error
    }
  }, [sidebarWidth]);

  const handleStartSidebarResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = sidebarWidth;
      setIsResizingSidebar(true);

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const delta = moveEvent.clientX - startX;
        const nextWidth = Math.min(
          MAX_SIDEBAR_WIDTH,
          Math.max(MIN_SIDEBAR_WIDTH, Math.round(startWidth + delta)),
        );
        setSidebarWidth(nextWidth);
      };

      const handlePointerUp = () => {
        setIsResizingSidebar(false);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('pointercancel', handlePointerUp);
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerUp);
    },
    [sidebarWidth],
  );

  const handleToggleWideSidebar = useCallback(() => {
    setSidebarWidth((prev) => (prev >= 440 ? DEFAULT_SIDEBAR_WIDTH : 500));
  }, []);

  const navigateToTab = useCallback((tab: WorkspaceTab, updateUrl = true) => {
    setActiveTab(tab);
    if (tab === 'articles') {
      setArticleSlug(null);
    }
    if (tab === 'ideas') {
      setSeoIdeaSlug(null);
    }
    setMobileFiltersOpen(false);
    setValidationError(null);
    const nextMode = tabToMode(tab);
    if (nextMode) {
      setForm((prev) => (prev.mode === nextMode ? prev : { ...prev, mode: nextMode }));
    }
    if (updateUrl && typeof window !== 'undefined') {
      pushCleanPath(tabToPath(tab));
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectArticle = useCallback((slug: string | null) => {
    setActiveTab('articles');
    setArticleSlug(slug);
    setMobileFiltersOpen(false);
    if (typeof window !== 'undefined') {
      pushCleanPath(slug ? `/articles/${slug}` : '/articles');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSelectSeoIdea = useCallback((slug: string | null) => {
    setActiveTab('ideas');
    setSeoIdeaSlug(slug);
    setMobileFiltersOpen(false);
    if (typeof window !== 'undefined') {
      pushCleanPath(slug ? `/ideas/${slug}` : '/ideas');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleLaunchFromSeoIdea = useCallback((launch: SeoIdeaGeneratorLaunch) => {
    setActivePreset(null);
    setValidationError(null);
    setGenerateError(null);
    setVariationError(null);
    setMobileFiltersOpen(false);
    if (launch.targetTab === 'two-words') {
      setCompoundSeed({
        key: Date.now(),
        state: launch.compoundInitialState ?? {},
      });
      setActiveTab('two-words');
      pushCleanPath('/two-words');
    } else if (launch.targetTab === 'geo') {
      setGeoSeed({
        key: Date.now(),
        state: launch.geoInitialState ?? {},
      });
      setActiveTab('geo');
      pushCleanPath('/geo');
    } else {
      setForm({
        ...INITIAL_FORM,
        ...launch.descriptionFormPatch,
        mode: 'description',
      });
      setResults([]);
      setAvailabilityStats({ checkedCount: 0, takenCount: 0, hasGenerated: false });
      setVariations([]);
      setVariationSeed(null);
      setVariationTakenCount(0);
      setActiveTab('description');
      pushCleanPath('/description');
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleBulkCheckDomains = useCallback((domains: string[]) => {
    const cleaned = Array.from(
      new Set(
        domains
          .map((d) => d.trim().toLowerCase())
          .filter((d) => d.includes('.') && d.length >= 4),
      ),
    ).slice(0, 50);
    if (cleaned.length === 0) return;
    setBulkInitialMode('bulk');
    setBulkSeedDomains(cleaned);
    setActiveTab('checker');
    pushCleanPath('/checker');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const applyPreset = useCallback((preset: NicheSeoPreset | null, updateUrl = true) => {
    setActivePreset(preset);
    const nextForm = preset ? { ...INITIAL_FORM, ...preset.formPatch } : INITIAL_FORM;
    setForm(nextForm);
    setValidationError(null);
    setGenerateError(null);
    setVariationError(null);
    setResults([]);
    setAvailabilityStats({ checkedCount: 0, takenCount: 0, hasGenerated: false });
    setVariations([]);
    setVariationSeed(null);
    setVariationTakenCount(0);
    setSearchQuery('');
    setTldFilter('all');
    setStyleFilter('all');
    setMinScore(0);

    if (preset) {
      setActiveTab(
        nextForm.mode === 'geo'
          ? 'geo'
          : nextForm.mode === 'two-word'
            ? 'two-words'
            : 'description'
      );
    } else {
      setActiveTab('home');
    }

    if (updateUrl && typeof window !== 'undefined') {
      pushCleanPath(preset ? `/niche/${preset.slug}` : '/');
    }
  }, []);

  // Keep page & preset synced with browser hash navigation (back/forward)
  useEffect(() => {
    const handleHashChange = () => {
      const nextTab = getInitialTabFromHash();
      setActiveTab(nextTab);
      setArticleSlug(getInitialArticleSlugFromHash());
      setSeoIdeaSlug(getInitialSeoIdeaSlugFromHash());
      const nextMode = tabToMode(nextTab);
      if (nextMode) {
        setForm((prev) => (prev.mode === nextMode ? prev : { ...prev, mode: nextMode }));
      }
      const nextPreset = getNichePresetFromHash(getCurrentRouteString());
      setActivePreset((prev) => {
        if (prev?.slug === nextPreset?.slug) return prev;
        if (nextPreset) {
          setForm({ ...INITIAL_FORM, ...nextPreset.formPatch });
          setValidationError(null);
          setGenerateError(null);
          setVariationError(null);
          setResults([]);
          setAvailabilityStats({ checkedCount: 0, takenCount: 0, hasGenerated: false });
          setVariations([]);
          setVariationSeed(null);
          setVariationTakenCount(0);
        }
        return nextPreset;
      });
    };
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  // Dynamically update title, description, robots, Open Graph, Twitter Card, canonical, and JSON-LD tags
  useEffect(() => {
    const isPresetActive =
      Boolean(activePreset) &&
      (activeTab === 'description' || activeTab === 'two-words' || activeTab === 'geo');

    const pathname =
      activeTab === 'ideas' && seoIdeaSlug
        ? `/ideas/${seoIdeaSlug}`
        : activeTab === 'articles' && articleSlug
          ? `/articles/${articleSlug}`
          : isPresetActive
            ? `/niche/${activePreset!.slug}`
            : tabToPath(activeTab);

    const seo = resolveRouteSeo(pathname, SITE_ORIGIN);
    document.title = seo.title;

    const setMeta = (selector: string, attribute: 'content' | 'href', value: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attribute, value);
    };

    setMeta('meta[name="title"]', 'content', seo.title);
    setMeta('meta[name="description"]', 'content', seo.description);
    setMeta('meta[name="keywords"]', 'content', seo.keywords);
    setMeta('meta[name="robots"]', 'content', seo.robots);
    setMeta('meta[name="googlebot"]', 'content', seo.robots);
    setMeta('meta[property="og:type"]', 'content', seo.ogType);
    setMeta('meta[property="og:title"]', 'content', seo.title);
    setMeta('meta[property="og:description"]', 'content', seo.description);
    setMeta('meta[property="og:image"]', 'content', seo.imageUrl);
    setMeta('meta[property="og:image:secure_url"]', 'content', seo.imageUrl);
    setMeta('meta[property="og:image:type"]', 'content', seo.imageType);
    setMeta('meta[property="og:image:width"]', 'content', String(seo.imageWidth));
    setMeta('meta[property="og:image:height"]', 'content', String(seo.imageHeight));
    setMeta('meta[property="og:image:alt"]', 'content', seo.imageAlt);
    setMeta('meta[itemprop="image"]', 'content', seo.imageUrl);
    setMeta('#nf-og-url', 'content', seo.canonicalUrl);
    setMeta('meta[name="twitter:title"]', 'content', seo.title);
    setMeta('meta[name="twitter:description"]', 'content', seo.description);
    setMeta('meta[name="twitter:image"]', 'content', seo.imageUrl);
    setMeta('meta[name="twitter:image:alt"]', 'content', seo.imageAlt);
    setMeta('#nf-canonical-link', 'href', seo.canonicalUrl);

    const upsertMeta = (
      selector: string,
      attrName: 'property' | 'name',
      attrValue: string,
      content: string | null,
    ) => {
      const existing = document.querySelector(selector);
      if (content !== null) {
        if (existing) {
          existing.setAttribute('content', content);
        } else {
          const meta = document.createElement('meta');
          meta.setAttribute(attrName, attrValue);
          meta.setAttribute('content', content);
          document.head.appendChild(meta);
        }
      } else if (existing) {
        existing.remove();
      }
    };

    const pubIso = seo.article ? seo.article.isoDate ?? '2026-12-20' : null;
    upsertMeta('meta[property="article:published_time"]', 'property', 'article:published_time', pubIso);
    upsertMeta('meta[property="article:modified_time"]', 'property', 'article:modified_time', pubIso);
    upsertMeta(
      'meta[property="article:author"]',
      'property',
      'article:author',
      seo.article ? 'Alfa Name' : null,
    );
    upsertMeta(
      'meta[property="article:section"]',
      'property',
      'article:section',
      seo.article ? seo.article.category : null,
    );
    upsertMeta(
      'meta[name="twitter:label1"]',
      'name',
      'twitter:label1',
      seo.article ? 'Reading time' : seo.statusCode === 200 ? 'Access' : null,
    );
    upsertMeta(
      'meta[name="twitter:data1"]',
      'name',
      'twitter:data1',
      seo.article
        ? seo.article.readTime
        : seo.statusCode === 200
          ? 'Free (No Signup)'
          : null,
    );
    upsertMeta(
      'meta[name="twitter:label2"]',
      'name',
      'twitter:label2',
      seo.statusCode === 200 ? 'Primary Topic' : null,
    );
    upsertMeta(
      'meta[name="twitter:data2"]',
      'name',
      'twitter:data2',
      seo.statusCode === 200 ? seo.primaryKeyword : null,
    );

    document.querySelectorAll('meta[property="article:tag"]').forEach((el) => el.remove());
    if (seo.article) {
      const tags = Array.from(
        new Set([seo.article.primaryKeyword, ...seo.article.longTailKeywords].filter(Boolean)),
      ).slice(0, 6);
      for (const tag of tags) {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'article:tag');
        meta.setAttribute('content', tag);
        document.head.appendChild(meta);
      }
    }

    const existingLd = document.getElementById('nf-article-ldjson');
    const serializedLd = JSON.stringify(seo.jsonLd);
    if (existingLd) {
      existingLd.textContent = serializedLd;
    } else {
      const script = document.createElement('script');
      script.id = 'nf-article-ldjson';
      script.type = 'application/ld+json';
      script.textContent = serializedLd;
      document.head.appendChild(script);
    }
  }, [activePreset, activeTab, articleSlug, seoIdeaSlug]);

  const handleResetForm = useCallback(() => {
    const locked = tabToMode(activeTab);
    setForm(locked ? { ...INITIAL_FORM, mode: locked } : INITIAL_FORM);
    setValidationError(null);
    setGenerateError(null);
  }, [activeTab]);

  const runGenerate = useCallback(
    async (overrideForm?: GeneratorFormState) => {
      const activeForm = overrideForm ?? form;
      const trimmedKeyword = activeForm.keyword.trim();

      if (activeForm.mode === 'description' && trimmedKeyword.length < 2) {
        setValidationError('Enter a short business description or keyword to begin.');
        return;
      }

      if (activeForm.mode === 'two-word') {
        if (activeForm.wordOneSource === 'none' && activeForm.wordTwoSource === 'none') {
          setValidationError('Part 1 and Part 2 cannot both be set to None.');
          return;
        }
        const validatePart = (
          label: string,
          src: GeneratorFormState['wordOneSource'],
          word: string,
          niche: string,
          customNiche: string,
          concept: string,
          customWords: string,
        ): string | null => {
          if (src === 'none') return null;
          if (src === 'keyword' && !word.trim()) {
            return `Enter a keyword for ${label}.`;
          }
          if (src === 'custom-wordlist' && parseCustomWordlistText(customWords).length === 0) {
            return `Enter at least one word in the Custom Wordlist for ${label}.`;
          }
          if (src === 'topic' && niche === 'Custom' && !customNiche.trim()) {
            return `Enter a custom topic name for ${label}.`;
          }
          if (src === 'concept' && !concept.trim()) {
            return `Select or enter a concept for ${label}.`;
          }
          return null;
        };
        const partErr =
          validatePart(
            'Part 1',
            activeForm.wordOneSource,
            activeForm.wordOne,
            activeForm.wordOneNiche,
            activeForm.wordOneCustomNiche,
            activeForm.wordOneConcept,
            activeForm.wordOneCustomWords,
          ) ??
          validatePart(
            'Part 2',
            activeForm.wordTwoSource,
            activeForm.wordTwo,
            activeForm.wordTwoNiche,
            activeForm.wordTwoCustomNiche,
            activeForm.wordTwoConcept,
            activeForm.wordTwoCustomWords,
          );
        if (partErr) {
          setValidationError(partErr);
          return;
        }
      }

      if (
        activeForm.mode === 'geo' &&
        activeForm.geoCities.length === 0 &&
        !activeForm.geoCustomCity.trim()
      ) {
        setValidationError('Select at least one city or enter a custom city.');
        return;
      }

      if (
        activeForm.mode === 'geo' &&
        activeForm.geoJobs.length === 0 &&
        !activeForm.geoCustomJob.trim() &&
        activeForm.geoNiches.length === 0 &&
        !activeForm.geoCustomNiche.trim()
      ) {
        setValidationError('Select at least one job/service or niche for your geo domains.');
        return;
      }

      setValidationError(null);
      setGenerateError(null);
      setVariationError(null);
      setMobileFiltersOpen(false);
      const targetTab: WorkspaceTab =
        activeForm.mode === 'geo'
          ? 'geo'
          : activeForm.mode === 'two-word'
            ? 'two-words'
            : 'description';
      setActiveTab(targetTab);
      pushCleanPath(tabToPath(targetTab));
      setIsGenerating(true);

      generateAbortRef.current?.abort();
      const controller = new AbortController();
      generateAbortRef.current = controller;

      let didCallGenerateRoute = false;
      try {
        const effectiveLanguages =
          activeForm.languages && activeForm.languages.length > 0
            ? activeForm.languages
            : ['English'];
        const isEnglishOnly =
          effectiveLanguages.length === 1 && effectiveLanguages[0] === 'English';
        const useCloudflareRoute =
          activeForm.count === 10 &&
          isEnglishOnly &&
          !activeForm.prefixWord?.trim() &&
          !activeForm.suffixWord?.trim() &&
          !activeForm.allowHyphens &&
          !activeForm.allowNumbers;

        if (useCloudflareRoute && !turnstileToken) {
          setIsGenerating(false);
          setTurnstileError('Please complete the verification check before generating domains.');
          return;
        }

        let domains: DomainIdea[] = [];
        let nextRelated: string[] = [];
        let checkedCount = 0;
        let takenCount = 0;

        if (useCloudflareRoute) {
          const partOneText =
            activeForm.wordOneSource === 'custom-wordlist'
              ? parseCustomWordlistText(activeForm.wordOneCustomWords).slice(0, 10).join(', ')
              : activeForm.wordOne.trim() ||
                (activeForm.wordOneSource === 'topic'
                  ? activeForm.wordOneNiche === 'Custom'
                    ? activeForm.wordOneCustomNiche.trim()
                    : activeForm.wordOneNiche
                  : activeForm.wordOneSource === 'concept'
                    ? activeForm.wordOneConcept.trim()
                    : activeForm.wordOneSource === 'wordlist'
                      ? activeForm.wordOneWordlist
                      : activeForm.wordOneDictHint.trim() || undefined);

          const partTwoText =
            activeForm.wordTwoSource === 'custom-wordlist'
              ? parseCustomWordlistText(activeForm.wordTwoCustomWords).slice(0, 10).join(', ')
              : activeForm.wordTwo.trim() ||
                (activeForm.wordTwoSource === 'topic'
                  ? activeForm.wordTwoNiche === 'Custom'
                    ? activeForm.wordTwoCustomNiche.trim()
                    : activeForm.wordTwoNiche
                  : activeForm.wordTwoSource === 'concept'
                    ? activeForm.wordTwoConcept.trim()
                    : activeForm.wordTwoSource === 'wordlist'
                      ? activeForm.wordTwoWordlist
                      : activeForm.wordTwoDictHint.trim() || undefined);

          const effectiveIndustry =
            activeForm.industry === 'Custom' && activeForm.customIndustry.trim()
              ? activeForm.customIndustry.trim()
              : activeForm.industry;

          const geoJobsList = [
            ...activeForm.geoJobs,
            ...(activeForm.geoCustomJob.trim() ? [activeForm.geoCustomJob.trim()] : []),
          ];
          const geoNichesList = [
            ...activeForm.geoNiches,
            ...(activeForm.geoCustomNiche.trim() ? [activeForm.geoCustomNiche.trim()] : []),
          ];
          const geoCitiesList = [
            ...activeForm.geoCities,
            ...(activeForm.geoCustomCity.trim() ? [activeForm.geoCustomCity.trim()] : []),
          ];

          didCallGenerateRoute = true;
          const res = await humanFetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              mode: activeForm.mode,
              query: trimmedKeyword || undefined,
              keyword: trimmedKeyword || undefined,
              description: activeForm.mode === 'description' ? trimmedKeyword || undefined : undefined,
              part1: activeForm.mode === 'two-word' ? partOneText || undefined : undefined,
              part2: activeForm.mode === 'two-word' ? partTwoText || undefined : undefined,
              country: activeForm.mode === 'geo' ? activeForm.geoCountry ?? 'All' : 'All',
              cities: activeForm.mode === 'geo' ? geoCitiesList : undefined,
              jobOrService:
                activeForm.mode === 'geo' ? geoJobsList.join(', ') || undefined : undefined,
              niche:
                activeForm.mode === 'geo'
                  ? geoNichesList.join(', ') || undefined
                  : effectiveIndustry,
              extension: activeForm.tlds[0] ?? '.com',
              maxLength: activeForm.maxLength,
              turnstileToken,
            }),
          });

          const parsed = await readJsonSafely<{
            domains?: string[];
            provider?: 'cloudflare' | 'gemini';
            error?: string;
          }>(res);
          if (!parsed.ok || !parsed.data) {
            throw new Error(buildNonJsonErrorMessage(res, 'Could not generate domain names.'));
          }
          if (!res.ok) {
            throw new Error(parsed.data.error || 'Could not generate domain names.');
          }

          const rawDomains = Array.isArray(parsed.data.domains) ? parsed.data.domains : [];
          const strategy =
            activeForm.mode === 'geo'
              ? 'Exact-Geo'
              : activeForm.mode === 'two-word'
                ? 'Compound'
                : 'Short-Brandable';

          const statusMap = new Map<string, BulkCheckResultItem>();
          if (rawDomains.length > 0) {
            try {
              const checkRes = await humanFetch('/api/domains/check-bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: controller.signal,
                body: JSON.stringify({ domains: rawDomains }),
              });
              const checkParsed = await readJsonSafely<{ results?: BulkCheckResultItem[] }>(checkRes);
              if (checkRes.ok && checkParsed.ok && Array.isArray(checkParsed.data?.results)) {
                for (const item of checkParsed.data.results) {
                  statusMap.set(item.domain.toLowerCase(), item);
                }
              }
            } catch {
              // Availability check is best-effort; keep generated names visible.
            }
          }

          domains = rawDomains.map((fullDomain) => {
            const normalized = fullDomain.toLowerCase().trim();
            const dotIdx = normalized.indexOf('.');
            const sld = dotIdx > 0 ? normalized.slice(0, dotIdx) : normalized;
            const tld = dotIdx > 0 ? normalized.slice(dotIdx) : activeForm.tlds[0] ?? '.com';
            const displayName = sld.charAt(0).toUpperCase() + sld.slice(1);
            const checked = statusMap.get(normalized);
            const availabilityStatus = checked?.availabilityStatus ?? 'Check Availability';
            if (availabilityStatus === 'Taken') takenCount++;
            return {
              domain: normalized,
              name: displayName,
              tld,
              style: strategy,
              strategy,
              syllables: estimateSyllables(sld),
              tagline: `${displayName} — concise ${strategy.toLowerCase()} domain`,
              rationale:
                activeForm.mode === 'geo'
                  ? `Geo-targeted local SEO name on ${tld}.`
                  : activeForm.mode === 'two-word'
                    ? `Two-word compound brand on ${tld}.`
                    : `Short, brandable domain matching your description on ${tld}.`,
              brandabilityScore: Math.max(58, Math.min(94, 94 - Math.max(0, sld.length - 8) * 3)),
              seoScore:
                activeForm.mode === 'geo' ? 88 : activeForm.mode === 'two-word' ? 78 : 68,
              availabilityStatus,
            };
          });
          checkedCount = statusMap.size > 0 ? statusMap.size : domains.length;
        } else {
          const res = await humanFetch('/api/domains/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              mode: activeForm.mode,
              keyword: trimmedKeyword,
              industry: activeForm.industry,
              customIndustry: activeForm.customIndustry || undefined,
              wordOne: activeForm.wordOne.trim() || undefined,
              wordOneSource: activeForm.wordOneSource,
              wordOneWordlist: activeForm.wordOneWordlist,
              wordOneNiche: activeForm.wordOneNiche,
              wordOneCustomNiche: activeForm.wordOneCustomNiche.trim() || undefined,
              wordOneConcept: activeForm.wordOneConcept.trim() || undefined,
              wordOneCustomWords: activeForm.wordOneCustomWords.trim() || undefined,
              wordOneDictHint: activeForm.wordOneDictHint.trim() || undefined,
              wordTwo: activeForm.wordTwo.trim() || undefined,
              wordTwoSource: activeForm.wordTwoSource,
              wordTwoWordlist: activeForm.wordTwoWordlist,
              wordTwoNiche: activeForm.wordTwoNiche,
              wordTwoCustomNiche: activeForm.wordTwoCustomNiche.trim() || undefined,
              wordTwoConcept: activeForm.wordTwoConcept.trim() || undefined,
              wordTwoCustomWords: activeForm.wordTwoCustomWords.trim() || undefined,
              wordTwoDictHint: activeForm.wordTwoDictHint.trim() || undefined,
              wordOrder: activeForm.wordOrder,
              geoCities: activeForm.geoCities,
              geoCustomCity: activeForm.geoCustomCity.trim() || undefined,
              geoJobs: activeForm.geoJobs,
              geoCustomJob: activeForm.geoCustomJob.trim() || undefined,
              geoNiches: activeForm.geoNiches,
              geoCustomNiche: activeForm.geoCustomNiche.trim() || undefined,
              geoOrder: activeForm.geoOrder,
              styles: activeForm.styles,
              tlds: activeForm.tlds,
              maxLength: activeForm.maxLength,
              count: activeForm.count,
              availableOnly: true,
              prefixWord: activeForm.prefixWord?.trim() || undefined,
              suffixWord: activeForm.suffixWord?.trim() || undefined,
              allowHyphens: Boolean(activeForm.allowHyphens),
              allowNumbers: Boolean(activeForm.allowNumbers),
              languages: effectiveLanguages,
            }),
          });

          const parsed = await readJsonSafely<{
            mode?: 'description' | 'two-word' | 'geo';
            relatedWords?: string[];
            domains?: DomainIdea[];
            checkedCount?: number;
            takenCount?: number;
            error?: string;
          }>(res);
          if (!parsed.ok || !parsed.data) {
            throw new Error(buildNonJsonErrorMessage(res, 'Could not generate domain names.'));
          }
          const payload = parsed.data;
          if (!res.ok) {
            throw new Error(payload.error || 'Could not generate domain names.');
          }

          domains = Array.isArray(payload?.domains) ? payload.domains : [];
          nextRelated = Array.isArray(payload?.relatedWords)
            ? payload.relatedWords.filter((w): w is string => typeof w === 'string' && w.trim().length >= 2)
            : [];
          checkedCount =
            typeof payload?.checkedCount === 'number' ? payload.checkedCount : domains.length;
          takenCount =
            typeof payload?.takenCount === 'number' ? payload.takenCount : 0;
        }

        setResults(domains);
        setRelatedWords(nextRelated);
        setAvailabilityStats({ checkedCount, takenCount, hasGenerated: true });
        setVariations([]);
        setVariationSeed(null);
        setVariationTakenCount(0);
        // Reset filters so newly generated batch is fully visible
        setSearchQuery('');
        setTldFilter('all');
        setStyleFilter('all');
        setMinScore(0);
        setAvailableOnlyFilter(false);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setGenerateError(
          err instanceof Error ? err.message : 'Something went wrong. Please try again.'
        );
      } finally {
        if (didCallGenerateRoute) {
          resetTurnstile();
        }
        if (generateAbortRef.current === controller) {
          setIsGenerating(false);
        }
      }
    },
    [form, resetTurnstile, turnstileToken]
  );

  const handleStarterPrompt = (starter: StarterPrompt) => {
    const nextForm: GeneratorFormState = {
      ...form,
      mode: 'description',
      keyword: starter.keyword,
      industry: starter.industry,
    };
    setForm(nextForm);
    void runGenerate(nextForm);
  };

  const handleGenerateFromHome = useCallback(
    (keyword: string) => {
      const nextForm: GeneratorFormState = {
        ...form,
        mode: 'description',
        keyword,
      };
      setForm(nextForm);
      void runGenerate(nextForm);
    },
    [form, runGenerate]
  );

  const handleCheckDomainFromHome = useCallback(
    (rawQuery: string) => {
      const cleaned = rawQuery
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/.*$/, '');
      if (cleaned.includes('.')) {
        setBulkSeedDomains([cleaned]);
      } else {
        const root = cleaned.replace(/[^a-z0-9-]/g, '');
        if (root.length >= 2) {
          setBulkSeedDomains(TLDS.map((tld) => `${root}${tld}`));
        }
      }
      navigateToTab('checker');
    },
    [navigateToTab]
  );

  const handleOpenBulkMode = useCallback(() => {
    setBulkInitialMode('bulk');
    navigateToTab('checker');
  }, [navigateToTab]);

  const handleGenerateVariations = useCallback(
    async (idea: DomainIdea) => {
      setActiveVariationDomain(idea.domain);
      setVariationError(null);
      const nextTab = tabToMode(activeTab) ? activeTab : 'description';
      setActiveTab(nextTab);

      variationsAbortRef.current?.abort();
      const controller = new AbortController();
      variationsAbortRef.current = controller;

      try {
        const res = await humanFetch('/api/domains/variations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            seedDomain: idea.domain,
            seedName: idea.name,
            seedTld: idea.tld,
            keyword: form.keyword.trim() || undefined,
            industry:
              form.industry === 'Custom' && form.customIndustry.trim()
                ? form.customIndustry.trim()
                : form.industry,
            tlds: form.tlds,
            maxLength: Math.max(form.maxLength, idea.name.length + 4),
            count: 6,
            availableOnly: true,
            languages:
              form.languages && form.languages.length > 0 ? form.languages : ['English'],
          }),
        });

        const parsed = await readJsonSafely<{
          domains?: DomainIdea[];
          checkedCount?: number;
          takenCount?: number;
          error?: string;
        }>(res);
        if (!parsed.ok || !parsed.data) {
          throw new Error(buildNonJsonErrorMessage(res, 'Could not generate variations.'));
        }
        const payload = parsed.data;
        if (!res.ok) {
          throw new Error(payload.error || 'Could not generate variations.');
        }

        const nextVariations: DomainIdea[] = Array.isArray(payload?.domains)
          ? payload.domains
          : [];
        const nextTaken = typeof payload?.takenCount === 'number' ? payload.takenCount : 0;
        if (nextVariations.length === 0) {
          setVariationError(
            `All ${payload?.checkedCount ?? 'checked'} close variations for ${idea.domain} are already taken.`
          );
          setVariationSeed(null);
          setVariations([]);
          setVariationTakenCount(0);
        } else {
          setVariationSeed(idea.domain);
          setVariations(nextVariations);
          setVariationTakenCount(nextTaken);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setVariationError(
          err instanceof Error ? err.message : 'Failed to generate close variations.'
        );
      } finally {
        if (variationsAbortRef.current === controller) {
          setActiveVariationDomain(null);
        }
      }
    },
    [form]
  );

  const fetchDeepAnalysis = useCallback(
    async (idea: DomainIdea, forceRefresh = false) => {
      setSelectedIdea(idea);
      setAnalysisError(null);

      if (!forceRefresh && analysisCache[idea.domain]) {
        setIsAnalyzing(false);
        return;
      }

      analyzeAbortRef.current?.abort();
      const controller = new AbortController();
      analyzeAbortRef.current = controller;

      setIsAnalyzing(true);
      try {
        const res = await humanFetch('/api/domains/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            domain: idea.domain,
            name: idea.name,
            tld: idea.tld,
            style: idea.style,
            tagline: idea.tagline,
            rationale: idea.rationale,
            industry:
              form.industry === 'Custom' && form.customIndustry.trim()
                ? form.customIndustry.trim()
                : form.industry,
            keyword: form.keyword.trim() || undefined,
          }),
        });

        const parsed = await readJsonSafely<{
          analysis?: DeepAnalysis;
          error?: string;
        }>(res);
        if (!parsed.ok || !parsed.data) {
          throw new Error(buildNonJsonErrorMessage(res, 'Unable to run deep analysis.'));
        }
        const payload = parsed.data;
        if (!res.ok) {
          throw new Error(payload.error || 'Unable to run deep analysis.');
        }

        if (payload?.analysis) {
          setAnalysisCache((prev) => ({
            ...prev,
            [idea.domain]: payload.analysis as DeepAnalysis,
          }));
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setAnalysisError(
          err instanceof Error ? err.message : 'Unable to complete deep analysis.'
        );
      } finally {
        if (analyzeAbortRef.current === controller) {
          setIsAnalyzing(false);
        }
      }
    },
    [analysisCache, form]
  );

  const availableTlds = useMemo(() => {
    const set = new Set(results.map((r) => r.tld));
    return Array.from(set).sort();
  }, [results]);

  const availableStyles = useMemo(() => {
    const set = new Set(results.map((r) => r.style));
    return Array.from(set).sort();
  }, [results]);

  const filteredAndSortedResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = results.filter((item) => {
      if (tldFilter !== 'all' && item.tld !== tldFilter) return false;
      if (styleFilter !== 'all' && item.style !== styleFilter) return false;
      if (item.brandabilityScore < minScore) return false;
      if (
        availableOnlyFilter &&
        item.availabilityStatus !== 'Available' &&
        item.availabilityStatus !== 'Likely Available'
      ) {
        return false;
      }
      if (
        q &&
        !item.domain.toLowerCase().includes(q) &&
        !item.tagline.toLowerCase().includes(q) &&
        !item.rationale.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'brandability') {
        if (b.brandabilityScore !== a.brandabilityScore) {
          return b.brandabilityScore - a.brandabilityScore;
        }
        return b.seoScore - a.seoScore;
      }
      if (sortBy === 'shortest') {
        if (a.name.length !== b.name.length) {
          return a.name.length - b.name.length;
        }
        return a.domain.localeCompare(b.domain);
      }
      return a.domain.localeCompare(b.domain);
    });
  }, [results, searchQuery, tldFilter, styleFilter, minScore, availableOnlyFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    tldFilter !== 'all' ||
    styleFilter !== 'all' ||
    minScore > 0 ||
    availableOnlyFilter;

  const resetFilters = () => {
    setSearchQuery('');
    setTldFilter('all');
    setStyleFilter('all');
    setMinScore(0);
    setAvailableOnlyFilter(false);
  };

  const handleCopyAllResults = useCallback(async () => {
    if (filteredAndSortedResults.length === 0) return false;
    try {
      await navigator.clipboard.writeText(
        filteredAndSortedResults.map((item) => item.domain).join('\n')
      );
      return true;
    } catch {
      return false;
    }
  }, [filteredAndSortedResults]);

  const handleExportResultsCsv = useCallback(() => {
    if (filteredAndSortedResults.length === 0) return;
    const headers = [
      'Domain',
      'Root Name',
      'TLD',
      'Strategy',
      'Syllables',
      'Brandability Score',
      'SEO Score',
      'Availability Status',
      'Source',
      'Tagline',
      'Rationale',
    ];
    const rows = filteredAndSortedResults.map((item) =>
      [
        item.domain,
        item.name,
        item.tld,
        item.strategy ?? item.style,
        item.syllables ?? '',
        item.brandabilityScore,
        item.seoScore,
        item.availabilityStatus,
        item.availabilitySource ?? 'none',
        item.tagline,
        item.rationale,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `alfaname-results-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredAndSortedResults]);

  const handleBulkCheckFromModal = useCallback((domains: string[]) => {
    setSelectedIdea(null);
    setBulkSeedDomains(domains);
    setActiveTab('checker');
    pushCleanPath('/checker');
  }, []);

  const activeSeo = activePreset ?? DEFAULT_SEO;
  const activeSuggestions = activePreset?.suggestions ?? STARTER_PROMPTS;
  const leftSidebarMode: 'description' | null =
    activeTab === 'description' ? 'description' : null;
  const hasLeftSidebar = leftSidebarMode !== null;

  const pageHeading =
    activeTab === 'geo'
      ? {
          eyebrow: 'Local & City Domains',
          h1: 'Geo Domain Generator',
          lead: 'Combine major cities with high-intent jobs, services, or industry niches and verify live availability.',
        }
      : activeTab === 'two-words'
        ? {
            eyebrow: 'Two-Part Combinatorial Engine',
            h1: 'Compound Words Generator',
            lead: 'Combine Part 1 and Part 2 from wordlists, topics, keywords, concepts, custom lists, dictionary words, or coined words with live availability checks.',
          }
        : {
            eyebrow: activeSeo.eyebrow,
            h1: activeSeo.h1,
            lead: activeSeo.lead,
          };

  return (
    <div
      id="top"
      className="min-h-screen bg-white pb-20 text-neutral-950 transition-colors md:pb-0 dark:bg-black dark:text-white"
    >
      {gmpQuotaExceeded && (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        activeTab={activeTab}
        onTabChange={navigateToTab}
        onOpenMobileFilters={() => setMobileFiltersOpen(true)}
      />

      {/* Tablet Responsive Tabs (md to xl) */}
      <nav
        aria-label="Workspace pages tablet"
        className="hidden items-center justify-center gap-1 overflow-x-auto border-b border-neutral-200 bg-white/95 px-4 py-2 text-neutral-900 md:flex xl:hidden dark:border-white/10 dark:bg-black/90 dark:text-white"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'description', label: 'Description', icon: Sparkles },
            { id: 'two-words', label: 'Two Words', icon: Layers },
            { id: 'geo', label: 'Geo Domains', icon: MapPin },
            { id: 'find-buyer', label: 'Find Buyer', icon: Target },
            { id: 'articles', label: 'Articles', icon: BookOpen },
            { id: 'appraisal', label: 'Appraisal', icon: BadgeDollarSign },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateToTab(tab.id)}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#E3FF00] text-black shadow-xs'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-black dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Full-Bleed Home Hero Page */}
      {activeTab === 'home' ? (
        <div className="bg-white text-neutral-950 dark:bg-black dark:text-white">
          <HomeHeroPage
            onNavigate={navigateToTab}
            onGenerateFromHome={handleGenerateFromHome}
            onCheckDomainFromHome={handleCheckDomainFromHome}
            onOpenBulkMode={handleOpenBulkMode}
          />
          <div className="relative bg-white px-4 py-4 text-neutral-950 sm:px-6 lg:px-8 dark:bg-black dark:text-white">
            <SeoContentSection
              activeSlug={activePreset?.slug ?? null}
              activePage={activeTab}
              seoIdeaSlug={seoIdeaSlug}
              onSelectPreset={(preset) => applyPreset(preset, true)}
              onSelectPage={(tab) => navigateToTab(tab)}
              onSelectSeoIdea={handleSelectSeoIdea}
            />
          </div>
        </div>
      ) : (
        <div className="relative flex min-h-[calc(100vh-60px)] w-full overflow-x-clip bg-white text-neutral-950 dark:bg-black dark:text-white">
          {/* Atmospheric radial glow (dark mode only) */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 hidden dark:block"
            style={{
              background:
                'radial-gradient(58% 60% at 58% 28%, rgba(227, 255, 0, 0.14) 0%, rgba(124, 145, 0, 0.08) 38%, rgba(12, 14, 3, 0.94) 72%, #000000 100%)',
            }}
          />

          {/* Desktop Sidebar (Description & Geo Generator Pages, resizable) */}
          {hasLeftSidebar && (
            <aside
              style={{ width: `${sidebarWidth}px` }}
              className={`sticky top-[60px] z-10 hidden h-[calc(100vh-60px)] shrink-0 lg:block ${
                isResizingSidebar ? 'select-none' : ''
              }`}
            >
              <ControlSidebar
                form={form}
                onChange={setForm}
                onSubmit={() => void runGenerate()}
                onReset={handleResetForm}
                isGenerating={isGenerating}
                validationError={validationError}
                lockedMode={leftSidebarMode ?? undefined}
                isWidePanel={sidebarWidth >= 440}
                onToggleWidePanel={handleToggleWideSidebar}
                requiresTurnstile={formRequiresTurnstile}
                turnstileToken={turnstileToken}
                turnstileError={turnstileError}
                turnstileResetKey={turnstileResetKey}
                renderTurnstile={isDesktopViewport}
                onTurnstileSuccess={handleTurnstileSuccess}
                onTurnstileExpire={handleTurnstileExpire}
                onTurnstileError={handleTurnstileError}
              />

              {/* Drag Handle to resize input sidebar wider or narrower */}
              <div
                role="separator"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label="Resize domain info sidebar"
                aria-valuemin={MIN_SIDEBAR_WIDTH}
                aria-valuemax={MAX_SIDEBAR_WIDTH}
                aria-valuenow={sidebarWidth}
                title="Drag to resize panel (double-click to reset)"
                onPointerDown={handleStartSidebarResize}
                onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    setSidebarWidth((prev) =>
                      Math.min(MAX_SIDEBAR_WIDTH, prev + 24),
                    );
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    setSidebarWidth((prev) =>
                      Math.max(MIN_SIDEBAR_WIDTH, prev - 24),
                    );
                  }
                }}
                className={`group absolute top-0 -right-1.5 z-20 flex h-full w-3 cursor-col-resize items-center justify-center focus-visible:outline-none ${
                  isResizingSidebar ? 'bg-[#E3FF00]/15' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-12 w-1 rounded-full transition-colors ${
                    isResizingSidebar
                      ? 'bg-[#E3FF00]'
                      : 'bg-neutral-300/60 group-hover:bg-[#E3FF00] group-focus-visible:bg-[#E3FF00] dark:bg-white/15'
                  }`}
                />
              </div>
            </aside>
          )}

          {/* Mobile Drawer Sidebar */}
          {mobileFiltersOpen && hasLeftSidebar && (
            <div className="fixed inset-0 z-40 flex lg:hidden">
              <div
                className="absolute inset-0 bg-black/70 backdrop-blur-xs"
                onClick={() => setMobileFiltersOpen(false)}
              />
              <div className="relative z-10 h-dvh w-full shadow-2xl sm:max-w-sm">
                <ControlSidebar
                  form={form}
                  onChange={setForm}
                  onSubmit={() => void runGenerate()}
                  onReset={handleResetForm}
                  isGenerating={isGenerating}
                  validationError={validationError}
                  onCloseMobile={() => setMobileFiltersOpen(false)}
                  isMobileOverlay
                  lockedMode={leftSidebarMode ?? undefined}
                  requiresTurnstile={formRequiresTurnstile}
                  turnstileToken={turnstileToken}
                  turnstileError={turnstileError}
                  turnstileResetKey={turnstileResetKey}
                  renderTurnstile={!isDesktopViewport}
                  onTurnstileSuccess={handleTurnstileSuccess}
                  onTurnstileExpire={handleTurnstileExpire}
                  onTurnstileError={handleTurnstileError}
                />
              </div>
            </div>
          )}

          {/* Main Workspace */}
          <main className="relative z-10 min-w-0 flex-1 px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
            {activeTab === 'checker' && (
              <BulkCheckerView
                initialDomains={bulkSeedDomains}
                initialMode={bulkInitialMode}
                onConsumeInitialMode={() => setBulkInitialMode(undefined)}
                onConsumeInitialDomains={() => setBulkSeedDomains(undefined)}
                onAnalyze={(item) => void fetchDeepAnalysis(item)}
              />
            )}

            {activeTab === 'find-buyer' && (
              <FindBuyerView />
            )}

            {activeTab === 'appraisal' && (
              <AppraisalView />
            )}

            {activeTab === 'ideas' && (
              <SeoIdeasView
                selectedSlug={seoIdeaSlug}
                onSelectSlug={handleSelectSeoIdea}
                onGoHome={() => navigateToTab('home')}
                onNavigateTab={(tab) => navigateToTab(tab)}
                onLaunchGenerator={handleLaunchFromSeoIdea}
                onBulkCheckDomains={handleBulkCheckDomains}
              />
            )}

            {activeTab === 'articles' && (
              <ArticlesView
                selectedSlug={articleSlug}
                onSelectArticle={handleSelectArticle}
                onNavigate={(tab) => navigateToTab(tab)}
              />
            )}

            {isInfoPage(activeTab) && (
              <InfoPagesView
                page={activeTab}
                onNavigate={(tab) => navigateToTab(tab)}
              />
            )}

            {activeTab === 'two-words' && (
              <CompoundWordsGenerator
                key={compoundSeed ? `compound-${compoundSeed.key}` : 'compound-default'}
                initialState={compoundSeed?.state}
                mode="two-word"
                onModeChange={(nextMode) => {
                  if (nextMode === 'description') navigateToTab('description');
                  else if (nextMode === 'geo') navigateToTab('geo');
                  else navigateToTab('two-words');
                }}
                onAnalyzeDomain={(item) => void fetchDeepAnalysis(item)}
              />
            )}

            {activeTab === 'geo' && (
              <GeoDomainsGenerator
                key={geoSeed ? `geo-${geoSeed.key}` : 'geo-default'}
                initialState={geoSeed?.state}
                mode="geo"
                onModeChange={(nextMode) => {
                  if (nextMode === 'description') navigateToTab('description');
                  else if (nextMode === 'two-word') navigateToTab('two-words');
                  else navigateToTab('geo');
                }}
                onAnalyzeDomain={(item) => void fetchDeepAnalysis(item)}
              />
            )}

            {hasLeftSidebar && (
              <>
                {/* Error Banner */}
                {generateError && (
                  <div
                    role="alert"
                    className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-200"
                  >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{generateError}</span>
              </div>
              <button
                type="button"
                onClick={() => void runGenerate()}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900/60"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {variationError && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-neutral-300 bg-white px-4 py-3 text-xs text-black dark:border-[#E3FF00]/40 dark:bg-[#111111] dark:text-[#E3FF00]"
            >
              <span>{variationError}</span>
              <button
                type="button"
                onClick={() => setVariationError(null)}
                aria-label="Dismiss variation error"
                className="text-neutral-600 hover:text-black dark:text-[#E3FF00]/80 dark:hover:text-[#E3FF00]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Loading State */}
          {isGenerating && (
            <div>
              <h1 className="sr-only">{activeSeo.h1}</h1>
              <div className="mb-5 flex items-baseline justify-between border-b border-neutral-200 pb-4 dark:border-[#262626]">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-black dark:text-white">
                  Finding available domain names...
                </h2>
                <span className="font-mono text-xs text-neutral-500 dark:text-[#E3FF00]">
                  Checking live RDAP / DNS
                </span>
              </div>
              <DomainSkeletons count={Math.min(form.count, 18)} />
            </div>
          )}

          {/* No Available Results After Live Filtering */}
          {!isGenerating && results.length === 0 && availabilityStats.hasGenerated && !generateError && (
            <div className="mx-auto max-w-2xl py-14 text-center">
              <h1 className="sr-only">{activeSeo.h1}</h1>
              <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-12 dark:border-[#333333] dark:bg-[#0D0D0D]">
                <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-black dark:text-white">
                  No available domains found in this batch
                </p>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  Checked {availabilityStats.checkedCount} generated candidates and filtered out{' '}
                  {availabilityStats.takenCount} taken domains. Try increasing max length, adding
                  another TLD (like .ai, .io, or .si), or generating a fresh batch.
                </p>
                <button
                  type="button"
                  onClick={() => void runGenerate()}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[#E3FF00] px-5 text-xs font-bold text-black hover:bg-[#d2ec00]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Try Fresh Batch</span>
                </button>
              </div>
            </div>
          )}

          {/* Empty / Welcome State */}
          {!isGenerating && results.length === 0 && !availabilityStats.hasGenerated && (
            <div className="mx-auto max-w-3xl py-10 text-center sm:py-16">
              <p className="inline-block text-xs font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                {pageHeading.eyebrow}
              </p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-balance text-neutral-950 sm:text-4xl dark:text-white">
                {pageHeading.h1}
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
                {pageHeading.lead}
              </p>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="mx-auto mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-[#E3FF00] px-5 text-sm font-bold text-black shadow-xs hover:bg-[#d2ec00] lg:hidden"
              >
                <span>Open Generator Controls</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="mt-10 border-t border-neutral-200 pt-7 dark:border-white/10">
                <p className="text-center text-xs font-semibold text-neutral-900 dark:text-white">
                  Try a quick brief
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeSuggestions.map((starter) => (
                    <button
                      key={starter.label}
                      type="button"
                      onClick={() => handleStarterPrompt(starter)}
                      className="group flex flex-col items-start rounded-xl border border-neutral-200 bg-white p-4 text-left transition-colors hover:border-black dark:border-[#262626] dark:bg-[#0D0D0D] dark:hover:border-[#E3FF00]"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-black group-hover:underline group-hover:decoration-[#E3FF00] group-hover:decoration-2 group-hover:underline-offset-4 dark:text-white dark:group-hover:text-[#E3FF00] dark:group-hover:no-underline">
                          {starter.label}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5 group-hover:text-black dark:group-hover:text-[#E3FF00]" />
                      </div>
                      <span className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                        {starter.industry}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Results Area */}
          {!isGenerating && results.length > 0 && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-black dark:text-white">
                  {activeSeo.h1}
                </h1>
                {activePreset && (
                  <button
                    type="button"
                    onClick={() => applyPreset(null, true)}
                    className="text-xs font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 hover:bg-[#E3FF00] dark:text-[#E3FF00] dark:no-underline dark:hover:underline"
                  >
                    Switch to all-purpose generator
                  </button>
                )}
              </div>
              {/* NameBio Live Market Strength Bar */}
              <NameBioMarketBar
                availableTlds={availableTlds}
                defaultKeywordSource={
                  form.mode === 'two-word'
                    ? form.wordOne || form.wordTwo
                    : form.mode === 'geo'
                      ? form.geoJobs[0] || form.geoCities[0] || ''
                      : form.keyword
                }
              />
              {/* Related Keywords Expansion Strip */}
              {relatedWords.length > 0 && (
                <section
                  aria-label="Related keywords"
                  className="rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-[#262626] dark:bg-[#0D0D0D]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Related Words
                    </span>
                    {relatedWords.map((word) => (
                      <button
                        key={word}
                        type="button"
                        disabled={isGenerating}
                        onClick={() => {
                          const nextForm: GeneratorFormState =
                            form.mode === 'two-word'
                              ? { ...form, wordOne: word }
                              : form.mode === 'geo'
                                ? { ...form, geoCustomJob: word }
                                : { ...form, keyword: word };
                          setForm(nextForm);
                          void runGenerate(nextForm);
                        }}
                        title={`Generate domain ideas around "${word}"`}
                        className="inline-flex h-7 items-center rounded-md border border-neutral-200 bg-neutral-50 px-2.5 text-xs font-medium text-neutral-800 transition-colors hover:border-black hover:bg-[#E3FF00] hover:text-black disabled:opacity-50 dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-neutral-200 dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {/* Variations Band */}
              {variationSeed && variations.length > 0 && (
                <section className="rounded-xl border border-black/30 bg-[#E3FF00]/10 p-5 dark:border-[#E3FF00]/40 dark:bg-[#E3FF00]/5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-black dark:text-[#E3FF00]" />
                      <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold text-black dark:text-white">
                        Available variations inspired by{' '}
                        <span className="font-mono text-black underline decoration-[#E3FF00] decoration-2 underline-offset-2 dark:text-[#E3FF00] dark:no-underline">
                          {variationSeed}
                        </span>
                      </h2>
                      {variationTakenCount > 0 && (
                        <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                          · {variationTakenCount} taken hidden
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setVariationSeed(null);
                        setVariations([]);
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-neutral-700 hover:bg-white hover:text-black dark:text-neutral-300 dark:hover:bg-[#1A1A1A] dark:hover:text-[#E3FF00]"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Dismiss</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {variations.map((idea) => (
                      <DomainCard
                        key={`var-${idea.domain}`}
                        idea={idea}
                        isGeneratingVariations={activeVariationDomain === idea.domain}
                        onAnalyze={(item) => void fetchDeepAnalysis(item)}
                        onGenerateVariations={(item) => void handleGenerateVariations(item)}
                        isVariation
                        tldStats={tldStatsByExt[idea.tld]}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Filter & Sort Toolbar + Main Grid */}
              <section>
                <ResultsToolbar
                  totalCount={results.length}
                  filteredCount={filteredAndSortedResults.length}
                  checkedCount={availabilityStats.checkedCount}
                  takenCount={availabilityStats.takenCount}
                  availableTlds={availableTlds}
                  availableStyles={availableStyles}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  tldFilter={tldFilter}
                  onTldFilterChange={setTldFilter}
                  styleFilter={styleFilter}
                  onStyleFilterChange={setStyleFilter}
                  minScore={minScore}
                  onMinScoreChange={setMinScore}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  availableOnlyFilter={availableOnlyFilter}
                  onAvailableOnlyFilterChange={setAvailableOnlyFilter}
                  onCopyAllDomains={handleCopyAllResults}
                  onExportCsv={handleExportResultsCsv}
                  onResetFilters={resetFilters}
                  hasActiveFilters={hasActiveFilters}
                  onOpenMobileFilters={() => setMobileFiltersOpen(true)}
                />

                {filteredAndSortedResults.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center dark:border-[#333333] dark:bg-[#0D0D0D]">
                    <p className="text-sm font-medium text-black dark:text-white">
                      No domains match your current filters.
                    </p>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      Try lowering the minimum score or clearing the active filter criteria.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-4 inline-flex h-9 items-center rounded-lg bg-[#E3FF00] px-4 text-xs font-semibold text-black hover:bg-[#d2ec00]"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : viewMode === 'table' ? (
                  <DomainTable
                    items={filteredAndSortedResults}
                    activeVariationDomain={activeVariationDomain}
                    onAnalyze={(item) => void fetchDeepAnalysis(item)}
                    onGenerateVariations={(item) => void handleGenerateVariations(item)}
                    tldStatsByExt={tldStatsByExt}
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filteredAndSortedResults.map((idea) => (
                      <DomainCard
                        key={idea.domain}
                        idea={idea}
                        isGeneratingVariations={activeVariationDomain === idea.domain}
                        onAnalyze={(item) => void fetchDeepAnalysis(item)}
                        onGenerateVariations={(item) => void handleGenerateVariations(item)}
                        tldStats={tldStatsByExt[idea.tld]}
                      />
                    ))}
                  </div>
                )}

                <p className="mt-4 text-[11px] text-neutral-500 dark:text-neutral-400">
                  Availability checks query live RDAP and DNS records as a best-effort filter; confirm final registration status and pricing at a registrar before purchase.
                </p>
              </section>
            </div>
          )}
            </>
          )}

          {/* Below-the-fold SEO Guide, FAQ Accordion & Footer */}
          <SeoContentSection
            activeSlug={activePreset?.slug ?? null}
            activePage={activeTab}
            articleSlug={articleSlug}
            seoIdeaSlug={seoIdeaSlug}
            onSelectPreset={(preset) => applyPreset(preset, true)}
            onSelectPage={(tab) => navigateToTab(tab)}
            onSelectSeoIdea={handleSelectSeoIdea}
          />
          </main>
        </div>
      )}

      {/* Deep Analysis Modal */}
      <AnalysisModal
        idea={selectedIdea}
        analysis={selectedIdea ? analysisCache[selectedIdea.domain] ?? null : null}
        isLoading={isAnalyzing}
        error={analysisError}
        isGeneratingVariations={
          selectedIdea ? activeVariationDomain === selectedIdea.domain : false
        }
        onClose={() => setSelectedIdea(null)}
        onRetry={() => {
          if (selectedIdea) void fetchDeepAnalysis(selectedIdea, true);
        }}
        onGenerateVariations={(item) => void handleGenerateVariations(item)}
        onBulkCheckTlds={handleBulkCheckFromModal}
      />

      {/* Server-Verified Human CAPTCHA Gate */}
      <HumanVerifyModal
        open={captchaOpen}
        onVerified={() => setCaptchaOpen(false)}
      />

      {/* Mobile Fixed Thumb-Zone Navigation Bar */}
      <nav
        aria-label="Workspace pages mobile bottom"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:border-white/12 dark:bg-black/95"
      >
        <div className="grid grid-cols-7">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              { id: 'description', label: 'Create', icon: Sparkles },
              { id: 'two-words', label: '2-Word', icon: Layers },
              { id: 'geo', label: 'Geo', icon: MapPin },
              { id: 'find-buyer', label: 'Buyers', icon: Target },
              { id: 'articles', label: 'Guides', icon: BookOpen },
              { id: 'appraisal', label: 'Value', icon: BadgeDollarSign },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateToTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-14 flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition-colors ${
                  active
                    ? 'text-black dark:text-[#E3FF00]'
                    : 'text-neutral-500 hover:text-black active:text-black dark:text-white/65 dark:hover:text-white dark:active:text-white'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-[3px] rounded-b-full bg-black dark:h-0.5 dark:bg-[#E3FF00]"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
