import { DOMAIN_ARTICLES, type DomainArticle } from '../src/data/domainArticles.ts';
import {
  DEFAULT_SEO,
  NICHE_PRESETS,
  SEO_FAQ_ITEMS,
  type FaqItem,
  type NicheSeoPreset,
} from '../src/data/seoPresets.ts';
import {
  IDEA_STYLE_GROUPS,
  SEO_IDEAS_HUB_META,
  SEO_IDEA_CATEGORIES,
  SEO_IDEA_PAGES,
  getDeduplicatedIdeas,
  getSeoIdeaBySlug,
  getSeoIdeasByCategory,
  type SeoIdeaPage,
} from '../src/data/seoIdeas.ts';

export const SITE_ORIGIN = 'https://alfaname.com';
export const DEFAULT_OG_IMAGE_PATH = '/assets/alfaname-share-banner.jpg';
export const DEFAULT_OG_IMAGE_ALT = 'Alfa Name — AI Domain Name Generator & Appraisal Tool';
export const DEFAULT_OG_IMAGE_WIDTH = 1376;
export const DEFAULT_OG_IMAGE_HEIGHT = 768;
export const DEFAULT_KEYWORDS =
  'AI domain name generator, domain name appraisal, domain availability checker, bulk domain checker, brandable domain names, geo domain generator, two-word domain generator, Alfa Name';

export interface CorePageSeo {
  path: string;
  title: string;
  description: string;
  keywords: string;
  primaryKeyword: string;
  longTailKeywords: string[];
  socialShareText: string;
  faq: FaqItem[];
  h1: string;
  lead: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  lastmod: string;
}

