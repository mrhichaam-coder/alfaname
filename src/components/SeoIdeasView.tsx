import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Layers,
  MapPin,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  IDEA_STYLE_GROUPS,
  SEO_IDEAS_HUB_META,
  SEO_IDEA_CATEGORIES,
  SEO_IDEA_PAGES,
  getDeduplicatedIdeas,
  getSeoIdeaBySlug,
  getSeoIdeasByCategory,
  type IdeaStyleGroup,
  type SeoIdeaCategory,
  type SeoIdeaGeneratorLaunch,
  type SeoIdeaItem,
} from '../data/seoIdeas.ts';
import type { WorkspaceTab } from './Header.tsx';

const SHORTLIST_STORAGE_KEY = 'alfaname-shortlist-v1';

interface SeoIdeasViewProps {
  selectedSlug: string | null;
  onSelectSlug: (slug: string | null) => void;
  onGoHome: () => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onLaunchGenerator: (config: SeoIdeaGeneratorLaunch) => void;
  onBulkCheckDomains: (domains: string[]) => void;
}

const STYLE_GROUP_DESCRIPTIONS: Record<IdeaStyleGroup, string> = {
  'Short & Brandable': 'Compact invented, blended, or clean root names designed for easy recall and distinctive trademark positioning.',
  'Two-Word / Compound': 'Grounded noun and verb pairings that balance clarity, visual imagery, and strong availability.',
  'Keyword / Descriptive': 'Clear category-matching names that communicate your service immediately in search results and outreach.',
};

const GENERATOR_MODES: Array<{
  tab: 'two-words' | 'description' | 'geo';
  title: string;
  description: string;
  href: string;
  icon: typeof Sparkles;
}> = [
  {
    tab: 'two-words',
    title: 'Two-Word Generator',
    description: 'Blend prefixes, curated wordlists, or custom keywords into crisp compound domains.',
    href: '/two-words',
    icon: Layers,
  },
  {
    tab: 'description',
    title: 'Description Generator',
    description: 'Describe your product in plain language and screen brandable options live via RDAP.',
    href: '/description',
    icon: Sparkles,
  },
  {
    tab: 'geo',
    title: 'Geo Generator',
    description: 'Combine target cities and neighborhoods with services for high-intent local SEO domains.',
    href: '/geo',
    icon: MapPin,
  },
];

