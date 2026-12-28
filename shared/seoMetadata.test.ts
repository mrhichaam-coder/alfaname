import { describe, expect, it } from 'vitest';
import { DOMAIN_ARTICLES } from '../src/data/domainArticles.ts';
import {
  IDEA_STYLE_GROUPS,
  SEO_IDEA_PAGES,
  getDeduplicatedIdeas,
  getSeoIdeasStaticParams,
} from '../src/data/seoIdeas.ts';
import { NICHE_PRESETS } from '../src/data/seoPresets.ts';
import {
  CORE_PAGE_SEO,
  generateRobotsTxt,
  generateRssXml,
  generateSitemapXml,
  injectRouteSeoHtml,
  resolveRouteSeo,
  SITE_ORIGIN,
} from './seoMetadata.ts';

const MIN_TEMPLATE = `<!doctype html>
<html>
  <head>
    <title>Default</title>
    <meta name="title" content="Default" />
    <meta name="description" content="Default" />
    <meta name="keywords" content="Default" />
    <meta name="robots" content="index, follow" />
    <meta name="googlebot" content="index, follow" />
    <link id="nf-canonical-link" rel="canonical" href="https://alfaname.com/" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="Default" />
    <meta property="og:description" content="Default" />
    <meta property="og:image" content="https://alfaname.com/assets/alfaname-share-banner.jpg" />
    <meta property="og:image:secure_url" content="https://alfaname.com/assets/alfaname-share-banner.jpg" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1376" />
    <meta property="og:image:height" content="768" />
    <meta property="og:image:alt" content="Default" />
    <meta property="og:url" content="https://alfaname.com/" id="nf-og-url" />
    <meta itemprop="image" content="https://alfaname.com/assets/alfaname-share-banner.jpg" />
    <meta name="twitter:title" content="Default" />
    <meta name="twitter:description" content="Default" />
    <meta name="twitter:image" content="https://alfaname.com/assets/alfaname-share-banner.jpg" />
    <meta name="twitter:image:alt" content="Default" />
  </head>
  <body><div id="root"></div></body>
</html>`;

