import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Link2,
  Search,
} from 'lucide-react';
import {
  DOMAIN_ARTICLES,
  type ArticleCategory,
  type DomainArticle,
} from '../data/domainArticles.ts';
import type { WorkspaceTab } from './Header.tsx';

interface ArticlesViewProps {
  selectedSlug: string | null;
  onSelectArticle: (slug: string | null) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

const CATEGORY_FILTERS: Array<'All' | ArticleCategory> = [
  'All',
  'Sales Reports',
  'Branding',
  'Valuation',
  'Strategy',
  'Local SEO',
  'Technical',
  'Extensions',
];

function XLogoIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function ArticlesView({
  selectedSlug,
  onSelectArticle,
  onNavigate,
}: ArticlesViewProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | ArticleCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const activeArticle: DomainArticle | null = useMemo(() => {
    if (!selectedSlug) return null;
    return DOMAIN_ARTICLES.find((article) => article.slug === selectedSlug) ?? null;
  }, [selectedSlug]);

  useEffect(() => {
    if (selectedSlug && !activeArticle) {
      onSelectArticle(null);
    }
  }, [selectedSlug, activeArticle, onSelectArticle]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DOMAIN_ARTICLES.filter((article) => {
      if (activeCategory !== 'All' && article.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.sections.some(
          (sec) =>
            sec.heading.toLowerCase().includes(q) ||
            sec.paragraphs.some((p) => p.toLowerCase().includes(q)),
        )
      );
    });
  }, [activeCategory, searchQuery]);

  const activeIndex = activeArticle
    ? DOMAIN_ARTICLES.findIndex((item) => item.slug === activeArticle.slug)
    : -1;
  const previousArticle =
    activeIndex > 0 ? DOMAIN_ARTICLES[activeIndex - 1] : null;
  const nextArticle =
    activeIndex >= 0 && activeIndex < DOMAIN_ARTICLES.length - 1
      ? DOMAIN_ARTICLES[activeIndex + 1]
      : null;

  if (activeArticle) {
    const articleUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}#/articles/${activeArticle.slug}`
        : `https://alfaname.com/#/articles/${activeArticle.slug}`;
    const articleHost =
      typeof window !== 'undefined' ? window.location.hostname : 'alfaname.com';

    const shareText = activeArticle.xSharePost
      ? activeArticle.xSharePost
      : activeArticle.topSpotlights && activeArticle.topSpotlights.length > 0
        ? `${activeArticle.category} — ${activeArticle.publishedAt}\n\n${activeArticle.topSpotlights
            .slice(0, 3)
            .map((item) => `${item.rank}. ${item.domain} — ${item.price}`)
            .join('\n')}\n\nFull breakdown & insights:\n\n#DomainNames #DomainInvesting`
        : `${activeArticle.category} | ${activeArticle.title}\n\n${activeArticle.excerpt}\n\n#DomainNames #Branding`;

    const xShareUrl = `https://x.com/intent/tweet?${new URLSearchParams({
      text: shareText,
      url: articleUrl,
    }).toString()}`;

    const isCopied = copiedSlug === activeArticle.slug;

    const handleCopyLink = async () => {
      try {
        await navigator.clipboard.writeText(articleUrl);
        setCopiedSlug(activeArticle.slug);
        window.setTimeout(() => {
          setCopiedSlug((curr) => (curr === activeArticle.slug ? null : curr));
        }, 2200);
      } catch {
        // Ignore clipboard errors
      }
    };

