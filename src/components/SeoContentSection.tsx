import { useState } from 'react';
import { Check, ChevronDown, Code2, ExternalLink, Link2, Rss, Tag } from 'lucide-react';
import { resolveRouteSeo, SITE_ORIGIN } from '../../shared/seoMetadata.ts';
import {
  BRANDABLE_GUIDE_TIPS,
  NICHE_PRESETS,
  SEO_FAQ_ITEMS,
  type NicheSeoPreset,
} from '../data/seoPresets.ts';
import {
  SEO_IDEA_CATEGORIES,
  getSeoIdeasByCategory,
} from '../data/seoIdeas.ts';
import { SponsorsBar } from './SponsorsBar.tsx';
import type { WorkspaceTab } from './Header.tsx';

interface SeoContentSectionProps {
  activeSlug: string | null;
  activePage?: WorkspaceTab;
  articleSlug?: string | null;
  seoIdeaSlug?: string | null;
  onSelectPreset: (preset: NicheSeoPreset | null) => void;
  onSelectPage?: (tab: WorkspaceTab) => void;
  onSelectSeoIdea?: (slug: string | null) => void;
}

const FOOTER_INFO_PAGES: Array<{
  id: Extract<
    WorkspaceTab,
    'find-buyer' | 'ideas' | 'articles' | 'privacy' | 'terms' | 'about' | 'contact'
  >;
  label: string;
  href: string;
}> = [
  { id: 'find-buyer', label: 'Find a Buyer', href: '/find-buyer' },
  { id: 'ideas', label: 'Name Ideas', href: '/ideas' },
  { id: 'articles', label: 'Articles', href: '/articles' },
  { id: 'about', label: 'About Us', href: '/about' },
  { id: 'contact', label: 'Contact Us', href: '/contact' },
  { id: 'privacy', label: 'Privacy Policy', href: '/privacy' },
  { id: 'terms', label: 'Terms of Service', href: '/terms' },
];

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function getRoutePathFromProps(
  activeSlug: string | null,
  activePage?: WorkspaceTab,
  articleSlug?: string | null,
  seoIdeaSlug?: string | null,
): string {
  if (activePage === 'ideas' && seoIdeaSlug) return `/ideas/${seoIdeaSlug}`;
  if (activePage === 'ideas') return '/ideas';
  if (activePage === 'articles' && articleSlug) return `/articles/${articleSlug}`;
  if (
    activeSlug &&
    (!activePage || activePage === 'description' || activePage === 'two-words' || activePage === 'geo')
  ) {
    return `/niche/${activeSlug}`;
  }
  if (!activePage || activePage === 'home') return '/';
  return `/${activePage}`;
}