describe('Article keyword & off-page SEO completeness', () => {
  it('covers all articles with head keywords, long-tail keywords, FAQs, and meta tags', () => {
    expect(DOMAIN_ARTICLES.length).toBeGreaterThanOrEqual(21);

    for (const article of DOMAIN_ARTICLES) {
      expect(article.isoDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(article.primaryKeyword.trim().length).toBeGreaterThan(3);
      expect(article.longTailKeywords.length).toBeGreaterThanOrEqual(5);
      expect(article.metaTitle?.trim().length ?? 0).toBeGreaterThan(20);
      expect(article.metaTitle?.trim().length ?? 0).toBeLessThanOrEqual(70);
      expect(article.metaDescription?.trim().length ?? 0).toBeGreaterThanOrEqual(115);
      expect(article.metaDescription?.trim().length ?? 0).toBeLessThanOrEqual(170);
      expect(article.metaKeywords?.trim().length ?? 0).toBeGreaterThan(20);
      expect(article.xSharePost?.trim().length ?? 0).toBeGreaterThan(20);
      expect(article.faq?.length ?? 0).toBeGreaterThanOrEqual(2);
    }
  });

  it('resolves rich Article + FAQPage JSON-LD and OpenGraph tags for every article', () => {
    for (const article of DOMAIN_ARTICLES) {
      const seo = resolveRouteSeo(`/articles/${article.slug}`, SITE_ORIGIN);
      expect(seo.statusCode).toBe(200);
      expect(seo.ogType).toBe('article');
      const graph = (seo.jsonLd['@graph'] ?? []) as Array<Record<string, unknown>>;
      const articleNode = graph.find((node) => node['@type'] === 'Article');
      const faqNode = graph.find((node) => node['@type'] === 'FAQPage');
      expect(articleNode).toBeDefined();
      expect(Number(articleNode?.wordCount)).toBeGreaterThan(100);
      expect(faqNode).toBeDefined();

      const { html, statusCode } = injectRouteSeoHtml(
        MIN_TEMPLATE,
        `/articles/${article.slug}`,
        SITE_ORIGIN,
      );
      expect(statusCode).toBe(200);
      expect(html).toContain(`property="article:tag" content="${article.primaryKeyword}"`);
      expect(html).toContain('property="article:modified_time"');
      expect(html).toContain('name="twitter:label1" content="Reading time"');
      expect(html).toContain('<h2>Frequently Asked Questions</h2>');
    }
  });

  it('covers all core and niche pages with head/long-tail keywords, FAQs, share text, and Schema.org graph', () => {
    expect(CORE_PAGE_SEO.length).toBe(13);
    expect(NICHE_PRESETS.length).toBe(4);

    const toolPaths = new Set([
      '/',
      '/description',
      '/two-words',
      '/geo',
      '/checker',
      '/find-buyer',
      '/appraisal',
      ...NICHE_PRESETS.map((preset) => preset.path),
    ]);

    const allNonArticleRoutes = [
      ...CORE_PAGE_SEO.map((page) => page.path),
      ...NICHE_PRESETS.map((preset) => preset.path),
    ];

    for (const routePath of allNonArticleRoutes) {
      const seo = resolveRouteSeo(routePath, SITE_ORIGIN);
      expect(seo.statusCode).toBe(200);
      expect(seo.primaryKeyword.trim().length).toBeGreaterThan(3);
      expect(seo.longTailKeywords.length).toBeGreaterThanOrEqual(5);
      expect(seo.socialShareText.trim().length).toBeGreaterThan(20);
      expect(seo.faq.length).toBeGreaterThanOrEqual(1);
      expect(seo.title.length).toBeGreaterThan(15);
      expect(seo.description.length).toBeGreaterThanOrEqual(110);

      const graph = (seo.jsonLd['@graph'] ?? []) as Array<Record<string, unknown>>;
      const faqNode = graph.find((node) => node['@type'] === 'FAQPage');
      expect(faqNode).toBeDefined();

      if (toolPaths.has(routePath)) {
        const appNode = graph.find(
          (node) => node['@type'] === 'WebApplication' || node['@type'] === 'SoftwareApplication',
        );
        expect(appNode).toBeDefined();
      }

      const { html, statusCode } = injectRouteSeoHtml(MIN_TEMPLATE, routePath, SITE_ORIGIN);
      expect(statusCode).toBe(200);
      expect(html).toContain('name="twitter:label1" content="Access"');
      expect(html).toContain(`name="twitter:data2" content="${seo.primaryKeyword}"`);
      expect(html).toContain('<h2>Frequently Asked Questions</h2>');
    }
  });

  it('generates RSS 2.0 feed, sitemap.xml with image tags, and robots.txt for syndication', () => {
    const rss = generateRssXml(SITE_ORIGIN);
    expect(rss).toContain('<rss version="2.0"');
    expect(rss).toContain('href="https://alfaname.com/rss.xml" rel="self"');
    for (const article of DOMAIN_ARTICLES) {
      expect(rss).toContain(`https://alfaname.com/articles/${article.slug}`);
      expect(rss).toContain(`<category>${article.primaryKeyword}</category>`);
    }

    const sitemap = generateSitemapXml(SITE_ORIGIN);
    for (const article of DOMAIN_ARTICLES) {
      expect(sitemap).toContain(`https://alfaname.com/articles/${article.slug}`);
    }
    for (const page of CORE_PAGE_SEO) {
      const expectedLoc = page.path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${page.path}`;
      expect(sitemap).toContain(`<loc>${expectedLoc}</loc>`);
    }
    for (const preset of NICHE_PRESETS) {
      expect(sitemap).toContain(`<loc>${SITE_ORIGIN}${preset.path}</loc>`);
    }
    for (const ideaPage of SEO_IDEA_PAGES) {
      expect(sitemap).toContain(`<loc>${SITE_ORIGIN}/ideas/${ideaPage.slug}</loc>`);
    }
    const imageTagCount = (sitemap.match(/<image:image>/g) ?? []).length;
    expect(imageTagCount).toBe(
      CORE_PAGE_SEO.length +
        NICHE_PRESETS.length +
        SEO_IDEA_PAGES.length +
        DOMAIN_ARTICLES.length,
    );

    const robots = generateRobotsTxt(SITE_ORIGIN);
    expect(robots).toContain('Allow: /rss.xml');
    expect(robots).toContain('Allow: /feed.xml');
    expect(robots).toContain('Allow: /ideas');
    expect(robots).toContain('Allow: /ideas/');
    expect(robots).not.toMatch(/^\/niche\/$/m);
  });

  it('generates valid programmatic SEO pages for /ideas and every /ideas/[slug] entry', () => {
    expect(SEO_IDEA_PAGES.length).toBe(12);
    expect(getSeoIdeasStaticParams().length).toBe(SEO_IDEA_PAGES.length);

    const slugs = new Set(SEO_IDEA_PAGES.map((p) => p.slug));
    const seenTitles = new Set<string>();
    const seenDescriptions = new Set<string>();

    const hubSeo = resolveRouteSeo('/ideas', SITE_ORIGIN);
    expect(hubSeo.statusCode).toBe(200);
    const hubGraph = (hubSeo.jsonLd['@graph'] ?? []) as Array<Record<string, unknown>>;
    expect(hubGraph.find((n) => n['@type'] === 'CollectionPage')).toBeDefined();
    expect(hubGraph.find((n) => n['@type'] === 'BreadcrumbList')).toBeDefined();
    expect(hubGraph.find((n) => n['@type'] === 'FAQPage')).toBeDefined();

    for (const page of SEO_IDEA_PAGES) {
      expect(seenTitles.has(page.metaTitle)).toBe(false);
      expect(seenDescriptions.has(page.metaDescription)).toBe(false);
      seenTitles.add(page.metaTitle);
      seenDescriptions.add(page.metaDescription);

      expect(page.metaTitle.length).toBeGreaterThan(20);
      expect(page.metaTitle.length).toBeLessThanOrEqual(70);
      expect(page.metaDescription.length).toBeGreaterThanOrEqual(115);
      expect(page.metaDescription.length).toBeLessThanOrEqual(170);

      const deduped = getDeduplicatedIdeas(page);
      expect(deduped.length).toBe(24);
      expect(deduped.length).toBe(page.ideas.length);
      for (const group of IDEA_STYLE_GROUPS) {
        expect(deduped.filter((i) => i.styleGroup === group).length).toBe(8);
      }

      expect(page.namingTips.length).toBeGreaterThanOrEqual(3);
      expect(page.faq.length).toBeGreaterThanOrEqual(3);
      expect(page.relatedSlugs.length).toBeGreaterThanOrEqual(6);
      for (const rel of page.relatedSlugs) {
        expect(slugs.has(rel)).toBe(true);
      }

      const seo = resolveRouteSeo(`/ideas/${page.slug}`, SITE_ORIGIN);
      expect(seo.statusCode).toBe(200);
      expect(seo.canonicalUrl).toBe(`${SITE_ORIGIN}/ideas/${page.slug}`);

      const graph = (seo.jsonLd['@graph'] ?? []) as Array<Record<string, unknown>>;
      const collection = graph.find((n) => n['@type'] === 'CollectionPage');
      const breadcrumbs = graph.find((n) => n['@type'] === 'BreadcrumbList') as
        | { itemListElement?: Array<{ name: string }> }
        | undefined;
      const faq = graph.find((n) => n['@type'] === 'FAQPage');
      expect(collection).toBeDefined();
      expect((breadcrumbs?.itemListElement ?? []).length).toBe(4);
      expect(faq).toBeDefined();

      for (const item of deduped) {
        expect(seo.noscriptHtml).toContain(item.domain);
      }
    }

    expect(resolveRouteSeo('/ideas/does-not-exist', SITE_ORIGIN).statusCode).toBe(404);
  });

  it('keeps exactly one JSON-LD script and zero data: image URLs across all indexable routes', () => {
    const templateWithHardcodedLd = MIN_TEMPLATE.replace(
      '</head>',
      `    <script type="application/ld+json">{"@context":"https://schema.org","@type":"FAQPage"}</script>\n  </head>`,
    );

    const allRoutes = [
      ...CORE_PAGE_SEO.map((p) => p.path),
      ...NICHE_PRESETS.map((p) => p.path),
      ...SEO_IDEA_PAGES.map((p) => `/ideas/${p.slug}`),
      ...DOMAIN_ARTICLES.map((a) => `/articles/${a.slug}`),
    ];

    for (const route of new Set(allRoutes)) {
      const { html, statusCode } = injectRouteSeoHtml(templateWithHardcodedLd, route, SITE_ORIGIN);
      expect(statusCode).toBe(200);
      const ldMatches = html.match(/<script[^>]*type="application\/ld\+json"[^>]*>/gi) ?? [];
      expect(ldMatches.length).toBe(1);
      expect(html).not.toContain(`${SITE_ORIGIN}/data:`);
    }

    const sitemap = generateSitemapXml(SITE_ORIGIN);
    expect(sitemap).not.toContain('data:image/');
    const rss = generateRssXml(SITE_ORIGIN);
    expect(rss).not.toContain('data:image/');
  });
});