export const CORE_PAGE_SEO: CorePageSeo[] = [
  {
    path: '/',
    title: DEFAULT_SEO.title,
    description: DEFAULT_SEO.description,
    primaryKeyword: 'AI domain name generator',
    longTailKeywords: [
      'free AI domain name generator with live RDAP availability check',
      'brandable domain name ideas with radio test and SEO score',
      'find available .com .ai and .io startup domains instantly',
      'domain name generator appraisal and bulk TLD checker workspace',
      'business domain name finder with outbound buyer research',
    ],
    socialShareText:
      'Brainstorming a startup or domain portfolio? Alfa Name combines free AI domain generation, live RDAP/DNS checks, bulk TLD scans, and buyer research in one workspace:',
    keywords: `${DEFAULT_KEYWORDS}, free AI domain name generator with live RDAP availability check, business domain name finder`,
    faq: SEO_FAQ_ITEMS,
    h1: DEFAULT_SEO.h1,
    lead: DEFAULT_SEO.lead,
    changefreq: 'weekly',
    priority: '1.0',
    lastmod: '2026-12-25',
  },
  {
    path: '/description',
    title: 'AI Domain Name Generator by Description | Alfa Name',
    description:
      'Describe your business or startup idea to generate available, brandable domain names screened live via RDAP and DNS with brandability scoring.',
    primaryKeyword: 'AI business domain generator',
    longTailKeywords: [
      'generate available .com domains from business description free',
      'AI startup domain name ideas filtered by live DNS status',
      'short pronounceable brandable domain generator without hyphens',
      'coined CVCV and portmanteau domain name generator with scoring',
      'find trademark-friendly startup domains by industry and tone',
    ],
    socialShareText:
      'Describe your startup in one sentence and get short, available .com and .ai domain names screened live via RDAP & DNS on Alfa Name:',
    keywords:
      'AI business domain generator, AI domain generator by description, generate available .com domains from business description free, startup domain name ideas, coined CVCV domain generator, Alfa Name',
    faq: [
      {
        question: 'How does the AI Description Domain Generator work?',
        answer:
          'Enter a plain-language summary of your business, pick preferred styles and extensions, and Alfa Name generates brandable candidates while screening live RDAP and DNS availability.',
      },
      {
        question: 'Are taken domains filtered out automatically?',
        answer:
          'Yes. Candidates are checked against authoritative RDAP and DNS records so you focus immediately on unregistered, available domain options.',
      },
    ],
    h1: 'AI Domain Name Generator by Description',
    lead: 'Describe your product or audience and receive short, brandable domains verified live via RDAP and DNS.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-25',
  },
  {
    path: '/two-words',
    title: 'Two-Word Domain Name Generator & Blender | Alfa Name',
    description:
      'Combine two niche words or custom keywords to generate short, brandable compound domains with instant RDAP and DNS availability verification.',
    primaryKeyword: 'two-word domain name generator',
    longTailKeywords: [
      'combine two words into an available .com domain name',
      'prefix and suffix compound domain blender with live DNS check',
      'noun plus noun and verb plus noun domain generator for SaaS',
      'custom wordlist domain mixer for brandable business names',
      'find open two-word .com domains under 14 characters free',
    ],
    socialShareText:
      'Combine prefixes, power words, niche roots, or custom wordlists side-by-side to uncover 100+ available two-word .com domains:',
    keywords:
      'two-word domain name generator, combine two words into an available .com domain name, compound word domain blender, prefix suffix domain generator, custom wordlist domain mixer, Alfa Name',
    faq: [
      {
        question: 'Why use a two-word domain blender instead of chasing one-word .coms?',
        answer:
          'Almost every single dictionary .com is taken, whereas pairing two short, evocative words (like Dropbox or PayPal) unlocks high availability and clean trademark distinctiveness.',
      },
      {
        question: 'Can I upload or paste my own custom wordlists?',
        answer:
          'Yes. You can select curated topics, prefixes, suffixes, or paste custom keywords into Part 1 and Part 2 to blend and scan hundreds of combinations cleanly.',
      },
    ],
    h1: 'Compound Two-Word Domain Generator',
    lead: 'Pair prefixes, suffixes, topics, keywords, and custom wordlists across Part 1 and Part 2 to discover 100+ compound domains.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-25',
  },
  {
    path: '/geo',
    title: 'Geo Domain Name Generator for Local SEO | Alfa Name',
    description:
      'Pair high-demand cities with local services and business niches to discover available geo domains built for local SEO and lead generation.',
    primaryKeyword: 'geo domain name generator',
    longTailKeywords: [
      'city plus service geo domain generator for local businesses',
      'find available local SEO exact match domains by city and niche',
      'geo domain builder for plumbers dentists roofers and clinics',
      'US UK Canada Australia UAE local service domain name finder',
      'high-intent local lead generation .com domain generator free',
    ],
    socialShareText:
      'Looking for local SEO or contractor domains? Pair high-demand cities with trades and niches to uncover available geo domains:',
    keywords:
      'geo domain name generator, city plus service geo domain generator, local SEO domain names, find available local SEO domains by city, geo domain ideas, Alfa Name',
    faq: [
      {
        question: 'How do City + Service geo domains help local businesses?',
        answer:
          'Geo domains match how homeowners search locally (like AustinPlumber.com), boosting click-through rates in search ads, yard signage recall, and regional trust.',
      },
      {
        question: 'Which order works best in the Geo Generator?',
        answer:
          'City + Service usually reads most naturally in English search results, though switching to Service + City helps uncover crisp open .com alternatives.',
      },
    ],
    h1: 'Geo Domain Name Generator',
    lead: 'Combine cities, regions, and neighborhoods with niche trades and local services to surface available geo domains.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-25',
  },
  {
    path: '/checker',
    title: 'Bulk Domain Availability Checker Tool | Alfa Name',
    description:
      'Check up to 50 domains or scan one root name across .com, .ai, .io, and .co extensions simultaneously using live RDAP and DNS lookups.',
    primaryKeyword: 'bulk domain availability checker',
    longTailKeywords: [
      'check up to 50 domain names availability at once via RDAP',
      'bulk TLD availability scanner across .com .ai .io and .co',
      'free multi-domain WHOIS RDAP and DNS lookup tool online',
      'check single brand root across top domain extensions instantly',
      'fast batch domain availability checker with CSV export',
    ],
    socialShareText:
      'Check up to 50 domains at once—or compare one brand root across .com, .ai, .io, and .co simultaneously—using live RDAP & DNS lookups:',
    keywords:
      'bulk domain availability checker, check up to 50 domain names availability at once, RDAP domain availability checker, bulk TLD availability scan, batch domain lookup tool, Alfa Name',
    faq: [
      {
        question: 'How many domains can I check at once in Bulk Check?',
        answer:
          'You can paste and scan up to 50 domains in one batch, or switch to Single Root Scan to compare one brand keyword across major TLDs simultaneously.',
      },
      {
        question: 'Why does Bulk Check combine RDAP and DNS lookups?',
        answer:
          'RDAP queries authoritative registry records directly while DNS NS/A/SOA resolution catches active configurations for extensions without public RDAP servers.',
      },
    ],
    h1: 'Bulk Domain Availability Checker',
    lead: 'Scan batches of domains or compare a single brand root across top commercial extensions using live RDAP and DNS checks.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-25',
  },
  {
    path: '/find-buyer',
    title: 'Find a Domain Buyer — Outbound Lead Research | Alfa Name',
    description:
      'Discover and rank real companies that would be better off owning your domain. Research who uses the name, who could afford it, and live websites via Google Search.',
    primaryKeyword: 'find a domain buyer',
    longTailKeywords: [
      'how to find end user buyers for my domain name free',
      'outbound domain sales prospect finder with Google Search',
      'discover companies using exact brand name on inferior domains',
      'verify buyer live websites and leadership contacts for domain outbound',
      'domain investor outbound lead research tool with CSV export',
    ],
    socialShareText:
      'Selling a domain outbound? Research real companies that already match your domain name—ranked by brand fit, affordability, and live website checks:',
    keywords:
      'find a domain buyer, how to find end user buyers for my domain name, outbound domain sales prospect finder, sell domain name leads, domain buyer research Google Search, Alfa Name',
    faq: [
      {
        question: 'How does Alfa Name’s Find a Buyer tool identify real prospects?',
        answer:
          'It runs live Google Search research to find established companies using matching or longer domain variations, verifies whether their website is live, and ranks upgrade fit.',
      },
      {
        question: 'What makes a high-probability outbound domain buyer?',
        answer:
          'Look for funded businesses operating on hyphenated, geo-locked, or multi-word .com variants (or alternative TLDs) that gain immediate authority by upgrading to the exact-match .com.',
      },
    ],
    h1: 'Find a Buyer — Outbound Domain Prospect Research',
    lead: 'Research real companies that would benefit from upgrading to your domain, ranked across name usage, affordability, and public leadership.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-25',
  },
  {
    path: '/appraisal',
    title: 'Free Domain Name Appraisal & Value Tool | Alfa Name',
    description:
      'Get an instant, consistent domain name appraisal with estimated market value, brandability, commercial SEO, and liquidity scores plus live DNS status.',
    primaryKeyword: 'free domain name appraisal',
    longTailKeywords: [
      'instant domain name value calculator and market appraisal free',
      'check domain brandability commercial SEO and liquidity score',
      'accurate domain appraisal tool for .com .ai and .io domains',
      'how much is my domain name worth aftermarket estimator',
      'domain valuation tool with comparable sales and DNS status',
    ],
    socialShareText:
      'Benchmark any domain across estimated market value, brandability, commercial SEO fit, and liquidity—plus live DNS checks and comparable sales:',
    keywords:
      'free domain name appraisal, domain value calculator, how much is my domain worth, brandability score, commercial SEO domain valuation, Alfa Name',
    faq: [
      {
        question: 'How is Alfa Name’s domain appraisal value calculated?',
        answer:
          'Our deterministic valuation model evaluates extension scarcity, character length, syllable rhythm, real commercial word pairs, SEO intent, and historical market liquidity.',
      },
      {
        question: 'Should automated domain appraisals be used with comparable sales?',
        answer:
          'Yes. Treat automated appraisal ranges as consistent benchmarks alongside comparable NameBio closings and end-user buyer depth.',
      },
    ],
    h1: 'Free Domain Name Appraisal Tool',
    lead: 'Evaluate any domain across length, extension scarcity, commercial SEO fit, brandability, and liquidity.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-25',
  },
  {
    path: '/articles',
    title: 'Domain Name Guides, SEO & Market Reports | Alfa Name',
    description:
      'Read practical articles on choosing brandable .com domains, startup naming strategies, daily domain sales reports, geo SEO, and RDAP checks.',
    primaryKeyword: 'domain name guides and strategy',
    longTailKeywords: [
      'domain naming strategy guides and daily sales recaps',
      'startup domain name SEO trademark and length best practices',
      'Google News domain industry and ICANN gTLD policy digests',
      'how to pick brandable two-word and local SEO domain names',
      'RSS feed of domain aftermarket reports and naming playbooks',
    ],
    socialShareText:
      'Explore 18 practical guides covering domain SEO length, free trademark checks, two-word formulas, ICANN 2026 news, and daily sales reports:',
    keywords:
      'domain name guides and strategy, domain naming articles, domain investing news, daily domain sales report, startup naming guides, Alfa Name',
    faq: [
      {
        question: 'What topics do Alfa Name articles cover?',
        answer:
          'Guides cover domain SEO length, free USPTO/EUIPO trademark screening, short brandable & two-word naming formulas, local geo SEO, .com vs .ai decisions, and daily market sales reports.',
      },
      {
        question: 'Can I subscribe to Alfa Name guides via RSS?',
        answer:
          'Yes. Use the official RSS 2.0 syndication feed at /rss.xml to follow all new articles, sales recaps, and policy digests in any feed reader.',
      },
    ],
    h1: 'Domain Name Guides & Strategy Articles',
    lead: 'In-depth guides, naming strategies, ICANN news digests, and daily aftermarket domain sales recaps from Alfa Name.',
    changefreq: 'daily',
    priority: '0.9',
    lastmod: '2026-12-25',
  },
  {
    path: '/ideas',
    title: SEO_IDEAS_HUB_META.title,
    description: SEO_IDEAS_HUB_META.description,
    primaryKeyword: SEO_IDEAS_HUB_META.primaryKeyword,
    longTailKeywords: SEO_IDEAS_HUB_META.longTailKeywords,
    socialShareText: SEO_IDEAS_HUB_META.socialShareText,
    keywords: `${SEO_IDEAS_HUB_META.primaryKeyword}, ${SEO_IDEAS_HUB_META.longTailKeywords.join(', ')}, Alfa Name`,
    faq: [
      {
        question: 'How are Alfa Name idea guides organized?',
        answer:
          'Every topic guide groups 24 deduplicated domain examples across Short & Brandable, Two-Word / Compound, and Keyword / Descriptive styles alongside tailored naming tips and FAQs.',
      },
      {
        question: 'Can I launch the generator directly from a category page?',
        answer:
          'Yes. Each /ideas guide includes a pre-filled generator button that seeds Alfa Name with matching industry, keyword, or geo settings in one click.',
      },
    ],
    h1: SEO_IDEAS_HUB_META.h1,
    lead: SEO_IDEAS_HUB_META.intro,
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: SEO_IDEAS_HUB_META.lastModified,
  },
  {
    path: '/about',
    title: 'About Alfa Name — Free AI Domain Tools | Alfa Name',
    description:
      "Learn about Alfa Name's free AI domain name generator, bulk TLD checker, geo domain builder, outbound buyer finder, and domain appraisal workspace.",
    primaryKeyword: 'Alfa Name domain research tools',
    longTailKeywords: [
      'free all-in-one domain naming and valuation suite no login',
      'how Alfa Name filters available domains with RDAP and DNS',
      'domain generator two-word blender and outbound buyer research',
      'about Alfa Name platform for founders and domain investors',
      'privacy-first browser localStorage domain research workspace',
    ],
    socialShareText:
      'From plain-English ideation to live RDAP filtering, appraisals, and Google-grounded buyer research—explore how Alfa Name works with zero account required:',
    keywords:
      'Alfa Name domain research tools, about Alfa Name, free domain naming suite, domain appraisal and bulk checker workspace',
    faq: [
      {
        question: 'Do I need an account or subscription to use Alfa Name?',
        answer:
          'No. Every core generator, bulk RDAP/DNS checker, domain appraisal benchmark, buyer research tool, and article guide is free to use without creating an account.',
      },
      {
        question: 'Who is Alfa Name built for?',
        answer:
          'Alfa Name is designed for startup founders, small business owners, marketing agencies, and domain investors who want verified available names fast.',
      },
    ],
    h1: 'About Alfa Name',
    lead: 'Free domain naming, compound blending, geo SEO discovery, RDAP availability checking, buyer research, and domain appraisal tools.',
    changefreq: 'monthly',
    priority: '0.6',
    lastmod: '2026-12-25',
  },
  {
    path: '/contact',
    title: 'Contact Alfa Name — Support & Domain Inquiries',
    description:
      'Contact Alfa Name for product feedback, domain purchase inquiries, RDAP availability questions, press requests, or registrar partnership opportunities.',
    primaryKeyword: 'contact Alfa Name domain support',
    longTailKeywords: [
      'Alfa Name support email and domain inquiry form',
      'contact Alfa Name about partnerships and registrar links',
      'report RDAP DNS check or domain appraisal feedback',
      'domain brokerage and acquisition question support',
      'press and media inquiries for Alfa Name domain workspace',
    ],
    socialShareText:
      'Questions on domain appraisals, RDAP checks, press, or partnerships? Reach the Alfa Name team directly:',
    keywords:
      'contact Alfa Name domain support, domain inquiry, RDAP lookup feedback, partnership inquiry, Alfa Name',
    faq: [
      {
        question: 'How fast does Alfa Name reply to support and partnership messages?',
        answer:
          'Support, feedback, and partnership inquiries sent via the contact form or support@alfaname.com typically receive a response within 1 to 2 business days.',
      },
    ],
    h1: 'Contact Alfa Name',
    lead: 'Reach out with product feedback, partnership questions, or domain inquiries.',
    changefreq: 'monthly',
    priority: '0.6',
    lastmod: '2026-12-25',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy — Data & Storage | Alfa Name',
    description:
      "Read Alfa Name's Privacy Policy covering search query handling, browser localStorage preferences, Google Tag Manager, and third-party registrar links.",
    primaryKeyword: 'Alfa Name privacy policy',
    longTailKeywords: [
      'how Alfa Name handles domain search prompts and DNS lookups',
      'browser localStorage history and theme settings privacy',
      'no account required domain generator data retention policy',
      'third party registrar outbound link privacy notice',
      'Google Tag Manager analytics disclosure Alfa Name',
    ],
    socialShareText:
      'Privacy-first by design: no user accounts, local browser history storage, and minimal search query retention at Alfa Name:',
    keywords:
      'Alfa Name privacy policy, domain search query handling, localStorage privacy, no signup domain tool',
    faq: [
      {
        question: 'Does Alfa Name store my personal search history on external servers?',
        answer:
          'No user account is required. Appraisal history, theme choices, and workspace preferences stay locally in your own browser storage and can be cleared anytime.',
      },
    ],
    h1: 'Privacy Policy',
    lead: 'How Alfa Name handles search queries, local browser preferences, analytics, and third-party registrar links.',
    changefreq: 'monthly',
    priority: '0.4',
    lastmod: '2026-12-25',
  },
  {
    path: '/terms',
    title: 'Terms of Service & Usage Rules | Alfa Name',
    description:
      "Review Alfa Name's Terms of Service covering domain availability checks, automated domain appraisals, trademark clearance, and acceptable use.",
    primaryKeyword: 'Alfa Name terms of service',
    longTailKeywords: [
      'RDAP DNS domain availability disclaimer Alfa Name terms',
      'algorithmic domain appraisal benchmark usage rules',
      'trademark clearance responsibility before domain registration',
      'acceptable API and bulk domain checker usage guidelines',
      'Alfa Name legal terms and limitation of liability',
    ],
    socialShareText:
      'Clear usage rules covering best-effort RDAP/DNS checks, benchmark domain appraisals, and independent trademark clearance on Alfa Name:',
    keywords:
      'Alfa Name terms of service, domain availability disclaimer, appraisal benchmark rules, acceptable use policy',
    faq: [
      {
        question: 'Do RDAP availability results guarantee registration pricing?',
        answer:
          'RDAP and DNS lookups serve as a best-effort screen for taken names. Registry reserves and aftermarket premium pricing can still apply at checkout.',
      },
    ],
    h1: 'Terms of Service',
    lead: 'Usage guidelines and disclaimers for Alfa Name domain generation, availability checking, and appraisal tools.',
    changefreq: 'monthly',
    priority: '0.4',
    lastmod: '2026-12-25',
  },
];