function loadShortlist(): string[] {
  try {
    const raw = localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

function splitDomainDisplay(domain: string, tld: string): { root: string; ext: string } {
  const lower = domain.toLowerCase();
  const extLower = tld.toLowerCase();
  if (extLower && lower.endsWith(extLower)) {
    return {
      root: domain.slice(0, domain.length - tld.length),
      ext: domain.slice(domain.length - tld.length),
    };
  }
  const dotIdx = domain.lastIndexOf('.');
  if (dotIdx > 0) {
    return { root: domain.slice(0, dotIdx), ext: domain.slice(dotIdx) };
  }
  return { root: domain, ext: '' };
}

export function SeoIdeasView({
  selectedSlug,
  onSelectSlug,
  onGoHome,
  onNavigateTab,
  onLaunchGenerator,
  onBulkCheckDomains,
}: SeoIdeasViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | SeoIdeaCategory>('All');
  const [shortlist, setShortlist] = useState<string[]>(loadShortlist);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlist));
    } catch {
      // Ignore storage write errors
    }
  }, [shortlist]);

  const activePage = useMemo(
    () => (selectedSlug ? getSeoIdeaBySlug(selectedSlug) : null),
    [selectedSlug],
  );

  const shortlistSet = useMemo(
    () => new Set(shortlist.map((d) => d.toLowerCase())),
    [shortlist],
  );

  const toggleShortlist = (domain: string) => {
    const clean = domain.trim();
    const key = clean.toLowerCase();
    setShortlist((prev) => {
      if (prev.some((d) => d.toLowerCase() === key)) {
        return prev.filter((d) => d.toLowerCase() !== key);
      }
      return [...prev, clean];
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleInternalLink = (
    e: React.MouseEvent<HTMLAnchorElement>,
    action: () => void,
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    action();
  };

  const totalIdeaCount = useMemo(
    () => SEO_IDEA_PAGES.reduce((acc, page) => acc + getDeduplicatedIdeas(page).length, 0),
    [],
  );

  const renderShortlistBar = () => {
    if (shortlist.length === 0) return null;
    return (
      <section
        aria-label="Saved domain shortlist"
        className="rounded-xl border border-border-strong bg-surface p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Shortlist ({shortlist.length})
            </p>
            <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
              {shortlist.slice(0, 6).join(', ')}
              {shortlist.length > 6 ? `, +${shortlist.length - 6} more` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy('shortlist-all', shortlist.join('\n'))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              {copiedKey === 'shortlist-all' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-status-available" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy all</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onBulkCheckDomains(shortlist)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Check live</span>
            </button>
            <button
              type="button"
              onClick={() => setShortlist([])}
              aria-label="Clear saved shortlist"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </section>
    );
  };

  // Detail View: /ideas/[slug]
  if (selectedSlug && activePage) {
    const dedupedIdeas = getDeduplicatedIdeas(activePage);
    const groupedIdeas = IDEA_STYLE_GROUPS.map((group) => ({
      group,
      items: dedupedIdeas.filter((item) => item.styleGroup === group),
    })).filter((entry) => entry.items.length > 0);

    const relatedPages = activePage.relatedSlugs
      .map((slug) => getSeoIdeaBySlug(slug))
      .filter((page): page is NonNullable<typeof page> => page !== null);

    return (
      <div className="mx-auto max-w-6xl space-y-12 pb-6">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <a
                href="/"
                onClick={(e) => handleInternalLink(e, onGoHome)}
                className="transition-colors hover:text-foreground hover:underline"
              >
                Home
              </a>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li>
              <a
                href="/ideas"
                onClick={(e) => handleInternalLink(e, () => onSelectSlug(null))}
                className="transition-colors hover:text-foreground hover:underline"
              >
                Ideas
              </a>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li>
              <a
                href="/ideas"
                onClick={(e) =>
                  handleInternalLink(e, () => {
                    setActiveCategory(activePage.category);
                    onSelectSlug(null);
                  })
                }
                className="transition-colors hover:text-foreground hover:underline"
              >
                {activePage.category}
              </a>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li aria-current="page" className="font-medium text-foreground">
              {activePage.title}
            </li>
          </ol>
        </nav>

        {/* Hero & Inline Pre-Filled Generator CTA */}
        <header className="space-y-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-medium text-muted-foreground">
              {activePage.category} · {dedupedIdeas.length} curated examples · 3 naming styles
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl lg:text-5xl">
              {activePage.h1}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {activePage.intro}
            </p>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold text-foreground">
                Pre-filled generator preset
              </p>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {activePage.generatorLaunch.presetSummary}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onLaunchGenerator(activePage.generatorLaunch)}
                className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                <span>{activePage.generatorLaunch.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onBulkCheckDomains(dedupedIdeas.map((i) => i.domain))}
                className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-border-strong bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted sm:text-sm"
              >
                <Search className="h-4 w-4" />
                <span>Check All {dedupedIdeas.length} Live</span>
              </button>
            </div>
          </div>
        </header>

        {renderShortlistBar()}

        {/* Curated Domain Name Ideas Grid Grouped by Naming Style */}
        <section aria-labelledby="curated-ideas-heading" className="space-y-10">
          <div className="border-b border-border pb-4">
            <h2
              id="curated-ideas-heading"
              className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-foreground"
            >
              Curated {activePage.title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Copy individual names, save favorites to your shortlist, or run live RDAP availability checks.
            </p>
          </div>

          {groupedIdeas.map(({ group, items }) => (
            <div key={group} className="space-y-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
                  {group}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {STYLE_GROUP_DESCRIPTIONS[group]}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((item: SeoIdeaItem) => {
                  const isSaved = shortlistSet.has(item.domain.toLowerCase());
                  const isCopied = copiedKey === `idea:${item.domain}`;
                  const { root, ext } = splitDomainDisplay(item.domain, item.tld);

                  return (
                    <article
                      key={item.domain}
                      className="flex flex-col justify-between rounded-xl border border-border bg-surface-elevated p-4 transition-colors hover:border-border-strong"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="min-w-0 break-words font-[family-name:var(--font-display)] text-base font-semibold tracking-tight text-foreground">
                            <span>{root}</span>
                            <span className="font-mono text-sm font-medium text-muted-foreground">
                              {ext}
                            </span>
                          </h4>
                          <span className="shrink-0 font-mono text-[11px] font-medium text-muted-foreground">
                            {item.tld}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {item.note}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-1.5 border-t border-border pt-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleCopy(`idea:${item.domain}`, item.domain)}
                            aria-label={`Copy ${item.domain}`}
                            title={isCopied ? 'Copied' : `Copy ${item.domain}`}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-2 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-muted"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-status-available" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleShortlist(item.domain)}
                            aria-pressed={isSaved}
                            aria-label={
                              isSaved
                                ? `Remove ${item.domain} from shortlist`
                                : `Save ${item.domain} to shortlist`
                            }
                            title={isSaved ? 'Saved to shortlist' : 'Save to shortlist'}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                              isSaved
                                ? 'border-border-strong bg-primary text-primary-foreground'
                                : 'border-border bg-background text-muted-foreground hover:border-border-strong hover:bg-muted hover:text-foreground'
                            }`}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="h-3.5 w-3.5" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onBulkCheckDomains([item.domain])}
                          className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                        >
                          <span>Check</span>
                          <ArrowRight className="h-3 w-3 text-muted-foreground" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {/* Naming Tips & Formula Section */}
        <section aria-labelledby="naming-tips-heading" className="space-y-5">
          <div className="border-b border-border pb-4">
            <h2
              id="naming-tips-heading"
              className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-foreground"
            >
              Naming Tips &amp; Formula
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Practical guidelines tailored for choosing a durable domain in {activePage.title.toLowerCase()}.
            </p>
          </div>

          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activePage.namingTips.map((tip, index) => (
              <li
                key={tip.title}
                className="flex gap-4 rounded-xl border border-border bg-surface p-5"
              >
                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                  {String(index + 1).padStart(2, '0')}.
                </span>
                <div className="space-y-1.5">
                  <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
                    {tip.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {tip.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Niche FAQ Section (aligned with FAQPage JSON-LD) */}
        <section aria-labelledby="topic-faq-heading" className="mx-auto max-w-4xl space-y-5">
          <div className="space-y-1">
            <h2
              id="topic-faq-heading"
              className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-foreground"
            >
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-muted-foreground">
              Quick answers about extensions, brand fit, and screening for {activePage.title.toLowerCase()}.
            </p>
          </div>

          <div className="divide-y divide-border rounded-xl border border-border bg-surface-elevated">
            {activePage.faq.map((item) => (
              <details key={item.question} open className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground transition-colors hover:bg-muted sm:text-base">
                  <h3 className="inline font-semibold text-foreground">{item.question}</h3>
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                  {item.answer}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* Internal Cross-Linking: Related Categories & Generator Modes */}
        <section aria-labelledby="related-categories-heading" className="space-y-6 border-t border-border pt-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="related-categories-heading"
                className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-foreground"
              >
                Related Categories
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Explore sibling naming guides or jump straight into any generator style.
              </p>
            </div>
            <a
              href="/ideas"
              onClick={(e) => handleInternalLink(e, () => onSelectSlug(null))}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:underline"
            >
              <span>Browse all ideas</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPages.map((page) => (
              <a
                key={page.slug}
                href={`/ideas/${page.slug}`}
                onClick={(e) => handleInternalLink(e, () => onSelectSlug(page.slug))}
                className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-surface-elevated"
              >
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">{page.category}</p>
                  <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground group-hover:underline">
                    {page.title}
                  </h3>
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {page.metaDescription}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-foreground">
                  <span>View {getDeduplicatedIdeas(page).length} ideas</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 md:grid-cols-3">
            {GENERATOR_MODES.map((mode) => {
              const Icon = mode.icon;
              return (
                <a
                  key={mode.tab}
                  href={mode.href}
                  onClick={(e) => handleInternalLink(e, () => onNavigateTab(mode.tab))}
                  className="group flex items-start gap-3 rounded-xl border border-border bg-surface-elevated p-4 transition-colors hover:border-border-strong"
                >
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-foreground group-hover:underline">
                      {mode.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {mode.description}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // Fallback for unknown /ideas/[slug]
  if (selectedSlug && !activePage) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-border bg-surface p-8 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-foreground">
          Topic Not Found
        </h1>
        <p className="text-sm text-muted-foreground">
          That domain ideas guide does not exist. Explore our browseable category directory to pick a live topic.
        </p>
        <div className="pt-2">
          <a
            href="/ideas"
            onClick={(e) => handleInternalLink(e, () => onSelectSlug(null))}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <span>Browse All Ideas</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    );
  }

  // Hub View: /ideas
  const query = searchQuery.trim().toLowerCase();
  const visibleCategories = SEO_IDEA_CATEGORIES.filter(
    (category) => activeCategory === 'All' || activeCategory === category,
  )
    .map((category) => {
      const pages = getSeoIdeasByCategory(category).filter((page) => {
        if (!query) return true;
        const haystack = [
          page.title,
          page.h1,
          page.category,
          page.metaDescription,
          page.primaryKeyword,
          ...page.ideas.slice(0, 8).map((i) => i.domain),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      });
      return { category, pages };
    })
    .filter((entry) => entry.pages.length > 0);

  return (
    <div className="mx-auto max-w-6xl space-y-10 pb-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <a
              href="/"
              onClick={(e) => handleInternalLink(e, onGoHome)}
              className="transition-colors hover:text-foreground hover:underline"
            >
              Home
            </a>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="h-3.5 w-3.5" />
          </li>
          <li aria-current="page" className="font-medium text-foreground">
            Ideas
          </li>
        </ol>
      </nav>

      {/* Hub Hero */}
      <header className="space-y-5">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-medium tabular-nums text-muted-foreground">
            {SEO_IDEA_CATEGORIES.length} categories · {SEO_IDEA_PAGES.length} topic guides ·{' '}
            {totalIdeaCount} curated examples
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-balance text-foreground sm:text-4xl lg:text-5xl">
            {SEO_IDEAS_HUB_META.h1}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {SEO_IDEAS_HUB_META.intro}
          </p>
        </div>

        {/* Search & Category Filter Controls */}
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics, industries, or example names..."
              aria-label="Search domain name idea categories"
              className="h-10 w-full rounded-lg border border-border bg-background pr-9 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-border-strong focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter by naming category"
            className="flex flex-wrap gap-1.5"
          >
            {(['All', ...SEO_IDEA_CATEGORIES] as const).map((cat) => {
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(cat)}
                  className={`inline-flex h-8 items-center whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:border-border-strong hover:text-foreground'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {renderShortlistBar()}

      {/* Grouped Category Sections */}
      {visibleCategories.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong bg-surface p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No categories matched &ldquo;{searchQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('All');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-lg border border-border-strong bg-background px-4 text-xs font-medium text-foreground hover:bg-muted"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {visibleCategories.map(({ category, pages }) => (
            <section
              key={category}
              aria-labelledby={`cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
              className="space-y-4"
            >
              <div className="flex items-baseline justify-between border-b border-border pb-3">
                <h2
                  id={`cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  {category}
                </h2>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {pages.length} {pages.length === 1 ? 'guide' : 'guides'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {pages.map((page) => {
                  const ideas = getDeduplicatedIdeas(page);
                  return (
                    <article
                      key={page.slug}
                      className="group flex flex-col justify-between rounded-xl border border-border bg-surface-elevated p-5 transition-colors hover:border-border-strong"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
                            <a
                              href={`/ideas/${page.slug}`}
                              onClick={(e) => handleInternalLink(e, () => onSelectSlug(page.slug))}
                              className="hover:underline"
                            >
                              {page.title}
                            </a>
                          </h3>
                          <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                            {ideas.length} ideas
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {page.metaDescription}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {ideas
                            .slice(0, 3)
                            .map((i) => i.domain)
                            .join(' · ')}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
                        <a
                          href={`/ideas/${page.slug}`}
                          onClick={(e) => handleInternalLink(e, () => onSelectSlug(page.slug))}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:underline"
                        >
                          <span>Explore guide</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onLaunchGenerator(page.generatorLaunch)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Launch preset</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Generator Modes Strip */}
      <section aria-labelledby="hub-modes-heading" className="space-y-4 border-t border-border pt-10">
        <div className="space-y-1">
          <h2
            id="hub-modes-heading"
            className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            Generate Fresh Ideas by Style
          </h2>
          <p className="text-sm text-muted-foreground">
            Open any core generator directly to brainstorm and screen new domains live.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {GENERATOR_MODES.map((mode) => {
            const Icon = mode.icon;
            return (
              <a
                key={mode.tab}
                href={mode.href}
                onClick={(e) => handleInternalLink(e, () => onNavigateTab(mode.tab))}
                className="group flex items-start gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-surface-elevated"
              >
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-sm font-semibold text-foreground group-hover:underline">
                    {mode.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {mode.description}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
