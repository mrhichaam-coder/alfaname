import { DOMAIN_ARTICLES, type DomainArticle } from '../src/data/domainArticles.ts';
import { DEFAULT_SEO, NICHE_PRESETS, type NicheSeoPreset } from '../src/data/seoPresets.ts';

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
    keywords: DEFAULT_KEYWORDS,
    h1: DEFAULT_SEO.h1,
    lead: DEFAULT_SEO.lead,
    changefreq: 'weekly',
    priority: '1.0',
    lastmod: '2026-12-21',
  },
  {
    path: '/description',
    title: 'AI Domain Name Generator by Description | Alfa Name',
    description:
      'Describe your business or startup idea to generate available, brandable domain names screened live via RDAP and DNS with brandability scoring.',
    keywords:
      'AI domain generator by description, business name generator, startup domain ideas, available .com finder, Alfa Name',
    h1: 'AI Domain Name Generator by Description',
    lead: 'Describe your product or audience and receive short, brandable domains verified live via RDAP and DNS.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-21',
  },
  {
    path: '/two-words',
    title: 'Two-Word Domain Name Generator & Blender | Alfa Name',
    description:
      'Combine two niche words or custom keywords to generate short, brandable compound domains with instant RDAP and DNS availability verification.',
    keywords:
      'two-word domain generator, compound word domain blender, prefix suffix domain generator, brandable two-word .com, Alfa Name',
    h1: 'Compound Two-Word Domain Generator',
    lead: 'Pair prefixes, suffixes, topics, keywords, and custom wordlists across Part 1 and Part 2 to discover 100+ compound domains.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-21',
  },
  {
    path: '/geo',
    title: 'Geo Domain Name Generator for Local SEO | Alfa Name',
    description:
      'Pair high-demand cities with local services and business niches to discover available geo domains built for local SEO and lead generation.',
    keywords:
      'geo domain generator, city service domain names, local SEO domains, geo domain ideas, Alfa Name',
    h1: 'Geo Domain Name Generator',
    lead: 'Combine cities, regions, and neighborhoods with niche trades and local services to surface available geo domains.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-21',
  },
  {
    path: '/checker',
    title: 'Bulk Domain Availability Checker Tool | Alfa Name',
    description:
      'Check up to 50 domains or scan one root name across .com, .ai, .io, and .co extensions simultaneously using live RDAP and DNS lookups.',
    keywords:
      'bulk domain checker, RDAP domain availability checker, check multiple domains, TLD availability scan, Alfa Name',
    h1: 'Bulk Domain Availability Checker',
    lead: 'Scan batches of domains or compare a single brand root across top commercial extensions using live RDAP and DNS checks.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-21',
  },
  {
    path: '/find-buyer',
    title: 'Find a Buyer — Outbound Domain Prospect Research | Alfa Name',
    description:
      'Discover and rank real companies that would be better off owning your domain. Research who uses the name, who could afford it, and who runs it with live web grounding.',
    keywords:
      'find a domain buyer, domain outbound research, end user domain buyers, sell domain name leads, domain buyer finder, who uses domain name, Alfa Name',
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
    keywords:
      'free domain appraisal, domain value estimator, domain price calculator, brandability score, Alfa Name',
    h1: 'Free Domain Name Appraisal Tool',
    lead: 'Evaluate any domain across length, extension scarcity, commercial SEO fit, brandability, and liquidity.',
    changefreq: 'weekly',
    priority: '0.9',
    lastmod: '2026-12-21',
  },
  {
    path: '/articles',
    title: 'Domain Name Guides & Strategy Articles | Alfa Name',
    description:
      'Read practical articles on choosing brandable .com domains, startup naming strategies, daily domain sales reports, geo SEO, and RDAP checks.',
    keywords:
      'domain name articles, domain investing news, startup naming guides, daily domain sales report, Alfa Name',
    h1: 'Domain Name Guides & Strategy Articles',
    lead: 'In-depth guides, naming strategies, ICANN news digests, and daily aftermarket domain sales recaps from Alfa Name.',
    changefreq: 'daily',
    priority: '0.9',
    lastmod: '2026-12-21',
  },
  {
    path: '/about',
    title: 'About Alfa Name — AI Domain Tools | Alfa Name',
    description:
      "Learn about Alfa Name's free AI domain name generator, bulk TLD checker, geo domain builder, and instant domain appraisal workspace.",
    keywords: 'about Alfa Name, domain name generator tools, free domain research workspace',
    h1: 'About Alfa Name',
    lead: 'Free domain naming, compound blending, geo SEO discovery, RDAP availability checking, and domain appraisal tools.',
    changefreq: 'monthly',
    priority: '0.6',
    lastmod: '2026-12-21',
  },
  {
    path: '/contact',
    title: 'Contact Alfa Name — Support & Domain Inquiries',
    description:
      'Contact Alfa Name for product feedback, domain purchase inquiries, RDAP availability questions, or registrar partnership opportunities.',
    keywords: 'contact Alfa Name, domain inquiry, support',
    h1: 'Contact Alfa Name',
    lead: 'Reach out with product feedback, partnership questions, or domain inquiries.',
    changefreq: 'monthly',
    priority: '0.6',
    lastmod: '2026-12-21',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy — Data & Storage | Alfa Name',
    description:
      "Read Alfa Name's Privacy Policy covering search query handling, browser localStorage preferences, Google Tag Manager, and registrar links.",
    keywords: 'Alfa Name privacy policy, data handling, localStorage privacy',
    h1: 'Privacy Policy',
    lead: 'How Alfa Name handles search queries, local browser preferences, analytics, and third-party registrar links.',
    changefreq: 'monthly',
    priority: '0.4',
    lastmod: '2026-12-21',
  },
  {
    path: '/terms',
    title: 'Terms of Service & Usage Rules | Alfa Name',
    description:
      "Review Alfa Name's Terms of Service covering domain availability checks, automated domain appraisals, trademark clearance, and acceptable use.",
    keywords: 'Alfa Name terms of service, usage rules, domain appraisal disclaimer',
    h1: 'Terms of Service',
    lead: 'Usage guidelines and disclaimers for Alfa Name domain generation, availability checking, and appraisal tools.',
    changefreq: 'monthly',
    priority: '0.4',
    lastmod: '2026-12-21',
  },
];