    return (
      <article className="mx-auto max-w-3xl space-y-6">
        <div className="border-b border-neutral-200 pb-6 dark:border-white/10">
          <button
            type="button"
            onClick={() => onSelectArticle(null)}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-neutral-600 transition-colors hover:text-black dark:text-neutral-400 dark:hover:text-[#E3FF00]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to all articles</span>
          </button>

          <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
              {activeArticle.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.readTime}</span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.publishedAt}</span>
          </p>

          <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-balance text-neutral-950 sm:text-3xl dark:text-white">
            {activeArticle.title}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base dark:text-neutral-400">
            {activeArticle.excerpt}
          </p>

          {/* Share Actions */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a
              href={xShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-black px-3.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <XLogoIcon className="h-3.5 w-3.5" />
              <span>Share on X</span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
            >
              {isCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Copy link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Featured Image */}
        {activeArticle.featuredImage && (
          <figure className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50 dark:border-[#262626] dark:bg-[#0D0D0D]">
            <img
              src={activeArticle.featuredImage}
              alt={activeArticle.featuredImageAlt ?? activeArticle.title}
              className="aspect-video w-full object-cover"
              loading="eager"
              decoding="async"
            />
            {activeArticle.featuredImageCaption && (
              <figcaption className="border-t border-neutral-200 px-4 py-2.5 text-xs text-neutral-600 dark:border-[#1F1F1F] dark:text-neutral-400">
                {activeArticle.featuredImageCaption}
              </figcaption>
            )}
          </figure>
        )}

        {/* Reported Domain Sales Table */}
        {activeArticle.salesHighlight && activeArticle.salesHighlight.length > 0 && (
          <section
            aria-label="Reported domain sales summary"
            className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#0D0D0D]"
          >
            <div className="border-b border-neutral-200 px-5 py-3.5 dark:border-[#1F1F1F]">
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                Reported Sales Snapshot
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Recent high-value closings tracked across public auctions and marketplaces
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                <thead className="bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:bg-[#141414] dark:text-neutral-400">
                  <tr>
                    <th className="px-5 py-3">Domain</th>
                    <th className="px-4 py-3 text-right">Sale Price</th>
                    <th className="px-4 py-3">Venue</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-5 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-[#1F1F1F]">
                  {activeArticle.salesHighlight.map((row) => (
                    <tr
                      key={row.domain}
                      className="transition-colors hover:bg-neutral-50/70 dark:hover:bg-[#141414]/70"
                    >
                      <td className="px-5 py-3 font-mono text-sm font-semibold text-black dark:text-white">
                        {row.domain}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-black dark:text-[#E3FF00]">
                        {row.price}
                      </td>
                      <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">
                        {row.venue}
                      </td>
                      <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                        {row.type}
                      </td>
                      <td className="px-5 py-3 text-neutral-500 dark:text-neutral-400">
                        {row.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Top 3 High-Price Sales Breakdown */}
        {activeArticle.topSpotlights && activeArticle.topSpotlights.length > 0 && (
          <section aria-label="Top three highest-priced sales" className="space-y-4">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-black dark:text-white">
                Top 3 High-Price Sales: Detailed Breakdown
              </h2>
              <p className="mt-1 text-xs text-neutral-500 sm:text-sm dark:text-neutral-400">
                Why these three domains commanded the highest prices in this report.
              </p>
            </div>
            <div className="space-y-3">
              {activeArticle.topSpotlights.map((item) => (
                <div
                  key={item.domain}
                  className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-100 pb-3 dark:border-[#1F1F1F]">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs font-semibold tabular-nums text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                        #{String(item.rank).padStart(2, '0')}
                      </span>
                      <h3 className="font-mono text-lg font-bold text-black sm:text-xl dark:text-white">
                        {item.domain}
                      </h3>
                    </div>
                    <span className="font-mono text-lg font-bold tabular-nums text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 sm:text-xl dark:text-[#E3FF00] dark:no-underline">
                      {item.price}
                    </span>
                  </div>

                  <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="font-medium text-neutral-800 dark:text-neutral-200">
                      {item.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.venue}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.profile}</span>
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {item.summary}
                  </p>

                  <ul className="mt-3.5 space-y-2">
                    {item.highlights.map((detail) => (
                      <li
                        key={detail}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-700 sm:text-sm dark:text-neutral-300"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-black dark:text-[#E3FF00]" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Key Takeaways */}
        <section
          aria-label="Key takeaways"
          className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-[#262626] dark:bg-[#101010]"
        >
          <h2 className="font-[family-name:var(--font-display)] text-sm font-bold text-black dark:text-white">
            Key Takeaways
          </h2>
          <ul className="mt-3 space-y-2">
            {activeArticle.keyTakeaways.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-700 sm:text-sm dark:text-neutral-300"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-black dark:text-[#E3FF00]" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Article Sections */}
        <div className="space-y-6">
          {activeArticle.sections.map((section, idx) => (
            <section
              key={section.heading}
              className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold tabular-nums text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-black dark:text-white">
                  {section.heading}
                </h2>
              </div>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-sm leading-relaxed text-neutral-700 sm:text-[15px] dark:text-neutral-300"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Action Strip */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-black/20 bg-[#F6FAD2] p-5 sm:flex-row sm:items-center sm:p-6 dark:border-[#E3FF00]/35 dark:bg-[#121406]">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
              Put this guide into practice
            </h2>
            <p className="mt-1 text-xs text-neutral-700 sm:text-sm dark:text-neutral-300">
              Launch the matching Alfa Name tool to screen and evaluate real domain candidates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(activeArticle.ctaTarget)}
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#E3FF00] px-4 text-xs font-bold text-black shadow-xs transition-colors hover:bg-[#d2ec00]"
          >
            <span>{activeArticle.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>

        {/* Bottom Share Bar with Post Preview */}
        <section
          aria-label="Share this article on X"
          className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                Share on X
              </h2>
              <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                Preview the formatted post before publishing to your timeline.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={xShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg bg-black px-3.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                <XLogoIcon className="h-3.5 w-3.5" />
                <span>Post on X</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                {isCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-[#E3FF00]" />
                    <span>Link copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#141414]">
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-black dark:text-white">
                  Alfa Name
                </span>
                <span className="text-neutral-500 dark:text-neutral-400">
                  · Post preview
                </span>
              </div>
              <XLogoIcon className="h-3.5 w-3.5 text-neutral-400 dark:text-neutral-500" />
            </div>
            <p className="whitespace-pre-line text-xs leading-relaxed text-neutral-800 sm:text-sm dark:text-neutral-200">
              {shareText}
            </p>
            <p className="mt-2 truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
              {articleUrl}
            </p>
            {activeArticle.featuredImage && (
              <div className="mt-3 overflow-hidden rounded-lg border border-neutral-200 dark:border-[#262626]">
                <img
                  src={activeArticle.featuredImage}
                  alt={activeArticle.featuredImageAlt ?? activeArticle.title}
                  className="aspect-video w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="border-t border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-[#262626] dark:bg-[#101010]">
                  <p className="truncate text-[11px] font-semibold text-black dark:text-white">
                    {activeArticle.metaTitle ?? activeArticle.title}
                  </p>
                  <p className="truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                    {articleHost}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Prev / Next Navigation */}
        {(previousArticle || nextArticle) && (
          <nav
            aria-label="More domain articles"
            className="grid grid-cols-1 gap-3 border-t border-neutral-200 pt-6 sm:grid-cols-2 dark:border-white/10"
          >
            {previousArticle ? (
              <button
                type="button"
                onClick={() => onSelectArticle(previousArticle.slug)}
                className="flex flex-col items-start rounded-xl border border-neutral-200 bg-white p-4 text-left transition-colors hover:border-black dark:border-[#262626] dark:bg-[#0D0D0D] dark:hover:border-[#E3FF00]"
              >
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Previous article
                </span>
                <span className="mt-1 font-[family-name:var(--font-display)] text-sm font-semibold text-black dark:text-white">
                  {previousArticle.title}
                </span>
              </button>
            ) : (
              <div className="hidden sm:block" />
            )}

            {nextArticle && (
              <button
                type="button"
                onClick={() => onSelectArticle(nextArticle.slug)}
                className="flex flex-col items-end rounded-xl border border-neutral-200 bg-white p-4 text-right transition-colors hover:border-black dark:border-[#262626] dark:bg-[#0D0D0D] dark:hover:border-[#E3FF00]"
              >
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Next article
                </span>
                <span className="mt-1 font-[family-name:var(--font-display)] text-sm font-semibold text-black dark:text-white">
                  {nextArticle.title}
                </span>
              </button>
            )}
          </nav>
        )}
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="border-b border-neutral-200 pb-6 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
            Domain Guides & Strategy
          </p>
          <button
            type="button"
            onClick={() => onNavigate('description')}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black hover:bg-[#E3FF00] dark:border-white/15 dark:bg-[#111111] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
          >
            <span>Open Generator</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-balance text-neutral-950 sm:text-3xl dark:text-white">
          Domain Name Articles
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          Practical guides on choosing memorable domain names, understanding domain appraisals, choosing extensions, and verifying availability.
        </p>
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          {DOMAIN_ARTICLES.length} guides · Updated December 2026
        </p>

        {/* Search & Category Filter */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Filter articles by category"
            className="flex flex-wrap gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100/90 p-1.5 dark:border-white/12 dark:bg-[#0D0D0D]"
          >
            {CATEGORY_FILTERS.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(category)}
                  className={`inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#E3FF00] text-black shadow-xs'
                      : 'text-neutral-600 hover:bg-white hover:text-black dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles..."
              aria-label="Search domain articles"
              className="h-10 w-full rounded-xl border border-neutral-300 bg-white pr-3 pl-9 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:h-9 sm:text-xs dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
            />
          </div>
        </div>
      </div>

      {/* Article Cards Grid */}
      {filteredArticles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-12 text-center dark:border-[#333333] dark:bg-[#0D0D0D]">
          <BookOpen className="mx-auto h-6 w-6 text-neutral-400" />
          <p className="mt-3 text-sm font-semibold text-black dark:text-white">
            No articles match your filter
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Clear your search query or switch back to All categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory('All');
              setSearchQuery('');
            }}
            className="mt-4 inline-flex h-9 items-center rounded-lg bg-[#E3FF00] px-4 text-xs font-bold text-black hover:bg-[#d2ec00]"
          >
            Show All Articles
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredArticles.map((article) => (
            <article
              key={article.slug}
              className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-colors hover:border-black dark:border-[#262626] dark:bg-[#0D0D0D] dark:hover:border-[#E3FF00]/70 ${
                article.featuredImage ? 'md:col-span-2' : ''
              }`}
            >
              {article.featuredImage && (
                <button
                  type="button"
                  onClick={() => onSelectArticle(article.slug)}
                  className="block w-full overflow-hidden border-b border-neutral-200 text-left dark:border-[#1F1F1F]"
                  aria-label={`Read ${article.title}`}
                >
                  <img
                    src={article.featuredImage}
                    alt={article.featuredImageAlt ?? article.title}
                    className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                    loading="lazy"
                    decoding="async"
                  />
                </button>
              )}
              <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  <span className="font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                    {article.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.publishedAt}</span>
                </p>

                <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-black dark:text-white">
                  <button
                    type="button"
                    onClick={() => onSelectArticle(article.slug)}
                    className="text-left hover:underline hover:decoration-[#E3FF00] hover:decoration-2 hover:underline-offset-4 dark:hover:text-[#E3FF00] dark:hover:no-underline"
                  >
                    {article.title}
                  </button>
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-neutral-600 sm:text-sm dark:text-neutral-400">
                  {article.excerpt}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-3.5 dark:border-[#1F1F1F]">
                <button
                  type="button"
                  onClick={() => onSelectArticle(article.slug)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 hover:bg-[#E3FF00] sm:min-h-0 dark:text-[#E3FF00] dark:no-underline dark:hover:bg-transparent dark:hover:underline"
                >
                  <span>Read article</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