export interface ResolvedRouteSeo {
  statusCode: 200 | 404;
  path: string;
  canonicalUrl: string;
  title: string;
  description: string;
  keywords: string;
  primaryKeyword: string;
  longTailKeywords: string[];
  socialShareText: string;
  faq: FaqItem[];
  robots: string;
  ogType: 'website' | 'article';
  imageUrl: string;
  imageType: 'image/jpeg' | 'image/png' | 'image/webp';
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  article?: DomainArticle;
  preset?: NicheSeoPreset;
  seoIdeaPage?: SeoIdeaPage;
  jsonLd: Record<string, unknown>;
  noscriptHtml: string;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function escapeXml(value: string): string {
  return escapeHtml(value);
}

export function normalizePathname(rawPathname: string): string {
  const withoutQuery = rawPathname.split('?')[0].split('#')[0] || '/';
  const collapsed = withoutQuery.replace(/\/+/g, '/');
  if (collapsed === '/') return '/';
  return collapsed.replace(/\/+$/, '').toLowerCase();
}

export function getImageMimeType(urlOrPath: string): 'image/jpeg' | 'image/png' | 'image/webp' {
  const lower = urlOrPath.toLowerCase();
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.png')) return 'image/png';
  return 'image/jpeg';
}

function isHttpOrPathImageUrl(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed || /^data:/i.test(trimmed)) return false;
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/');
}

function toAbsoluteUrl(relativeOrAbs: string, origin: string): string {
  if (/^data:/i.test(relativeOrAbs.trim())) {
    return toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH, origin);
  }
  if (/^https?:\/\//i.test(relativeOrAbs)) return relativeOrAbs;
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanPath = relativeOrAbs.startsWith('/') ? relativeOrAbs : `/${relativeOrAbs}`;
  return `${cleanOrigin}${cleanPath}`;
}

function buildFooterLinksHtml(): string {
  const coreLinks = [
    { href: '/', label: 'Home' },
    { href: '/description', label: 'AI Domain Generator' },
    { href: '/two-words', label: 'Two-Word Generator' },
    { href: '/geo', label: 'Geo Domain Generator' },
    { href: '/checker', label: 'Bulk Availability Checker' },
    { href: '/find-buyer', label: 'Find a Buyer' },
    { href: '/appraisal', label: 'Domain Appraisal' },
    { href: '/ideas', label: 'Domain Name Ideas' },
    { href: '/articles', label: 'Articles' },
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
  ];
  return `<nav aria-label="Site navigation"><ul>${coreLinks
    .map((l) => `<li><a href="${l.href}">${escapeHtml(l.label)}</a></li>`)
    .join('')}</ul></nav>`;
}