export function SeoContentSection({
  activeSlug,
  activePage,
  articleSlug,
  seoIdeaSlug,
  onSelectPreset,
  onSelectPage,
  onSelectSeoIdea,
}: SeoContentSectionProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isSingleArticleDetail = activePage === 'articles' && Boolean(articleSlug);
  const isSingleSeoIdeaDetail = activePage === 'ideas' && Boolean(seoIdeaSlug);
  const hideDuplicateFaq = isSingleArticleDetail || isSingleSeoIdeaDetail;
  const currentPathname = getRoutePathFromProps(activeSlug, activePage, articleSlug, seoIdeaSlug);
  const activeSeo = resolveRouteSeo(currentPathname, SITE_ORIGIN);
  const visibleFaqs = activeSeo.faq.length > 0 ? activeSeo.faq : SEO_FAQ_ITEMS;

  const pageUrl = activeSeo.canonicalUrl;
  const xShareUrl = `https://x.com/intent/tweet?${new URLSearchParams({
    text: activeSeo.socialShareText,
    url: pageUrl,
  }).toString()}`;
  const linkedInShareUrl = `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({
    url: pageUrl,
  }).toString()}`;
  const redditShareUrl = `https://www.reddit.com/submit?${new URLSearchParams({
    url: pageUrl,
    title: activeSeo.title,
  }).toString()}`;

  const htmlCitation = `<a href="${pageUrl}" title="${activeSeo.title}">${activeSeo.primaryKeyword}</a>`;
  const markdownCitation = `[${activeSeo.primaryKeyword}](${pageUrl})`;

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

  const handlePresetClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    preset: NicheSeoPreset | null
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onSelectPreset(preset);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto mt-10 max-w-6xl border-t border-neutral-200 pt-10 dark:border-[#262626]">
      {/* Guide: How to Choose a Brandable Domain Name */}
      {!isSingleSeoIdeaDetail && (
        <section aria-labelledby="guide-heading" className="mx-auto max-w-5xl">
          <div className="text-center">
            <h2
              id="guide-heading"
              className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-black dark:text-white"
            >
              How to Choose a Brandable Domain Name
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Strong domain names reduce friction across search, ads, and word-of-mouth referrals. Focus on these three fundamentals before registering your next name.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {BRANDABLE_GUIDE_TIPS.map((tip) => (
              <article
                key={tip.number}
                className="rounded-xl border border-neutral-200 bg-white p-5 text-center dark:border-[#262626] dark:bg-[#0D0D0D]"
              >
                <p className="font-mono text-xs font-semibold tabular-nums text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                  {tip.number}
                </p>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
                  {tip.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {tip.description}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Route-Matched Frequently Asked Questions (aligned with FAQPage JSON-LD) */}
      {!hideDuplicateFaq && (
        <section aria-labelledby="faq-heading" className="mx-auto mt-12 max-w-3xl">
          <h2
            id="faq-heading"
            className="text-center font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-black dark:text-white"
          >
            Frequently Asked Questions
          </h2>

          <div className="mt-5 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-[#262626] dark:border-[#262626] dark:bg-[#0D0D0D]">
            {visibleFaqs.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              const panelId = `nf-faq-panel-${idx}`;
              const buttonId = `nf-faq-button-${idx}`;
              return (
                <div key={item.question}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-black transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-black dark:text-white dark:hover:bg-[#141414] dark:focus-visible:outline-[#E3FF00]"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                          isOpen
                            ? 'rotate-180 text-black dark:text-[#E3FF00]'
                            : 'text-neutral-400'
                        }`}
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="px-5 pb-4 text-xs leading-relaxed text-neutral-600 sm:text-sm dark:text-neutral-400"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Off-Page SEO: Share, Cite & Topic Discovery across All Core & Niche Pages */}
      {!isSingleArticleDetail && (
        <section
          aria-label="Share and cite this page"
          className="mx-auto mt-10 max-w-4xl space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
        >
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-base font-bold text-black dark:text-white">
                Share &amp; Reference This Tool
              </h2>
              <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                Share with founders or copy a keyword-anchored backlink snippet for blogs and newsletters.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={xShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg bg-black px-3 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
              >
                <XIcon className="h-3.5 w-3.5" />
                <span>Share on X</span>
              </a>
              <a
                href={linkedInShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                <ExternalLink className="h-3 w-3" />
                <span>LinkedIn</span>
              </a>
              <a
                href={redditShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Reddit</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyValue(`link:${currentPathname}`, pageUrl)}
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                {copiedKey === `link:${currentPathname}` ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600 dark:text-[#E3FF00]" />
                    <span>Link copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3 w-3" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyValue(`html:${currentPathname}`, htmlCitation)}
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                {copiedKey === `html:${currentPathname}` ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600 dark:text-[#E3FF00]" />
                    <span>HTML copied</span>
                  </>
                ) : (
                  <>
                    <Code2 className="h-3 w-3" />
                    <span>Copy HTML link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyValue(`md:${currentPathname}`, markdownCitation)}
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                {copiedKey === `md:${currentPathname}` ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600 dark:text-[#E3FF00]" />
                    <span>Markdown copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3 w-3" />
                    <span>Copy Markdown</span>
                  </>
                )}
              </button>
              <a
                href="/rss.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-xs font-semibold text-black transition-colors hover:border-black dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]"
              >
                <Rss className="h-3 w-3 text-neutral-600 dark:text-[#E3FF00]" />
                <span>RSS Feed</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-neutral-200 pt-3.5 dark:border-[#262626]">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
              <Tag className="h-3 w-3" />
              <span>Topics:</span>
            </span>
            {[activeSeo.primaryKeyword, ...activeSeo.longTailKeywords].map((kw) => (
              <span
                key={kw}
                className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:border-[#262626] dark:bg-[#141414] dark:text-neutral-300"
              >
                {kw}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Footer with Programmatic SEO Cross-Links */}
      <footer className="mt-12 border-t border-neutral-200 pt-8 pb-4 text-center dark:border-[#262626]">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 sm:gap-6">
          <div className="flex flex-col items-center">
            <a
              href="/"
              onClick={(e) => handlePresetClick(e, null)}
              aria-label="AlfaName home"
              className="inline-flex items-center justify-center transition-transform hover:scale-[1.03]"
            >
              <img
                src="/assets/alfaname-logo-black.png"
                alt="AlfaName"
                className="block h-20 w-auto select-none object-contain sm:h-[104px] dark:hidden"
              />
              <img
                src="/assets/alfaname-logo-white.png"
                alt="AlfaName"
                className="hidden h-20 w-auto select-none object-contain sm:h-[104px] dark:block"
              />
            </a>
            <p className="mx-auto mt-3 max-w-md px-2 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
              Free AI domain name generator and brandability analyzer with live RDAP/DNS filtering and direct registrar links.
            </p>
          </div>

          <nav aria-label="Popular domain generators">
            <h2 className="text-xs font-semibold text-black dark:text-white">
              Popular Generators
            </h2>
            <ul className="mt-2.5 flex flex-wrap justify-center gap-x-4 gap-y-2.5 px-2 text-xs sm:gap-x-5">
              <li>
                <a
                  href="/"
                  onClick={(e) => handlePresetClick(e, null)}
                  className={`inline-flex min-h-[32px] items-center transition-colors hover:text-black hover:underline sm:min-h-0 dark:hover:text-[#E3FF00] ${
                    activeSlug === null && (!activePage || activePage === 'home')
                      ? 'font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00]'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  All-Purpose Generator
                </a>
              </li>
              {NICHE_PRESETS.map((preset) => (
                <li key={preset.slug}>
                  <a
                    href={preset.path}
                    onClick={(e) => handlePresetClick(e, preset)}
                    className={`inline-flex min-h-[32px] items-center transition-colors hover:text-black hover:underline sm:min-h-0 dark:hover:text-[#E3FF00] ${
                      activeSlug === preset.slug
                        ? 'font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00]'
                        : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {preset.navLabel}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Browse name ideas by category" className="w-full max-w-5xl border-t border-neutral-200 pt-6 dark:border-[#262626]">
            <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
              <h2 className="text-xs font-semibold text-black dark:text-white">
                Browse Name Ideas
              </h2>
              <a
                href="/ideas"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  if (onSelectSeoIdea) {
                    onSelectSeoIdea(null);
                  } else {
                    onSelectPage?.('ideas');
                  }
                }}
                className="text-xs font-medium text-neutral-600 underline decoration-[#E3FF00] decoration-2 underline-offset-4 transition-colors hover:text-black dark:text-[#E3FF00] dark:no-underline dark:hover:underline"
              >
                All Categories
              </a>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 text-left sm:grid-cols-4">
              {SEO_IDEA_CATEGORIES.map((category) => {
                const pages = getSeoIdeasByCategory(category);
                if (pages.length === 0) return null;
                return (
                  <div key={category} className="space-y-1.5">
                    <h3 className="text-[11px] font-semibold text-black dark:text-white">
                      {category}
                    </h3>
                    <ul className="space-y-1 text-xs">
                      {pages.map((page) => {
                        const isActiveIdea = activePage === 'ideas' && seoIdeaSlug === page.slug;
                        return (
                          <li key={page.slug}>
                            <a
                              href={`/ideas/${page.slug}`}
                              onClick={(e) => {
                                if (
                                  e.metaKey ||
                                  e.ctrlKey ||
                                  e.shiftKey ||
                                  e.altKey ||
                                  e.button !== 0
                                ) {
                                  return;
                                }
                                e.preventDefault();
                                onSelectSeoIdea?.(page.slug);
                              }}
                              aria-current={isActiveIdea ? 'page' : undefined}
                              className={`transition-colors hover:text-black hover:underline dark:hover:text-[#E3FF00] ${
                                isActiveIdea
                                  ? 'font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00]'
                                  : 'text-neutral-600 dark:text-neutral-400'
                              }`}
                            >
                              {page.title}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </nav>

          <nav aria-label="Resources and legal">
            <h2 className="text-xs font-semibold text-black dark:text-white">
              Resources & Legal
            </h2>
            <ul className="mt-2.5 flex flex-wrap justify-center gap-x-5 gap-y-2 px-2 text-xs sm:gap-x-6">
              {FOOTER_INFO_PAGES.map((item) => {
                const isActive = activePage === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                          return;
                        }
                        e.preventDefault();
                        onSelectPage?.(item.id);
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`inline-flex min-h-[36px] items-center whitespace-nowrap transition-colors hover:text-black hover:underline sm:min-h-0 dark:hover:text-[#E3FF00] ${
                        isActive
                          ? 'font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00]'
                          : 'text-neutral-600 dark:text-neutral-400'
                      }`}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <SponsorsBar />

        <p className="mt-6 px-2 text-xs text-neutral-400 dark:text-neutral-500">
          © {new Date().getFullYear()} Alfa Name. Confirm final domain availability and pricing directly at registrars.
        </p>
      </footer>
    </div>
  );
}
