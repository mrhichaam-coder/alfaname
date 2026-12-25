import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  BRANDABLE_GUIDE_TIPS,
  NICHE_PRESETS,
  SEO_FAQ_ITEMS,
  type NicheSeoPreset,
} from '../data/seoPresets.ts';
import { SponsorsBar } from './SponsorsBar.tsx';
import type { WorkspaceTab } from './Header.tsx';

interface SeoContentSectionProps {
  activeSlug: string | null;
  activePage?: WorkspaceTab;
  onSelectPreset: (preset: NicheSeoPreset | null) => void;
  onSelectPage?: (tab: WorkspaceTab) => void;
}

const FOOTER_INFO_PAGES: Array<{
  id: Extract<WorkspaceTab, 'find-buyer' | 'articles' | 'privacy' | 'terms' | 'about' | 'contact'>;
  label: string;
  href: string;
}> = [
  { id: 'find-buyer', label: 'Find a Buyer', href: '/find-buyer' },
  { id: 'articles', label: 'Articles', href: '/articles' },
  { id: 'about', label: 'About Us', href: '/about' },
  { id: 'contact', label: 'Contact Us', href: '/contact' },
  { id: 'privacy', label: 'Privacy Policy', href: '/privacy' },
  { id: 'terms', label: 'Terms of Service', href: '/terms' },
];

export function SeoContentSection({
  activeSlug,
  activePage,
  onSelectPreset,
  onSelectPage,
}: SeoContentSectionProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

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

      {/* Frequently Asked Questions */}
      <section aria-labelledby="faq-heading" className="mx-auto mt-12 max-w-3xl">
        <h2
          id="faq-heading"
          className="text-center font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-black dark:text-white"
        >
          Frequently Asked Questions
        </h2>

        <div className="mt-5 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-[#262626] dark:border-[#262626] dark:bg-[#0D0D0D]">
          {SEO_FAQ_ITEMS.map((item, idx) => {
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
          © {new Date().getFullYear()} Alfa Name. Confirm final domain availability and pricing directly at registrars. Sales data powered by{' '}
          <a
            href="https://namebio.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-neutral-400/60 underline-offset-2 transition-colors hover:text-black hover:decoration-[#E3FF00] dark:hover:text-[#E3FF00]"
          >
            NameBio
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