export function resolveRouteSeo(rawPathname: string, origin = SITE_ORIGIN): ResolvedRouteSeo {
  const normalizedOrigin = origin.replace(/\/+$/, '');
  const pathname = normalizePathname(rawPathname);
  const robotsIndex =
    'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';
  const robotsNoIndex = 'noindex, nofollow';

  const makeImage = (
    pathOrUrl: string | undefined,
    alt: string | undefined,
    width?: number,
    height?: number,
  ) => {
    const usable = isHttpOrPathImageUrl(pathOrUrl) ? pathOrUrl : DEFAULT_OG_IMAGE_PATH;
    const isDefault = usable === DEFAULT_OG_IMAGE_PATH;
    const imageUrl = toAbsoluteUrl(usable, normalizedOrigin);
    return {
      imageUrl,
      imageType: getImageMimeType(imageUrl),
      imageWidth: isDefault ? DEFAULT_OG_IMAGE_WIDTH : width ?? DEFAULT_OG_IMAGE_WIDTH,
      imageHeight: isDefault ? DEFAULT_OG_IMAGE_HEIGHT : height ?? DEFAULT_OG_IMAGE_HEIGHT,
      imageAlt: alt || DEFAULT_OG_IMAGE_ALT,
    };
  };

  // 1. Article detail route: /articles/<slug>
  if (pathname.startsWith('/articles/')) {
    const slug = pathname.slice('/articles/'.length);
    const article = DOMAIN_ARTICLES.find((a) => a.slug.toLowerCase() === slug);
    if (article) {
      const canonicalUrl = `${normalizedOrigin}/articles/${article.slug}`;
      const title = article.metaTitle ?? `${article.title} | Alfa Name`;
      const description = article.metaDescription ?? article.excerpt;
      const keywords = article.metaKeywords ?? DEFAULT_KEYWORDS;
      const img = makeImage(
        article.featuredImage,
        article.featuredImageAlt ?? article.title,
        article.featuredImageWidth,
        article.featuredImageHeight,
      );
      const publishedDate = article.isoDate ?? '2026-12-20';
      const allArticleKeywords = Array.from(
        new Set(
          [
            article.primaryKeyword,
            ...article.longTailKeywords,
            ...(article.metaKeywords?.split(',').map((k) => k.trim()) ?? []),
          ].filter(Boolean),
        ),
      );
      const wordCount = [
        article.title,
        article.excerpt,
        ...article.keyTakeaways,
        ...article.sections.flatMap((sec) => [sec.heading, ...sec.paragraphs]),
        ...(article.faq?.flatMap((item) => [item.question, item.answer]) ?? []),
      ]
        .join(' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;

      const aboutEntities = Array.from(
        new Set([article.primaryKeyword, ...article.longTailKeywords.slice(0, 3)].filter(Boolean)),
      ).map((topic) => ({
        '@type': 'Thing',
        name: topic,
      }));

      const graph: Record<string, unknown>[] = [
        {
          '@type': 'Article',
          '@id': `${canonicalUrl}#article`,
          url: canonicalUrl,
          headline: article.title,
          description,
          keywords: allArticleKeywords.join(', '),
          articleSection: article.category,
          inLanguage: 'en-US',
          isAccessibleForFree: true,
          wordCount,
          about: aboutEntities,
          image: {
            '@type': 'ImageObject',
            url: img.imageUrl,
            width: img.imageWidth,
            height: img.imageHeight,
            caption: article.featuredImageCaption ?? img.imageAlt,
          },
          datePublished: publishedDate,
          dateModified: publishedDate,
          author: {
            '@type': 'Organization',
            name: 'Alfa Name',
            url: normalizedOrigin,
          },
          publisher: {
            '@type': 'Organization',
            '@id': `${normalizedOrigin}/#organization`,
            name: 'Alfa Name',
            url: normalizedOrigin,
            logo: {
              '@type': 'ImageObject',
              url: `${normalizedOrigin}/assets/alfaname-icon-black.png`,
            },
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${normalizedOrigin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Articles',
              item: `${normalizedOrigin}/articles`,
            },
            { '@type': 'ListItem', position: 3, name: article.title, item: canonicalUrl },
          ],
        },
      ];

      if (article.faq && article.faq.length > 0) {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${canonicalUrl}#faq`,
          mainEntity: article.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        });
      }

      const jsonLd: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@graph': graph,
      };

      const sectionsHtml = article.sections
        .map((sec) => {
          const introParas: string[] = [];
          const listItems: string[] = [];
          const trailingParas: string[] = [];
          for (const p of sec.paragraphs) {
            if (p.startsWith('• ')) {
              listItems.push(`<li>${escapeHtml(p.slice(2))}</li>`);
            } else if (listItems.length === 0) {
              introParas.push(`<p>${escapeHtml(p)}</p>`);
            } else {
              trailingParas.push(`<p>${escapeHtml(p)}</p>`);
            }
          }
          const listHtml = listItems.length > 0 ? `<ul>${listItems.join('')}</ul>` : '';
          return `<section><h2>${escapeHtml(sec.heading)}</h2>${introParas.join('')}${listHtml}${trailingParas.join('')}</section>`;
        })
        .join('');
      const takeawaysHtml =
        article.keyTakeaways.length > 0
          ? `<section><h2>Key Takeaways</h2><ul>${article.keyTakeaways
              .map((t) => `<li>${escapeHtml(t)}</li>`)
              .join('')}</ul></section>`
          : '';
      const faqHtml =
        article.faq && article.faq.length > 0
          ? `<section><h2>Frequently Asked Questions</h2>${article.faq
              .map(
                (item) =>
                  `<div><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p></div>`,
              )
              .join('')}</section>`
          : '';
      const imgTag = article.featuredImage
        ? `<img src="${escapeHtml(article.featuredImage)}" alt="${escapeHtml(img.imageAlt)}" width="${img.imageWidth}" height="${img.imageHeight}" />`
        : '';

      const tableHtml = article.comparisonTable
        ? `<section><h2>${escapeHtml(article.comparisonTable.title)}</h2><table><thead><tr>${article.comparisonTable.headers
            .map((h) => `<th>${escapeHtml(h)}</th>`)
            .join('')}</tr></thead><tbody>${article.comparisonTable.rows
            .map((row) => `<tr>${row.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
            .join('')}</tbody></table></section>`
        : '';

      const noscriptHtml = `<main><article><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/articles">Articles</a></nav><h1>${escapeHtml(article.title)}</h1><p>${escapeHtml(article.category)} · ${escapeHtml(article.readTime)} · ${escapeHtml(article.publishedAt)}</p><p>${escapeHtml(article.excerpt)}</p>${imgTag}${tableHtml}${takeawaysHtml}${sectionsHtml}${faqHtml}</article>${buildFooterLinksHtml()}</main>`;

      return {
        statusCode: 200,
        path: `/articles/${article.slug}`,
        canonicalUrl,
        title,
        description,
        keywords: allArticleKeywords.join(', '),
        primaryKeyword: article.primaryKeyword,
        longTailKeywords: article.longTailKeywords,
        socialShareText: article.xSharePost ?? article.title,
        faq: article.faq ?? [],
        robots: robotsIndex,
        ogType: 'article',
        ...img,
        article,
        jsonLd,
        noscriptHtml,
      };
    }

    return {
      statusCode: 404,
      path: pathname,
      canonicalUrl: `${normalizedOrigin}/articles`,
      title: 'Article Not Found | Alfa Name',
      description: 'The requested article could not be found. Browse all Alfa Name domain guides.',
      keywords: DEFAULT_KEYWORDS,
      primaryKeyword: 'domain name guides',
      longTailKeywords: [],
      socialShareText: 'Browse free domain name guides and market reports on Alfa Name:',
      faq: [],
      robots: robotsNoIndex,
      ogType: 'website',
      ...makeImage(undefined, undefined),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Article Not Found | Alfa Name',
      },
      noscriptHtml: `<main><h1>Article Not Found</h1><p><a href="/articles">Browse all Alfa Name articles</a>.</p></main>`,
    };
  }

  // 2. Articles index page
  if (pathname === '/articles') {
    const core = CORE_PAGE_SEO.find((p) => p.path === '/articles')!;
    const leadArticle = DOMAIN_ARTICLES[0];
    const canonicalUrl = `${normalizedOrigin}/articles`;
    const img = makeImage(
      leadArticle?.featuredImage,
      leadArticle?.featuredImageAlt,
      leadArticle?.featuredImageWidth,
      leadArticle?.featuredImageHeight,
    );
    const combinedKeywords = Array.from(
      new Set(
        [
          core.primaryKeyword,
          ...core.longTailKeywords,
          ...core.keywords.split(',').map((k) => k.trim()),
        ].filter(Boolean),
      ),
    ).join(', ');
    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: core.title,
          description: core.description,
          url: canonicalUrl,
          inLanguage: 'en-US',
          keywords: combinedKeywords,
          about: [core.primaryKeyword, ...core.longTailKeywords.slice(0, 3)].map((topic) => ({
            '@type': 'Thing',
            name: topic,
          })),
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: DOMAIN_ARTICLES.length,
            itemListElement: DOMAIN_ARTICLES.map((article, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: `${normalizedOrigin}/articles/${article.slug}`,
              name: article.title,
            })),
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${normalizedOrigin}/` },
            { '@type': 'ListItem', position: 2, name: 'Articles', item: canonicalUrl },
          ],
        },
        {
          '@type': 'FAQPage',
          '@id': `${canonicalUrl}#faq`,
          mainEntity: core.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    };

    const articleListHtml = `<ul>${DOMAIN_ARTICLES.map(
      (a) =>
        `<li><a href="/articles/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.excerpt)}</li>`,
    ).join('')}</ul>`;
    const faqHtml = `<section><h2>Frequently Asked Questions</h2>${core.faq
      .map(
        (item) =>
          `<div><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p></div>`,
      )
      .join('')}</section>`;

    return {
      statusCode: 200,
      path: '/articles',
      canonicalUrl,
      title: core.title,
      description: core.description,
      keywords: combinedKeywords,
      primaryKeyword: core.primaryKeyword,
      longTailKeywords: core.longTailKeywords,
      socialShareText: core.socialShareText,
      faq: core.faq,
      robots: robotsIndex,
      ogType: 'website',
      ...img,
      jsonLd,
      noscriptHtml: `<main><h1>${escapeHtml(core.h1)}</h1><p>${escapeHtml(core.lead)}</p>${articleListHtml}${faqHtml}${buildFooterLinksHtml()}</main>`,
    };
  }

  // 2b. Programmatic SEO Ideas detail route: /ideas/<slug>
  if (pathname.startsWith('/ideas/')) {
    const slug = pathname.slice('/ideas/'.length);
    const ideaPage = getSeoIdeaBySlug(slug);
    if (ideaPage) {
      const canonicalUrl = `${normalizedOrigin}/ideas/${ideaPage.slug}`;
      const img = makeImage(undefined, `${ideaPage.h1} — Alfa Name`);
      const dedupedIdeas = getDeduplicatedIdeas(ideaPage);
      const combinedKeywords = Array.from(
        new Set(
          [
            ideaPage.primaryKeyword,
            ...ideaPage.longTailKeywords,
            ideaPage.category,
            ideaPage.title,
            'Alfa Name',
          ].filter(Boolean),
        ),
      ).join(', ');

      const jsonLd: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${canonicalUrl}#webpage`,
            name: ideaPage.metaTitle,
            headline: ideaPage.h1,
            description: ideaPage.metaDescription,
            url: canonicalUrl,
            inLanguage: 'en-US',
            dateModified: ideaPage.lastModified,
            keywords: combinedKeywords,
            about: [ideaPage.primaryKeyword, ...ideaPage.longTailKeywords.slice(0, 3)].map(
              (topic) => ({
                '@type': 'Thing',
                name: topic,
              }),
            ),
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: dedupedIdeas.length,
              itemListElement: dedupedIdeas.map((item, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: item.domain,
                description: `${item.styleGroup}: ${item.note}`,
              })),
            },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${normalizedOrigin}/` },
              { '@type': 'ListItem', position: 2, name: 'Ideas', item: `${normalizedOrigin}/ideas` },
              {
                '@type': 'ListItem',
                position: 3,
                name: ideaPage.category,
                item: `${normalizedOrigin}/ideas`,
              },
              { '@type': 'ListItem', position: 4, name: ideaPage.title, item: canonicalUrl },
            ],
          },
          {
            '@type': 'FAQPage',
            '@id': `${canonicalUrl}#faq`,
            mainEntity: ideaPage.faq.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
              },
            })),
          },
        ],
      };

      const styleSectionsHtml = IDEA_STYLE_GROUPS.map((group) => {
        const items = dedupedIdeas.filter((item) => item.styleGroup === group);
        if (items.length === 0) return '';
        const listItems = items
          .map(
            (item) =>
              `<li><strong>${escapeHtml(item.domain)}</strong> (${escapeHtml(item.tld)}) — ${escapeHtml(item.note)}</li>`,
          )
          .join('');
        return `<section><h3>${escapeHtml(group)}</h3><ul>${listItems}</ul></section>`;
      }).join('');

      const tipsHtml = `<section><h2>Naming Tips &amp; Formula</h2><ul>${ideaPage.namingTips
        .map(
          (tip) =>
            `<li><strong>${escapeHtml(tip.title)}:</strong> ${escapeHtml(tip.description)}</li>`,
        )
        .join('')}</ul></section>`;

      const faqHtml = `<section><h2>Frequently Asked Questions</h2>${ideaPage.faq
        .map(
          (item) =>
            `<div><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p></div>`,
        )
        .join('')}</section>`;

      const relatedPages = ideaPage.relatedSlugs
        .map((relSlug) => getSeoIdeaBySlug(relSlug))
        .filter((p): p is SeoIdeaPage => p !== null);
      const relatedHtml = `<section><h2>Related Categories</h2><ul>${relatedPages
        .map(
          (p) =>
            `<li><a href="/ideas/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></li>`,
        )
        .join('')}<li><a href="/two-words">Two-Word Domain Generator</a></li><li><a href="/description">Description Domain Generator</a></li><li><a href="/geo">Geo Domain Generator</a></li></ul></section>`;

      const generatorHref =
        ideaPage.generatorLaunch.targetTab === 'two-words'
          ? '/two-words'
          : ideaPage.generatorLaunch.targetTab === 'geo'
            ? '/geo'
            : '/description';

      const noscriptHtml = `<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/ideas">Ideas</a> / ${escapeHtml(ideaPage.category)} / ${escapeHtml(ideaPage.title)}</nav><h1>${escapeHtml(ideaPage.h1)}</h1><p>${escapeHtml(ideaPage.intro)}</p><p><a href="${generatorHref}">${escapeHtml(ideaPage.generatorLaunch.ctaLabel)}</a></p><section><h2>Curated ${escapeHtml(ideaPage.title)}</h2>${styleSectionsHtml}</section>${tipsHtml}${faqHtml}${relatedHtml}${buildFooterLinksHtml()}</main>`;

      return {
        statusCode: 200,
        path: `/ideas/${ideaPage.slug}`,
        canonicalUrl,
        title: ideaPage.metaTitle,
        description: ideaPage.metaDescription,
        keywords: combinedKeywords,
        primaryKeyword: ideaPage.primaryKeyword,
        longTailKeywords: ideaPage.longTailKeywords,
        socialShareText: ideaPage.socialShareText,
        faq: ideaPage.faq,
        robots: robotsIndex,
        ogType: 'website',
        ...img,
        seoIdeaPage: ideaPage,
        jsonLd,
        noscriptHtml,
      };
    }

    return {
      statusCode: 404,
      path: pathname,
      canonicalUrl: `${normalizedOrigin}/ideas`,
      title: 'Topic Not Found | Alfa Name',
      description: 'The requested domain ideas guide could not be found. Browse all naming categories.',
      keywords: DEFAULT_KEYWORDS,
      primaryKeyword: SEO_IDEAS_HUB_META.primaryKeyword,
      longTailKeywords: [],
      socialShareText: SEO_IDEAS_HUB_META.socialShareText,
      faq: [],
      robots: robotsNoIndex,
      ogType: 'website',
      ...makeImage(undefined, undefined),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Topic Not Found | Alfa Name',
      },
      noscriptHtml: `<main><h1>Topic Not Found</h1><p><a href="/ideas">Browse all domain name ideas</a>.</p>${buildFooterLinksHtml()}</main>`,
    };
  }

  // 2c. Programmatic SEO Ideas hub page: /ideas
  if (pathname === '/ideas') {
    const core = CORE_PAGE_SEO.find((p) => p.path === '/ideas')!;
    const canonicalUrl = `${normalizedOrigin}/ideas`;
    const img = makeImage(undefined, `${core.h1} — Alfa Name`);
    const combinedKeywords = Array.from(
      new Set(
        [
          core.primaryKeyword,
          ...core.longTailKeywords,
          ...SEO_IDEA_CATEGORIES,
          'Alfa Name',
        ].filter(Boolean),
      ),
    ).join(', ');

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${canonicalUrl}#webpage`,
          name: core.title,
          description: core.description,
          url: canonicalUrl,
          inLanguage: 'en-US',
          keywords: combinedKeywords,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: SEO_IDEA_PAGES.length,
            itemListElement: SEO_IDEA_PAGES.map((page, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: `${normalizedOrigin}/ideas/${page.slug}`,
              name: page.title,
            })),
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${normalizedOrigin}/` },
            { '@type': 'ListItem', position: 2, name: 'Ideas', item: canonicalUrl },
          ],
        },
        {
          '@type': 'FAQPage',
          '@id': `${canonicalUrl}#faq`,
          mainEntity: core.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    };

    const categoriesHtml = SEO_IDEA_CATEGORIES.map((category) => {
      const pages = getSeoIdeasByCategory(category);
      if (pages.length === 0) return '';
      return `<section><h2>${escapeHtml(category)}</h2><ul>${pages
        .map(
          (page) =>
            `<li><a href="/ideas/${escapeHtml(page.slug)}">${escapeHtml(page.title)}</a> — ${escapeHtml(page.metaDescription)}</li>`,
        )
        .join('')}</ul></section>`;
    }).join('');

    const faqHtml = `<section><h2>Frequently Asked Questions</h2>${core.faq
      .map(
        (item) =>
          `<div><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p></div>`,
      )
      .join('')}</section>`;

    return {
      statusCode: 200,
      path: '/ideas',
      canonicalUrl,
      title: core.title,
      description: core.description,
      keywords: combinedKeywords,
      primaryKeyword: core.primaryKeyword,
      longTailKeywords: core.longTailKeywords,
      socialShareText: core.socialShareText,
      faq: core.faq,
      robots: robotsIndex,
      ogType: 'website',
      ...img,
      jsonLd,
      noscriptHtml: `<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / Ideas</nav><h1>${escapeHtml(core.h1)}</h1><p>${escapeHtml(core.lead)}</p>${categoriesHtml}${faqHtml}${buildFooterLinksHtml()}</main>`,
    };
  }

  // 3. Niche preset routes: /niche/<slug>
  if (pathname.startsWith('/niche/')) {
    const slug = pathname.slice('/niche/'.length);
    const preset = NICHE_PRESETS.find((p) => p.slug.toLowerCase() === slug);
    if (preset) {
      const canonicalUrl = `${normalizedOrigin}/niche/${preset.slug}`;
      const img = makeImage(undefined, `${preset.navLabel} — Alfa Name Domain Generator`);
      const combinedKeywords = Array.from(
        new Set([preset.primaryKeyword, ...preset.longTailKeywords, preset.navLabel, 'Alfa Name']),
      ).join(', ');
      const jsonLd: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': `${canonicalUrl}#webpage`,
            name: preset.title,
            description: preset.description,
            url: canonicalUrl,
            inLanguage: 'en-US',
            keywords: combinedKeywords,
            about: [preset.primaryKeyword, ...preset.longTailKeywords.slice(0, 3)].map((topic) => ({
              '@type': 'Thing',
              name: topic,
            })),
          },
          {
            '@type': 'SoftwareApplication',
            name: preset.title,
            url: canonicalUrl,
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'All',
            isAccessibleForFree: true,
            description: preset.description,
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${normalizedOrigin}/` },
              { '@type': 'ListItem', position: 2, name: preset.navLabel, item: canonicalUrl },
            ],
          },
          {
            '@type': 'FAQPage',
            '@id': `${canonicalUrl}#faq`,
            mainEntity: preset.faq.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
              },
            })),
          },
        ],
      };

      const faqHtml = `<section><h2>Frequently Asked Questions</h2>${preset.faq
        .map(
          (item) =>
            `<div><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p></div>`,
        )
        .join('')}</section>`;

      return {
        statusCode: 200,
        path: `/niche/${preset.slug}`,
        canonicalUrl,
        title: preset.title,
        description: preset.description,
        keywords: combinedKeywords,
        primaryKeyword: preset.primaryKeyword,
        longTailKeywords: preset.longTailKeywords,
        socialShareText: preset.socialShareText,
        faq: preset.faq,
        robots: robotsIndex,
        ogType: 'website',
        ...img,
        preset,
        jsonLd,
        noscriptHtml: `<main><h1>${escapeHtml(preset.h1)}</h1><p>${escapeHtml(preset.lead)}</p>${faqHtml}${buildFooterLinksHtml()}</main>`,
      };
    }

    return {
      statusCode: 404,
      path: pathname,
      canonicalUrl: `${normalizedOrigin}/`,
      title: 'Page Not Found | Alfa Name',
      description: 'The requested preset page could not be found.',
      keywords: DEFAULT_KEYWORDS,
      primaryKeyword: 'AI domain name generator',
      longTailKeywords: [],
      socialShareText: 'Generate available, brandable domain names for free on Alfa Name:',
      faq: [],
      robots: robotsNoIndex,
      ogType: 'website',
      ...makeImage(undefined, undefined),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Page Not Found | Alfa Name',
      },
      noscriptHtml: `<main><h1>Page Not Found</h1><p><a href="/">Return to Alfa Name</a>.</p></main>`,
    };
  }

  // 4. Core application & info pages
  const corePage = CORE_PAGE_SEO.find((p) => p.path === pathname);
  if (corePage) {
    const canonicalUrl = `${normalizedOrigin}${corePage.path}`;
    const img = makeImage(undefined, `${corePage.h1} — Alfa Name`);
    const combinedKeywords = Array.from(
      new Set(
        [
          corePage.primaryKeyword,
          ...corePage.longTailKeywords,
          ...corePage.keywords.split(',').map((k) => k.trim()),
        ].filter(Boolean),
      ),
    ).join(', ');
    const aboutEntities = [
      corePage.primaryKeyword,
      ...corePage.longTailKeywords.slice(0, 3),
    ].map((topic) => ({
      '@type': 'Thing',
      name: topic,
    }));
    const isToolPage = [
      '/',
      '/description',
      '/two-words',
      '/geo',
      '/checker',
      '/find-buyer',
      '/appraisal',
    ].includes(corePage.path);

    const graphNodes: Record<string, unknown>[] = [];
    if (corePage.path === '/') {
      graphNodes.push(
        {
          '@type': 'WebSite',
          '@id': `${normalizedOrigin}/#website`,
          name: 'Alfa Name',
          url: `${normalizedOrigin}/`,
          description: corePage.description,
          inLanguage: 'en-US',
          potentialAction: {
            '@type': 'SearchAction',
            target: `${normalizedOrigin}/description?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@type': 'Organization',
          '@id': `${normalizedOrigin}/#organization`,
          name: 'Alfa Name',
          url: normalizedOrigin,
          logo: {
            '@type': 'ImageObject',
            url: `${normalizedOrigin}/assets/alfaname-icon-black.png`,
          },
        },
      );
    } else {
      const pageType =
        corePage.path === '/about'
          ? 'AboutPage'
          : corePage.path === '/contact'
            ? 'ContactPage'
            : 'WebPage';
      graphNodes.push(
        {
          '@type': pageType,
          '@id': `${canonicalUrl}#webpage`,
          name: corePage.title,
          description: corePage.description,
          url: canonicalUrl,
          inLanguage: 'en-US',
          keywords: combinedKeywords,
          about: aboutEntities,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${normalizedOrigin}/` },
            { '@type': 'ListItem', position: 2, name: corePage.h1, item: canonicalUrl },
          ],
        },
      );
    }

    if (isToolPage) {
      graphNodes.push({
        '@type': 'WebApplication',
        name: corePage.title,
        url: canonicalUrl,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'All',
        isAccessibleForFree: true,
        inLanguage: 'en-US',
        description: corePage.description,
        keywords: combinedKeywords,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      });
    }

    if (corePage.faq.length > 0) {
      graphNodes.push({
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        mainEntity: corePage.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      });
    }

    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@graph': graphNodes,
    };

    const extraLinks =
      corePage.path === '/'
        ? `<section><h2>Browse Name Ideas by Category</h2><ul>${SEO_IDEA_PAGES.slice(0, 8)
            .map(
              (p) =>
                `<li><a href="/ideas/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></li>`,
            )
            .join('')}<li><a href="/ideas">View All Name Idea Categories</a></li></ul></section><section><h2>Latest Domain Guides & Reports</h2><ul>${DOMAIN_ARTICLES.slice(0, 6)
            .map(
              (a) =>
                `<li><a href="/articles/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a></li>`,
            )
            .join('')}</ul></section>`
        : '';
    const faqHtml =
      corePage.faq.length > 0
        ? `<section><h2>Frequently Asked Questions</h2>${corePage.faq
            .map(
              (item) =>
                `<div><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer)}</p></div>`,
            )
            .join('')}</section>`
        : '';

    return {
      statusCode: 200,
      path: corePage.path,
      canonicalUrl,
      title: corePage.title,
      description: corePage.description,
      keywords: combinedKeywords,
      primaryKeyword: corePage.primaryKeyword,
      longTailKeywords: corePage.longTailKeywords,
      socialShareText: corePage.socialShareText,
      faq: corePage.faq,
      robots: robotsIndex,
      ogType: 'website',
      ...img,
      jsonLd,
      noscriptHtml: `<main><h1>${escapeHtml(corePage.h1)}</h1><p>${escapeHtml(corePage.lead)}</p>${extraLinks}${faqHtml}${buildFooterLinksHtml()}</main>`,
    };
  }

  // Fallback for unrecognized paths
  return {
    statusCode: 404,
    path: pathname,
    canonicalUrl: `${normalizedOrigin}/`,
    title: 'Page Not Found | Alfa Name',
    description: 'The requested page could not be found on Alfa Name.',
    keywords: DEFAULT_KEYWORDS,
    primaryKeyword: 'AI domain name generator',
    longTailKeywords: [],
    socialShareText: 'Generate available, brandable domain names for free on Alfa Name:',
    faq: [],
    robots: robotsNoIndex,
    ogType: 'website',
    ...makeImage(undefined, undefined),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Page Not Found | Alfa Name',
    },
    noscriptHtml: `<main><h1>Page Not Found</h1><p><a href="/">Go back to Alfa Name</a>.</p>${buildFooterLinksHtml()}</main>`,
  };
}

function replaceMetaContent(html: string, pattern: RegExp, replacement: string): string {
  return pattern.test(html) ? html.replace(pattern, replacement) : html;
}

export function injectRouteSeoHtml(
  templateHtml: string,
  rawPathname: string,
  origin = SITE_ORIGIN,
): { html: string; statusCode: 200 | 404 } {
  const seo = resolveRouteSeo(rawPathname, origin);
  let html = templateHtml;

  html = replaceMetaContent(
    html,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(seo.title)}</title>`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="title" content="${escapeHtml(seo.title)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${escapeHtml(seo.keywords)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtml(seo.robots)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="googlebot"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="googlebot" content="${escapeHtml(seo.robots)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<link\s+id="nf-canonical-link"\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link id="nf-canonical-link" rel="canonical" href="${escapeHtml(seo.canonicalUrl)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${escapeHtml(seo.ogType)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(seo.title)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(seo.imageUrl)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:secure_url" content="${escapeHtml(seo.imageUrl)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:image:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:type" content="${escapeHtml(seo.imageType)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:width" content="${seo.imageWidth}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:height" content="${seo.imageHeight}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:alt" content="${escapeHtml(seo.imageAlt)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s+id="nf-og-url"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(seo.canonicalUrl)}" id="nf-og-url" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+itemprop="image"\s+content="[^"]*"\s*\/?>/i,
    `<meta itemprop="image" content="${escapeHtml(seo.imageUrl)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(seo.imageUrl)}" />`,
  );
  html = replaceMetaContent(
    html,
    /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image:alt" content="${escapeHtml(seo.imageAlt)}" />`,
  );

  // Strip any previously injected article/twitter tags, JSON-LD, or <noscript> fallback so injection is idempotent
  html = html.replace(
    /\s*<meta\s+property="article:(?:published_time|modified_time|section|author|tag)"\s+content="[^"]*"\s*\/?>/gi,
    '',
  );
  html = html.replace(
    /\s*<meta\s+name="twitter:(?:label1|data1|label2|data2)"\s+content="[^"]*"\s*\/?>/gi,
    '',
  );
  html = html.replace(
    /\s*<script\s+(?:[^>]*\s)?type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi,
    '',
  );
  html = html.replace(/\s*<noscript>[\s\S]*?<\/noscript>/gi, '');

  // Inject optional article tags, Twitter card data labels, & route JSON-LD before </head>
  const extraHeadParts: string[] = [];
  if (seo.article) {
    const pubIso = seo.article.isoDate ?? '2026-12-20';
    extraHeadParts.push(
      `<meta property="article:published_time" content="${escapeHtml(pubIso)}" />`,
      `<meta property="article:modified_time" content="${escapeHtml(pubIso)}" />`,
      `<meta property="article:author" content="Alfa Name" />`,
      `<meta property="article:section" content="${escapeHtml(seo.article.category)}" />`,
    );
    const articleTags = Array.from(
      new Set([seo.article.primaryKeyword, ...seo.article.longTailKeywords].filter(Boolean)),
    ).slice(0, 6);
    for (const tag of articleTags) {
      extraHeadParts.push(`<meta property="article:tag" content="${escapeHtml(tag)}" />`);
    }
    extraHeadParts.push(
      `<meta name="twitter:label1" content="Reading time" />`,
      `<meta name="twitter:data1" content="${escapeHtml(seo.article.readTime)}" />`,
      `<meta name="twitter:label2" content="Primary Topic" />`,
      `<meta name="twitter:data2" content="${escapeHtml(seo.article.primaryKeyword)}" />`,
    );
  } else if (seo.statusCode === 200) {
    extraHeadParts.push(
      `<meta name="twitter:label1" content="Access" />`,
      `<meta name="twitter:data1" content="Free (No Signup)" />`,
      `<meta name="twitter:label2" content="Primary Topic" />`,
      `<meta name="twitter:data2" content="${escapeHtml(seo.primaryKeyword)}" />`,
    );
  }
  const safeJsonLd = JSON.stringify(seo.jsonLd).replaceAll('</script', '<\\/script');
  extraHeadParts.push(
    `<script id="nf-article-ldjson" type="application/ld+json">${safeJsonLd}</script>`,
  );
  html = html.replace('</head>', `    ${extraHeadParts.join('\n    ')}\n  </head>`);

  // Provide clean semantic HTML inside <noscript> for non-JS crawlers
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root"></div>\n    <noscript>${seo.noscriptHtml}</noscript>`,
  );

  return { html, statusCode: seo.statusCode };
}

