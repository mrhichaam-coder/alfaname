import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  ExternalLink,
  HelpCircle,
  Link2,
  Newspaper,
  RefreshCw,
  Rss,
  Search,
  Tag,
} from 'lucide-react';
import {
  DOMAIN_ARTICLES,
  type ArticleCategory,
  type DomainArticle,
} from '../data/domainArticles.ts';
import { readJsonSafely } from '../utils/safeJson.ts';
import type { WorkspaceTab } from './Header.tsx';

interface GoogleNewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  isoDate: string;
}

type NewsTopic = 'all' | 'sales' | 'icann' | 'ai' | 'branding';

const NEWS_TOPICS: Array<{ id: NewsTopic; label: string }> = [
  { id: 'all', label: 'All News' },
  { id: 'sales', label: 'Domain Sales' },
  { id: 'icann', label: 'ICANN & Policy' },
  { id: 'ai', label: '.AI & Startups' },
  { id: 'branding', label: 'Small Business' },
];

interface ArticlesViewProps {
  selectedSlug: string | null;
  onSelectArticle: (slug: string | null) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

const CATEGORY_FILTERS: Array<'All' | ArticleCategory> = [
  'All',
  'Google News',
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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newsTopic, setNewsTopic] = useState<NewsTopic>('all');
  const [newsItems, setNewsItems] = useState<GoogleNewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);

  const [dynamicArticles, setDynamicArticles] = useState<DomainArticle[]>([]);

  useEffect(() => {
    fetch('/api/articles/dynamic')
      .then((res) => res.json())
      .then((data) => {
        if (data && Array.isArray(data.articles)) {
          setDynamicArticles(data.articles);
        }
      })
      .catch(() => {});
  }, []);

  const allArticles = useMemo(() => {
    const existingSlugs = new Set(DOMAIN_ARTICLES.map((a) => a.slug));
    const uniqueDyn = dynamicArticles.filter((d) => !existingSlugs.has(d.slug));
    return [...uniqueDyn, ...DOMAIN_ARTICLES];
  }, [dynamicArticles]);

  const loadGoogleNews = async (topic: NewsTopic, refresh = false) => {
    setNewsLoading(true);
    setNewsError(null);
    try {
      const res = await fetch(
        `/api/news/domains?topic=${encodeURIComponent(topic)}${refresh ? '&refresh=1' : ''}`,
      );
      const parsed = await readJsonSafely<{ items?: GoogleNewsItem[]; error?: string }>(res);
      if (!parsed.ok || !parsed.data) {
        throw new Error('Could not load Google News headlines.');
      }
      if (!res.ok) {
        throw new Error(parsed.data.error || 'Could not load Google News headlines.');
      }
      setNewsItems(Array.isArray(parsed.data.items) ? parsed.data.items : []);
    } catch (err) {
      setNewsError(err instanceof Error ? err.message : 'Unable to reach Google News.');
    } finally {
      setNewsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedSlug) {
      void loadGoogleNews(newsTopic, false);
    }
  }, [selectedSlug, newsTopic]);

  const activeArticle: DomainArticle | null = useMemo(() => {
    if (!selectedSlug) return null;
    return allArticles.find((article) => article.slug === selectedSlug) ?? null;
  }, [selectedSlug, allArticles]);

  useEffect(() => {
    if (selectedSlug && !activeArticle) {
      onSelectArticle(null);
    }
  }, [selectedSlug, activeArticle, onSelectArticle]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allArticles.filter((article) => {
      if (activeCategory !== 'All' && article.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.primaryKeyword.toLowerCase().includes(q) ||
        article.longTailKeywords.some((kw) => kw.toLowerCase().includes(q)) ||
        article.sections.some(
          (sec) =>
            sec.heading.toLowerCase().includes(q) ||
            sec.paragraphs.some((p) => p.toLowerCase().includes(q)),
        )
      );
    });
  }, [activeCategory, searchQuery]);

  const activeIndex = activeArticle
    ? allArticles.findIndex((item) => item.slug === activeArticle.slug)
    : -1;
  const previousArticle =
    activeIndex > 0 ? allArticles[activeIndex - 1] : null;
  const nextArticle =
    activeIndex >= 0 && activeIndex < allArticles.length - 1
      ? allArticles[activeIndex + 1]
      : null;

  if (activeArticle) {
    const articleUrl = `https://alfaname.com/articles/${activeArticle.slug}`;
    const articleHost = 'alfaname.com';

    const shareText = activeArticle.xSharePost ?? activeArticle.title;

    const xShareUrl = `https://x.com/intent/tweet?${new URLSearchParams({
      text: shareText,
      url: articleUrl,
    }).toString()}`;

    const linkedInShareUrl = `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({
      url: articleUrl,
    }).toString()}`;

    const redditShareUrl = `https://www.reddit.com/submit?${new URLSearchParams({
      url: articleUrl,
      title: activeArticle.title,
    }).toString()}`;

    const htmlCitation = `<a href="${articleUrl}" title="${activeArticle.title}">${activeArticle.primaryKeyword}</a>`;
    const markdownCitation = `[${activeArticle.primaryKeyword}](${articleUrl})`;

    const handleCopyValue = async (key: string, value: string) => {
      try {
        await navigator.clipboard.writeText(value);
        setCopiedKey(key);
        window.setTimeout(() => {
          setCopiedKey((curr) => (curr === key ? null : curr));
        }, 2200);
      } catch {
        // Ignore clipboard errors
      }
    };

    const isCopied = copiedKey === `link:${activeArticle.slug}`;
    const isHtmlCopied = copiedKey === `html:${activeArticle.slug}`;
    const isMdCopied = copiedKey === `md:${activeArticle.slug}`;

    return (
      <article className="mx-auto max-w-3xl space-y-6">
        <div className="border-b border-neutral-200 pb-6 dark:border-white/10">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <a
              href="/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onNavigate('home');
              }}
              className="hover:text-black dark:hover:text-[#E3FF00]"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <a
              href="/articles"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onSelectArticle(null);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-neutral-700 transition-colors hover:text-black dark:text-neutral-300 dark:hover:text-[#E3FF00]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Articles</span>
            </a>
          </nav>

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
            <a
              href={linkedInShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>LinkedIn</span>
            </a>
            <a
              href={redditShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Reddit</span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopyValue(`link:${activeArticle.slug}`, articleUrl)}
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

        {/* Market Volume Metrics Strip */}
        {activeArticle.marketMetrics && activeArticle.marketMetrics.length > 0 && (
          <section
            aria-label="Market session volume metrics"
            className="grid grid-cols-1 divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4 dark:divide-[#1F1F1F] dark:border-[#262626] dark:bg-[#0D0D0D]"
          >
            {activeArticle.marketMetrics.map((metric) => (
              <div key={metric.label} className="p-4 sm:p-5">
                <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {metric.label}
                </p>
                <p className="mt-1 font-mono text-xl font-bold tracking-tight tabular-nums text-black dark:text-[#E3FF00]">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                  {metric.detail}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* Featured Image */}
        {activeArticle.featuredImage && (
          <figure className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50 dark:border-[#262626] dark:bg-[#0D0D0D]">
            <img
              src={activeArticle.featuredImage}
              alt={activeArticle.featuredImageAlt ?? activeArticle.title}
              referrerPolicy="no-referrer"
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

        {/* Historical Resale Comparisons */}
        {activeArticle.historyComparisons && activeArticle.historyComparisons.length > 0 && (
          <section
            aria-label="Sales with prior resale history"
            className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#0D0D0D]"
          >
            <div className="border-b border-neutral-200 px-5 py-3.5 dark:border-[#1F1F1F]">
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                Sales With History: Multi-Year Appreciation &amp; Pullbacks
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Verified prior transactions compared against December 19 resale prices
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] text-left text-xs sm:text-sm">
                <thead className="bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:bg-[#141414] dark:text-neutral-400">
                  <tr>
                    <th className="px-5 py-3">Domain</th>
                    <th className="px-4 py-3 text-right">New Sale</th>
                    <th className="px-4 py-3 text-right">Prior Sale</th>
                    <th className="px-4 py-3">Prior Venue &amp; Date</th>
                    <th className="px-5 py-3 text-right">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-[#1F1F1F]">
                  {activeArticle.historyComparisons.map((item) => (
                    <tr
                      key={item.domain}
                      className="transition-colors hover:bg-neutral-50/70 dark:hover:bg-[#141414]/70"
                    >
                      <td className="px-5 py-3 font-mono text-sm font-semibold text-black dark:text-white">
                        {item.domain}
                        <span className="ml-2 font-sans text-xs font-normal text-neutral-500 dark:text-neutral-400">
                          · {item.newVenue}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-black dark:text-white">
                        {item.newPrice}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                        {item.previousPrice}
                      </td>
                      <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                        {item.previousVenue} · {item.previousDate}
                      </td>
                      <td
                        className={`px-5 py-3 text-right font-mono text-xs font-bold tabular-nums ${
                          item.trend === 'up'
                            ? 'text-emerald-700 dark:text-[#E3FF00]'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {item.changeLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Active Auction Watchlist */}
        {activeArticle.auctionWatchlist && activeArticle.auctionWatchlist.length > 0 && (
          <section
            aria-label="Active domain auction watchlist"
            className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#0D0D0D]"
          >
            <div className="border-b border-neutral-200 px-5 py-3.5 dark:border-[#1F1F1F]">
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                Active Bidding Watchlist
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Most contested live auctions tracked alongside the daily closing ledger
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                <thead className="bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:bg-[#141414] dark:text-neutral-400">
                  <tr>
                    <th className="px-5 py-3">Domain</th>
                    <th className="px-4 py-3 text-right">Bids</th>
                    <th className="px-4 py-3">Venue</th>
                    <th className="px-4 py-3">Closes</th>
                    <th className="px-5 py-3">Market Angle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-[#1F1F1F]">
                  {activeArticle.auctionWatchlist.map((lot) => (
                    <tr
                      key={lot.domain}
                      className="transition-colors hover:bg-neutral-50/70 dark:hover:bg-[#141414]/70"
                    >
                      <td className="px-5 py-3 font-mono text-sm font-semibold text-black dark:text-white">
                        {lot.domain}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-black dark:text-[#E3FF00]">
                        {lot.bids}
                      </td>
                      <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">
                        {lot.venue}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-neutral-600 dark:text-neutral-400">
                        {lot.endDate}
                      </td>
                      <td className="px-5 py-3 text-neutral-600 dark:text-neutral-400">
                        {lot.angle}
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

        {/* Comparison Table */}
        {activeArticle.comparisonTable && (
          <section
            aria-label={activeArticle.comparisonTable.title}
            className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#0D0D0D]"
          >
            <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-3.5 dark:border-[#262626] dark:bg-[#101010]">
              <h2 className="font-[family-name:var(--font-display)] text-sm font-bold text-black dark:text-white">
                {activeArticle.comparisonTable.title}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/60 dark:border-[#262626] dark:bg-[#141414]">
                    {activeArticle.comparisonTable.headers.map((header) => (
                      <th
                        key={header}
                        scope="col"
                        className="px-4 py-3 font-semibold text-neutral-950 dark:text-white"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-[#262626]">
                  {activeArticle.comparisonTable.rows.map((row) => (
                    <tr key={row[0]} className="align-top">
                      {row.map((cell, cellIdx) => (
                        <td
                          key={`${row[0]}-${cellIdx}`}
                          className={
                            cellIdx === 0
                              ? 'px-4 py-3 font-semibold whitespace-nowrap text-neutral-950 dark:text-white'
                              : 'px-4 py-3 text-neutral-700 dark:text-neutral-300'
                          }
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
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
              <div className="mt-3 space-y-2.5">
                {section.paragraphs.map((paragraph) => {
                  if (paragraph.startsWith('• ')) {
                    const body = paragraph.slice(2);
                    const sepIdx = body.indexOf(' — ');
                    const colonIdx = sepIdx === -1 ? body.indexOf(': ') : -1;
                    const splitIdx = sepIdx !== -1 ? sepIdx : colonIdx;
                    const sepLen = sepIdx !== -1 ? 3 : 2;
                    return (
                      <div
                        key={paragraph}
                        className="flex items-start gap-2.5 pl-1 text-sm leading-relaxed text-neutral-700 sm:text-[15px] dark:text-neutral-300"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-black dark:bg-[#E3FF00]"
                        />
                        {splitIdx !== -1 ? (
                          <p>
                            <strong className="font-semibold text-neutral-950 dark:text-white">
                              {body.slice(0, splitIdx)}
                            </strong>
                            {body.slice(splitIdx, splitIdx + sepLen)}
                            {body.slice(splitIdx + sepLen)}
                          </p>
                        ) : (
                          <p>{body}</p>
                        )}
                      </div>
                    );
                  }
                  if (paragraph.length <= 40 && paragraph.endsWith(':') && !paragraph.includes('. ')) {
                    return (
                      <h3
                        key={paragraph}
                        className="pt-2 text-sm font-bold text-neutral-950 sm:text-[15px] dark:text-white"
                      >
                        {paragraph.slice(0, -1)}
                      </h3>
                    );
                  }
                  return (
                    <p
                      key={paragraph}
                      className="text-sm leading-relaxed text-neutral-700 sm:text-[15px] dark:text-neutral-300"
                    >
                      {paragraph}
                    </p>
                  );
                })}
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

        {/* Visible FAQ Section (aligned with FAQPage Schema.org) */}
        {activeArticle.faq && activeArticle.faq.length > 0 && (
          <section
            aria-label="Frequently asked questions"
            className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-black dark:text-[#E3FF00]" />
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                Frequently Asked Questions
              </h2>
            </div>
            <div className="divide-y divide-neutral-200 dark:divide-[#1F1F1F]">
              {activeArticle.faq.map((item) => (
                <div key={item.question} className="py-3 first:pt-1 last:pb-0">
                  <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                    {item.question}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-700 sm:text-sm dark:text-neutral-300">
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Covered Search Topics & Citation / Social Syndication */}
        <section
          aria-label="Share and cite this article"
          className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                Share &amp; Cite This Guide
              </h2>
              <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                Share across X, LinkedIn, or Reddit, or copy a clean keyword-anchored backlink snippet.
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
              <a
                href={linkedInShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>LinkedIn</span>
              </a>
              <a
                href={redditShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3.5 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Reddit</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyValue(`link:${activeArticle.slug}`, articleUrl)}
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
                  · Social post &amp; citation preview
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
                  referrerPolicy="no-referrer"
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

          {/* Backlink Citation Helpers & Topic Keywords */}
          <div className="space-y-3 border-t border-neutral-200 pt-4 dark:border-[#262626]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-black dark:text-white">
                <Code2 className="h-3.5 w-3.5 text-neutral-500 dark:text-[#E3FF00]" />
                <span>Cite in an article or newsletter</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyValue(`html:${activeArticle.slug}`, htmlCitation)
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 text-[11px] font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
                >
                  {isHtmlCopied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600 dark:text-[#E3FF00]" />
                      <span>HTML copied</span>
                    </>
                  ) : (
                    <>
                      <Code2 className="h-3 w-3" />
                      <span>Copy HTML backlink</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyValue(`md:${activeArticle.slug}`, markdownCitation)
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 text-[11px] font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
                >
                  {isMdCopied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600 dark:text-[#E3FF00]" />
                      <span>Markdown copied</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3 w-3" />
                      <span>Copy Markdown link</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                <Tag className="h-3 w-3" />
                <span>Topics:</span>
              </span>
              {[activeArticle.primaryKeyword, ...activeArticle.longTailKeywords].map((kw) => (
                <span
                  key={kw}
                  className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:border-[#262626] dark:bg-[#141414] dark:text-neutral-300"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Prev / Next Navigation */}
        {(previousArticle || nextArticle) && (
          <nav
            aria-label="More domain articles"
            className="grid grid-cols-1 gap-3 border-t border-neutral-200 pt-6 sm:grid-cols-2 dark:border-white/10"
          >
            {previousArticle ? (
              <a
                href={`/articles/${previousArticle.slug}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onSelectArticle(previousArticle.slug);
                }}
                className="flex flex-col items-start rounded-xl border border-neutral-200 bg-white p-4 text-left transition-colors hover:border-black dark:border-[#262626] dark:bg-[#0D0D0D] dark:hover:border-[#E3FF00]"
              >
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Previous article
                </span>
                <span className="mt-1 font-[family-name:var(--font-display)] text-sm font-semibold text-black dark:text-white">
                  {previousArticle.title}
                </span>
              </a>
            ) : (
              <div className="hidden sm:block" />
            )}

            {nextArticle && (
              <a
                href={`/articles/${nextArticle.slug}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onSelectArticle(nextArticle.slug);
                }}
                className="flex flex-col items-end rounded-xl border border-neutral-200 bg-white p-4 text-right transition-colors hover:border-black dark:border-[#262626] dark:bg-[#0D0D0D] dark:hover:border-[#E3FF00]"
              >
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  Next article
                </span>
                <span className="mt-1 font-[family-name:var(--font-display)] text-sm font-semibold text-black dark:text-white">
                  {nextArticle.title}
                </span>
              </a>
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
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/rss.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black dark:border-white/15 dark:bg-[#111111] dark:text-white dark:hover:border-[#E3FF00]"
            >
              <Rss className="h-3.5 w-3.5 text-neutral-600 dark:text-[#E3FF00]" />
              <span>RSS Feed</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('description')}
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black hover:bg-[#E3FF00] dark:border-white/15 dark:bg-[#111111] dark:text-white dark:hover:border-[#E3FF00] dark:hover:bg-[#E3FF00] dark:hover:text-black"
            >
              <span>Open Generator</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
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
          {filteredArticles.map((article) => {
            const isSpotlightCard = Boolean(
              article.featuredImage || (article.marketMetrics && article.marketMetrics.length > 0),
            );
            return (
              <article
                key={article.slug}
                className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-colors hover:border-black dark:border-[#262626] dark:bg-[#0D0D0D] dark:hover:border-[#E3FF00]/70 ${
                  isSpotlightCard ? 'md:col-span-2' : ''
                }`}
              >
                {article.featuredImage && (
                  <a
                    href={`/articles/${article.slug}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                      e.preventDefault();
                      onSelectArticle(article.slug);
                    }}
                    className="block w-full overflow-hidden border-b border-neutral-200 text-left dark:border-[#1F1F1F]"
                    aria-label={`Read ${article.title}`}
                  >
                    <img
                      src={article.featuredImage}
                      alt={article.featuredImageAlt ?? article.title}
                      referrerPolicy="no-referrer"
                      className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                      loading="lazy"
                      decoding="async"
                    />
                  </a>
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
                      <a
                        href={`/articles/${article.slug}`}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                            return;
                          }
                          e.preventDefault();
                          onSelectArticle(article.slug);
                        }}
                        className="text-left hover:underline hover:decoration-[#E3FF00] hover:decoration-2 hover:underline-offset-4 dark:hover:text-[#E3FF00] dark:hover:no-underline"
                      >
                        {article.title}
                      </a>
                    </h2>

                    <p className="mt-2 text-xs leading-relaxed text-neutral-600 sm:text-sm dark:text-neutral-400">
                      {article.excerpt}
                    </p>

                    {article.marketMetrics && article.marketMetrics.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 gap-y-2.5 border-t border-neutral-200 pt-3.5 sm:grid-cols-4 sm:gap-x-4 sm:gap-y-0 dark:border-[#1F1F1F]">
                        {article.marketMetrics.map((metric) => (
                          <div key={metric.label} className="min-w-0">
                            <p className="truncate text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                              {metric.label}
                            </p>
                            <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-black dark:text-[#E3FF00]">
                              {metric.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-3.5 dark:border-[#1F1F1F]">
                    <a
                      href={`/articles/${article.slug}`}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                          return;
                        }
                        e.preventDefault();
                        onSelectArticle(article.slug);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 hover:bg-[#E3FF00] sm:min-h-0 dark:text-[#E3FF00] dark:no-underline dark:hover:bg-transparent dark:hover:underline"
                    >
                      <span>Read article</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Live Google News Feed */}
      <section
        aria-label="Live Google News domain headlines"
        className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
      >
        <div className="flex flex-col gap-3 border-b border-neutral-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#1F1F1F]">
          <div>
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-black dark:text-[#E3FF00]" />
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                Latest Domain News from Google News
              </h2>
            </div>
            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
              Live headlines covering domain sales, ICANN updates, .ai startups, and branding stories.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadGoogleNews(newsTopic, true)}
            disabled={newsLoading}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black hover:bg-[#E3FF00] disabled:opacity-60 sm:self-auto dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00] dark:hover:text-[#E3FF00]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${newsLoading ? 'animate-spin' : ''}`} />
            <span>{newsLoading ? 'Refreshing...' : 'Refresh Feed'}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {NEWS_TOPICS.map((topic) => {
            const active = newsTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setNewsTopic(topic.id)}
                className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-black text-[#E3FF00] dark:bg-[#E3FF00] dark:text-black'
                    : 'border border-neutral-200 bg-white text-neutral-600 hover:border-black hover:text-black dark:border-[#2A2A2A] dark:bg-[#141414] dark:text-neutral-300 dark:hover:border-[#E3FF00]/60'
                }`}
              >
                {topic.label}
              </button>
            );
          })}
        </div>

        {newsError ? (
          <p className="mt-4 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-xs text-neutral-600 dark:border-[#262626] dark:bg-[#141414] dark:text-neutral-400">
            {newsError}
          </p>
        ) : newsLoading && newsItems.length === 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#141414]"
              />
            ))}
          </div>
        ) : newsItems.length === 0 ? (
          <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
            No recent headlines returned for this topic. Try another filter or refresh.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {newsItems.slice(0, 8).map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-3.5 transition-colors hover:border-black dark:border-[#262626] dark:bg-[#141414] dark:hover:border-[#E3FF00]/70"
              >
                <p className="line-clamp-2 text-xs font-semibold leading-snug text-black group-hover:underline group-hover:decoration-[#E3FF00] group-hover:decoration-2 group-hover:underline-offset-2 sm:text-[13px] dark:text-white dark:group-hover:text-[#E3FF00] dark:group-hover:no-underline">
                  {item.title}
                </p>
                <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="truncate font-medium text-neutral-700 dark:text-neutral-300">
                    {item.source} · {item.publishedAt}
                  </span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-70 transition-opacity group-hover:opacity-100" />
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