export interface ResolvedRouteSeo {
  statusCode: 200 | 404;
  path: string;
  canonicalUrl: string;
  title: string;
  description: string;
  keywords: string;
  robots: string;
  ogType: 'website' | 'article';
  imageUrl: string;
  imageType: 'image/jpeg' | 'image/png' | 'image/webp';
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  article?: DomainArticle;
  preset?: NicheSeoPreset;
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

function toAbsoluteUrl(relativeOrAbs: string, origin: string): string {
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
    const imageUrl = toAbsoluteUrl(pathOrUrl || DEFAULT_OG_IMAGE_PATH, normalizedOrigin);
    return {
      imageUrl,
      imageType: getImageMimeType(imageUrl),
      imageWidth: width ?? DEFAULT_OG_IMAGE_WIDTH,
      imageHeight: height ?? DEFAULT_OG_IMAGE_HEIGHT,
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
        keywords,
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
    const jsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: core.title,
          description: core.description,
          url: canonicalUrl,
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
      ],
    };

    const articleListHtml = `<ul>${DOMAIN_ARTICLES.map(
      (a) =>
        `<li><a href="/articles/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.excerpt)}</li>`,
    ).join('')}</ul>`;

    return {
      statusCode: 200,
      path: '/articles',
      canonicalUrl,
      title: core.title,
      description: core.description,
      keywords: core.keywords,
      robots: robotsIndex,
      ogType: 'website',
      ...img,
      jsonLd,
      noscriptHtml: `<main><h1>${escapeHtml(core.h1)}</h1><p>${escapeHtml(core.lead)}</p>${articleListHtml}${buildFooterLinksHtml()}</main>`,
    };
  }

  // 3. Niche preset routes: /niche/<slug>
  if (pathname.startsWith('/niche/')) {
    const slug = pathname.slice('/niche/'.length);
    const preset = NICHE_PRESETS.find((p) => p.slug.toLowerCase() === slug);
    if (preset) {
      const canonicalUrl = `${normalizedOrigin}/niche/${preset.slug}`;
      const img = makeImage(undefined, undefined);
      const jsonLd: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: preset.title,
            description: preset.description,
            url: canonicalUrl,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${normalizedOrigin}/` },
              { '@type': 'ListItem', position: 2, name: preset.navLabel, item: canonicalUrl },
            ],
          },
        ],
      };

      return {
        statusCode: 200,
        path: `/niche/${preset.slug}`,
        canonicalUrl,
        title: preset.title,
        description: preset.description,
        keywords: `${preset.navLabel}, ${DEFAULT_KEYWORDS}`,
        robots: robotsIndex,
        ogType: 'website',
        ...img,
        preset,
        jsonLd,
        noscriptHtml: `<main><h1>${escapeHtml(preset.h1)}</h1><p>${escapeHtml(preset.lead)}</p>${buildFooterLinksHtml()}</main>`,
      };
    }

    return {
      statusCode: 404,
      path: pathname,
      canonicalUrl: `${normalizedOrigin}/`,
      title: 'Page Not Found | Alfa Name',
      description: 'The requested preset page could not be found.',
      keywords: DEFAULT_KEYWORDS,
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
    const img = makeImage(undefined, undefined);
    const jsonLd: Record<string, unknown> =
      corePage.path === '/'
        ? {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Alfa Name',
            url: `${normalizedOrigin}/`,
            description: corePage.description,
          }
        : {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebPage',
                name: corePage.title,
                description: corePage.description,
                url: canonicalUrl,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${normalizedOrigin}/` },
                  { '@type': 'ListItem', position: 2, name: corePage.h1, item: canonicalUrl },
                ],
              },
            ],
          };

    const extraLinks =
      corePage.path === '/'
        ? `<section><h2>Latest Domain Guides & Reports</h2><ul>${DOMAIN_ARTICLES.slice(0, 6)
            .map(
              (a) =>
                `<li><a href="/articles/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a></li>`,
            )
            .join('')}</ul></section>`
        : '';

    return {
      statusCode: 200,
      path: corePage.path,
      canonicalUrl,
      title: corePage.title,
      description: corePage.description,
      keywords: corePage.keywords,
      robots: robotsIndex,
      ogType: 'website',
      ...img,
      jsonLd,
      noscriptHtml: `<main><h1>${escapeHtml(corePage.h1)}</h1><p>${escapeHtml(corePage.lead)}</p>${extraLinks}${buildFooterLinksHtml()}</main>`,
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
  html = html.replace(/\s*<script\s+id="nf-article-ldjson"[^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/\s*<noscript>[\s\S]*?<\/noscript>/gi, '');

  // Inject optional article tags & route JSON-LD before </head>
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

  for (const page of CORE_PAGE_SEO) {
    entries.push(
      `  <url>\n    <loc>${escapeXml(`${cleanOrigin}${page.path}`)}</loc>\n    <lastmod>${page.lastmod}</lastmod>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>`,
    );
  }

  for (const preset of NICHE_PRESETS) {
    entries.push(
      `  <url>\n    <loc>${escapeXml(`${cleanOrigin}/niche/${preset.slug}`)}</loc>\n    <lastmod>2026-12-21</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    );
  }

  for (const article of DOMAIN_ARTICLES) {
    const lastmod = article.isoDate ?? '2026-12-20';
    const imageXml = article.featuredImage
      ? `\n    <image:image>\n      <image:loc>${escapeXml(toAbsoluteUrl(article.featuredImage, cleanOrigin))}</image:loc>\n      <image:title>${escapeXml(article.featuredImageAlt ?? article.title)}</image:title>\n    </image:image>`
      : '';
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
      const imageUrl = article.featuredImage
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
Allow: /articles
Allow: /articles/
Allow: /assets/
Disallow: /api/

User-agent: Googlebot-Image
Allow: /assets/

Sitemap: ${cleanOrigin}/sitemap.xml
`;
}