export function generateSitemapXml(origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const entries: string[] = [];
  const defaultImgAbs = escapeXml(toAbsoluteUrl(DEFAULT_OG_IMAGE_PATH, cleanOrigin));

  for (const page of CORE_PAGE_SEO) {
    const imageXml = `\n    <image:image>\n      <image:loc>${defaultImgAbs}</image:loc>\n      <image:title>${escapeXml(`${page.h1} — Alfa Name`)}</image:title>\n    </image:image>`;
    entries.push(
      `  <url>\n    <loc>${escapeXml(`${cleanOrigin}${page.path}`)}</loc>\n    <lastmod>${page.lastmod}</lastmod>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>${imageXml}\n  </url>`,
    );
  }

  for (const preset of NICHE_PRESETS) {
    const imageXml = `\n    <image:image>\n      <image:loc>${defaultImgAbs}</image:loc>\n      <image:title>${escapeXml(`${preset.h1} — Alfa Name`)}</image:title>\n    </image:image>`;
    entries.push(
      `  <url>\n    <loc>${escapeXml(`${cleanOrigin}/niche/${preset.slug}`)}</loc>\n    <lastmod>2026-12-25</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>${imageXml}\n  </url>`,
    );
  }

  for (const ideaPage of SEO_IDEA_PAGES) {
    const imageXml = `\n    <image:image>\n      <image:loc>${defaultImgAbs}</image:loc>\n      <image:title>${escapeXml(`${ideaPage.h1} — Alfa Name`)}</image:title>\n    </image:image>`;
    entries.push(
      `  <url>\n    <loc>${escapeXml(`${cleanOrigin}/ideas/${ideaPage.slug}`)}</loc>\n    <lastmod>${ideaPage.lastModified}</lastmod>\n    <changefreq>${ideaPage.changeFrequency}</changefreq>\n    <priority>${ideaPage.priority}</priority>${imageXml}\n  </url>`,
    );
  }

  for (const article of DOMAIN_ARTICLES) {
    const lastmod = article.isoDate ?? '2026-12-20';
    const imageLoc = isHttpOrPathImageUrl(article.featuredImage)
      ? escapeXml(toAbsoluteUrl(article.featuredImage, cleanOrigin))
      : defaultImgAbs;
    const imageTitle = escapeXml(article.featuredImageAlt ?? article.title);
    const imageXml = `\n    <image:image>\n      <image:loc>${imageLoc}</image:loc>\n      <image:title>${imageTitle}</image:title>\n    </image:image>`;
    entries.push(
      `  <url>\n    <loc>${escapeXml(`${cleanOrigin}/articles/${article.slug}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>${imageXml}\n  </url>`,
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset\n  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"\n>\n${entries.join('\n')}\n</urlset>\n`;
}

export function generateRssXml(origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const feedUrl = `${cleanOrigin}/rss.xml`;
  const sortedArticles = [...DOMAIN_ARTICLES].sort((a, b) =>
    (b.isoDate ?? '2026-12-20').localeCompare(a.isoDate ?? '2026-12-20'),
  );
  const newestIso = sortedArticles[0]?.isoDate ?? '2026-12-24';
  const lastBuildDate = new Date(`${newestIso}T12:00:00Z`).toUTCString();

  const itemsXml = sortedArticles
    .map((article) => {
      const link = `${cleanOrigin}/articles/${article.slug}`;
      const pubDate = new Date(`${article.isoDate ?? '2026-12-20'}T12:00:00Z`).toUTCString();
      const categories = Array.from(
        new Set([article.category, article.primaryKeyword, ...article.longTailKeywords]),
      );
      const categoryTags = categories
        .map((c) => `      <category>${escapeXml(c)}</category>`)
        .join('\n');
      const descriptionBody = `${article.excerpt}\n\nKey Takeaways:\n${article.keyTakeaways
        .map((t) => `• ${t}`)
        .join('\n')}`;
      const imageUrl = isHttpOrPathImageUrl(article.featuredImage)
        ? toAbsoluteUrl(article.featuredImage, cleanOrigin)
        : '';
      const mediaTags = imageUrl
        ? `\n      <media:content url="${escapeXml(imageUrl)}" type="${getImageMimeType(imageUrl)}" medium="image" />`
        : '';

      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <dc:creator>Alfa Name</dc:creator>
${categoryTags}
      <description>${escapeXml(descriptionBody)}</description>${mediaTags}
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Alfa Name — Domain Name Guides, SEO Playbooks &amp; Market Reports</title>
    <link>${escapeXml(`${cleanOrigin}/articles`)}</link>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <description>Actionable guides on domain SEO, trademark screening, brandable naming formulas, local geo domains, RDAP checks, and daily domain sales analysis.</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <generator>Alfa Name Syndication Engine</generator>
${itemsXml}
  </channel>
</rss>
`;
}

export function generateRobotsTxt(origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const articleAllows = DOMAIN_ARTICLES.map((a) => `Allow: /articles/${a.slug}`).join('\n');
  const ideaAllows = SEO_IDEA_PAGES.map((p) => `Allow: /ideas/${p.slug}`).join('\n');
  const nicheAllows = NICHE_PRESETS.map((p) => `Allow: /niche/${p.slug}`).join('\n');

  return `User-agent: *
Allow: /
Allow: /description
Allow: /two-words
Allow: /geo
Allow: /checker
Allow: /find-buyer
Allow: /appraisal
Allow: /about
Allow: /contact
Allow: /privacy
Allow: /terms
${nicheAllows}
Allow: /ideas
Allow: /ideas/
${ideaAllows}
Allow: /articles
${articleAllows}
Allow: /assets/
Allow: /sitemap.xml
Allow: /rss.xml
Allow: /feed.xml
Disallow: /api/

User-agent: Googlebot
Allow: /
Allow: /description
Allow: /two-words
Allow: /geo
Allow: /checker
Allow: /find-buyer
Allow: /appraisal
Allow: /about
Allow: /contact
Allow: /privacy
Allow: /terms
Allow: /niche/
Allow: /ideas
Allow: /ideas/
Allow: /articles
Allow: /articles/
Allow: /assets/
Disallow: /api/

User-agent: Googlebot-Image
Allow: /assets/

Sitemap: ${cleanOrigin}/sitemap.xml
`;
}
