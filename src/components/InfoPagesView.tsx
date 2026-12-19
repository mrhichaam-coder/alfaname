import { useState } from 'react';
import {
  ArrowRight,
  BadgeDollarSign,
  CheckCircle2,
  Globe,
  Layers,
  Mail,
  MapPin,
  Send,
  Sparkles,
} from 'lucide-react';
import type { WorkspaceTab } from './Header.tsx';

export type InfoPageTab = 'privacy' | 'terms' | 'about' | 'contact';

interface InfoPagesViewProps {
  page: InfoPageTab;
  onNavigate: (tab: WorkspaceTab) => void;
}

const INFO_TABS: Array<{ id: InfoPageTab; label: string }> = [
  { id: 'about', label: 'About Us' },
  { id: 'contact', label: 'Contact Us' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Service' },
];

const PAGE_HEADERS: Record<
  InfoPageTab,
  { eyebrow: string; title: string; subtitle: string; meta: string }
> = {
  about: {
    eyebrow: 'Company & Platform',
    title: 'About Alfa Name',
    subtitle:
      'A focused naming, availability, and domain valuation workspace built for founders, operators, and domain investors.',
    meta: 'Alfa Name · Domain Naming & Valuation Workspace',
  },
  contact: {
    eyebrow: 'Get in Touch',
    title: 'Contact Us',
    subtitle:
      'Questions about domain appraisals, availability checks, partnerships, or domains listed on Alfa Name? Send us a message directly.',
    meta: 'support@alfaname.com · Typical response within 1–2 business days',
  },
  privacy: {
    eyebrow: 'Legal & Data Practices',
    title: 'Privacy Policy',
    subtitle:
      'How Alfa Name handles search queries, browser storage preferences, analytics tags, and third-party registrar links.',
    meta: 'Effective December 19, 2026 · No account required',
  },
  terms: {
    eyebrow: 'Legal & Usage Guidelines',
    title: 'Terms of Service',
    subtitle:
      'Clear terms covering domain ideation, best-effort RDAP/DNS lookups, algorithmic appraisals, and acceptable use.',
    meta: 'Effective December 19, 2026 · Alfa Name',
  },
};

export function InfoPagesView({ page, onNavigate }: InfoPagesViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<{
    name: string;
    email: string;
    topic: string;
  } | null>(null);

  const header = PAGE_HEADERS[page];

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < 10) {
      setFormError('Please include a brief message (at least 10 characters).');
      return;
    }

    setFormError(null);
    setSubmittedSummary({
      name: cleanName,
      email: cleanEmail,
      topic,
    });
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Page Header */}
      <div className="border-b border-neutral-200 pb-6 dark:border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
            {header.eyebrow}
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
          {header.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {header.subtitle}
        </p>
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          {header.meta}
        </p>

        {/* Sub-page Switcher */}
        <nav
          aria-label="Company and legal pages"
          className="mt-5 flex flex-wrap gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100/90 p-1.5 dark:border-white/12 dark:bg-[#0D0D0D]"
        >
          {INFO_TABS.map((tab) => {
            const active = page === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors sm:h-8 ${
                  active
                    ? 'bg-[#E3FF00] text-black shadow-xs'
                    : 'text-neutral-600 hover:bg-white hover:text-black dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ABOUT US */}
      {page === 'about' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-black dark:text-white">
              Built to take you from naming brief to verified domain
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Finding a crisp, memorable domain name usually means bouncing between brainstorm pads, manual WHOIS forms, and guesswork pricing spreadsheets. Alfa Name brings ideation, live RDAP and DNS availability filtering, bulk extension checking, and consistent algorithmic valuation into one fast workspace—without requiring an account or paywall.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Whether you are launching a software product, naming a neighborhood service business, or evaluating aftermarket assets, every candidate is scored for radio-test clarity, length, and commercial fit.
            </p>
          </section>

          <section aria-label="Core workspace tools" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              {
                number: '01',
                title: 'AI Description Generator',
                description:
                  'Describe your product or audience in plain language to generate brandable, invented, and compound names screened against live DNS and RDAP.',
                actionLabel: 'Launch Description Mode',
                target: 'description' as WorkspaceTab,
                icon: Sparkles,
              },
              {
                number: '02',
                title: 'Two-Word Blender',
                description:
                  'Pair niche vocabularies side-by-side, control word order, and discover punchy brandable combinations across your preferred extensions.',
                actionLabel: 'Launch Two-Word Mode',
                target: 'two-words' as WorkspaceTab,
                icon: Layers,
              },
              {
                number: '03',
                title: 'Geo & Local Domains',
                description:
                  'Combine target cities with trades, services, and commercial niches to uncover exact-match local lead-generation assets.',
                actionLabel: 'Launch Geo Generator',
                target: 'geo' as WorkspaceTab,
                icon: MapPin,
              },
              {
                number: '04',
                title: 'Bulk Check & Domain Appraisal',
                description:
                  'Screen custom lists across popular TLDs in one pass or run a deterministic valuation breakdown for Brandability, Commercial SEO, and Liquidity.',
                actionLabel: 'Open Domain Appraisal',
                target: 'appraisal' as WorkspaceTab,
                icon: BadgeDollarSign,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.number}
                  className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#0D0D0D]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold tabular-nums text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                        {item.number}
                      </span>
                      <Icon className="h-4 w-4 text-neutral-400 dark:text-neutral-500" />
                    </div>
                    <h3 className="mt-3 font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-600 sm:text-sm dark:text-neutral-400">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(item.target)}
                    className="mt-4 inline-flex items-center gap-1.5 self-start text-xs font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 hover:bg-[#E3FF00] dark:text-[#E3FF00] dark:no-underline dark:hover:bg-transparent dark:hover:underline"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </article>
              );
            })}
          </section>

          <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:flex-row sm:items-center sm:p-6 dark:border-[#262626] dark:bg-[#111111]">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
                Check multiple extensions in seconds
              </h2>
              <p className="mt-1 text-xs text-neutral-600 sm:text-sm dark:text-neutral-400">
                Already have a list of domain names? Verify availability across .com, .ai, .io, .co, and more in Bulk Check.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('checker')}
              className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#E3FF00] px-4 text-xs font-bold text-black transition-colors hover:bg-[#d2ec00]"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Open Bulk Check</span>
            </button>
          </section>
        </div>
      )}

      {/* CONTACT US */}
      {page === 'contact' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#0D0D0D]">
              <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
                Direct Contact
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-neutral-600 sm:text-sm dark:text-neutral-400">
                Reach out for product feedback, bug reports, domain portfolio inquiries, or partnership requests.
              </p>

              <div className="mt-5 space-y-3 border-t border-neutral-200 pt-4 dark:border-white/10">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Email
                  </p>
                  <a
                    href="mailto:support@alfaname.com"
                    className="mt-1 inline-flex items-center gap-2 font-mono text-xs font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 hover:bg-[#E3FF00] sm:text-sm dark:text-[#E3FF00] dark:no-underline dark:hover:bg-transparent dark:hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span>support@alfaname.com</span>
                  </a>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Common Topics
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-neutral-600 dark:text-neutral-400">
                    <li>· Domain acquisition & brokerage inquiries</li>
                    <li>· RDAP/DNS lookup or appraisal questions</li>
                    <li>· Press, affiliate & registrar partnerships</li>
                  </ul>
                </div>
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 lg:col-span-3 dark:border-[#262626] dark:bg-[#0D0D0D]">
            {submittedSummary ? (
              <div className="py-6 text-center sm:text-left">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3FF00] text-black">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-[family-name:var(--font-display)] text-lg font-bold text-black dark:text-white">
                  Message prepared
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  Thank you, <span className="font-semibold text-black dark:text-white">{submittedSummary.name}</span>. Your{' '}
                  <span className="font-medium text-black dark:text-white">{submittedSummary.topic}</span> message from{' '}
                  <span className="font-mono text-xs">{submittedSummary.email}</span> is ready.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:support@alfaname.com?subject=${encodeURIComponent(`[Alfa Name] ${submittedSummary.topic}`)}`}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E3FF00] px-4 text-xs font-bold text-black transition-colors hover:bg-[#d2ec00]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Open Email Client</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedSummary(null)}
                    className="inline-flex h-10 items-center rounded-lg border border-neutral-300 bg-white px-4 text-xs font-semibold text-black hover:border-black dark:border-white/15 dark:bg-[#141414] dark:text-white dark:hover:border-[#E3FF00]/60"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
                <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
                  Send a Message
                </h2>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300"
                  >
                    {formError}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      required
                      maxLength={80}
                      className="mt-1.5 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:text-sm dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      required
                      maxLength={120}
                      className="mt-1.5 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:text-sm dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-base text-black focus:border-black focus:outline-none sm:text-sm dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:focus:border-[#E3FF00]"
                  >
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="Domain Purchase Inquiry">Domain Purchase Inquiry</option>
                    <option value="Appraisal & Availability Feedback">
                      Appraisal & Availability Feedback
                    </option>
                    <option value="Partnership">Partnership</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your domain question, feedback, or inquiry details..."
                    required
                    maxLength={2000}
                    className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white p-3.5 text-base text-black placeholder:text-neutral-400 focus:border-black focus:outline-none sm:text-sm dark:border-[#2E2E2E] dark:bg-[#141414] dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-[#E3FF00]"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E3FF00] px-5 text-sm font-bold text-black transition-colors hover:bg-[#d2ec00] sm:w-auto sm:text-xs"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </section>
        </div>
      )}

      {/* PRIVACY POLICY */}
      {page === 'privacy' && (
        <div className="space-y-4">
          {[
            {
              num: '01',
              title: 'Information You Provide',
              body: 'Alfa Name does not require registration or user accounts. When you generate domain names, check availability in bulk, or appraise a domain, the keywords, industry settings, and domain strings you enter are transmitted to our server solely to return results for your active session. If you submit a contact inquiry, we use the name, email address, and message you provide solely to respond to your request.',
            },
            {
              num: '02',
              title: 'Browser Local Storage & Preferences',
              body: 'To keep your workspace convenient across visits without creating an account, Alfa Name stores your recent domain appraisal history, theme preference (light or dark mode), and sidebar width directly in your browser’s localStorage. This data stays on your device and can be cleared anytime through the UI or your browser settings.',
            },
            {
              num: '03',
              title: 'Analytics & Tag Management',
              body: 'Alfa Name uses Google Tag Manager (GTM-M9MWBW89) to measure aggregate page views, tool performance, and visitor trends. Analytics tags may set standard cookies or collect anonymized technical signals such as device type, browser language, and referrer URL.',
            },
            {
              num: '04',
              title: 'Live RDAP/DNS Lookups & External Links',
              body: 'Availability checks query public RDAP endpoints and DNS resolvers for the domain names you submit. Alfa Name also provides direct outbound links to third-party registrars and domain resources including Namecheap, GoDaddy, Whois.com, NameBio, and DropCatch. Clicking any external link takes you to a third-party website governed by its own privacy policy.',
            },
            {
              num: '05',
              title: 'Data Security & Retention',
              body: 'We minimize server-side retention of naming prompts and domain queries and do not sell personal information to third parties. Standard web server logs may temporarily retain IP addresses and request metadata for rate limiting, abuse prevention, and operational stability.',
            },
          ].map((section) => (
            <section
              key={section.num}
              className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold tabular-nums text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                  {section.num}
                </span>
                <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
                  {section.title}
                </h2>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                {section.body}
              </p>
            </section>
          ))}

          <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:p-6 dark:border-[#262626] dark:bg-[#111111]">
            <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
              06. Privacy Questions
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              If you have questions about this Privacy Policy or want to request deletion of a support inquiry, please reach out via our{' '}
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 hover:bg-[#E3FF00] dark:text-[#E3FF00] dark:no-underline dark:hover:bg-transparent dark:hover:underline"
              >
                Contact Us
              </button>{' '}
              page.
            </p>
          </section>
        </div>
      )}

      {/* TERMS OF SERVICE */}
      {page === 'terms' && (
        <div className="space-y-4">
          {[
            {
              num: '01',
              title: 'Acceptance & Service Scope',
              body: 'By accessing or using Alfa Name, you agree to these Terms of Service. Alfa Name provides domain name generation, bulk TLD screening, brandability scoring, and algorithmic domain appraisal tools on an “as-is” and “as-available” basis for informational and research use.',
            },
            {
              num: '02',
              title: 'Domain Availability & Registrar Pricing',
              body: 'Live RDAP and DNS checks performed by Alfa Name act as a best-effort filter and do not guarantee that a domain is free to register or available at standard registration rates. Registry reserves, premium aftermarket listings, and propagation delays can affect status. Always confirm final availability and pricing directly at an accredited registrar before making purchasing decisions.',
            },
            {
              num: '03',
              title: 'Domain Appraisal Estimates',
              body: 'Valuations shown in the Domain Name Appraisal tool are deterministic algorithmic estimates derived from length, extension, lexical quality, and commercial patterns. They are provided strictly as informational benchmarks and do not constitute an offer to buy, a guaranteed resale price, or financial or investment advice.',
            },
            {
              num: '04',
              title: 'Trademarks & Intellectual Property',
              body: 'Generated domain suggestions are created automatically from prompts, dictionaries, and geographic combinations. Alfa Name makes no representation that any suggested name is free of existing trademark, trade name, or copyright claims. You are solely responsible for performing independent trademark and legal clearance before registering or building a brand on any domain.',
            },
            {
              num: '05',
              title: 'Acceptable Use & Limitation of Liability',
              body: 'You agree not to misuse the platform through automated scraping, excessive bulk requests designed to disrupt lookups, or unlawful activity. To the maximum extent permitted by law, Alfa Name and its operators shall not be liable for any indirect, incidental, or consequential damages resulting from missed registrations, valuation differences, or reliance on third-party links.',
            },
          ].map((section) => (
            <section
              key={section.num}
              className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-[#262626] dark:bg-[#0D0D0D]"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs font-semibold tabular-nums text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 dark:text-[#E3FF00] dark:no-underline">
                  {section.num}
                </span>
                <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
                  {section.title}
                </h2>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                {section.body}
              </p>
            </section>
          ))}

          <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:p-6 dark:border-[#262626] dark:bg-[#111111]">
            <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-black dark:text-white">
              06. Updates & Contact
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              We may revise these Terms of Service from time to time as tools evolve. Questions regarding these terms can be sent through our{' '}
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="font-semibold text-black underline decoration-[#E3FF00] decoration-2 underline-offset-4 hover:bg-[#E3FF00] dark:text-[#E3FF00] dark:no-underline dark:hover:bg-transparent dark:hover:underline"
              >
                Contact Us
              </button>{' '}
              page.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
