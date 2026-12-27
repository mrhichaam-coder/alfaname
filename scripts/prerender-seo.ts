import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CORE_PAGE_SEO,
  generateRobotsTxt,
  generateRssXml,
  generateSitemapXml,
  injectRouteSeoHtml,
  SITE_ORIGIN,
} from '../shared/seoMetadata.ts';
import { DOMAIN_ARTICLES } from '../src/data/domainArticles.ts';
import { getSeoIdeasStaticParams } from '../src/data/seoIdeas.ts';
import { NICHE_PRESETS } from '../src/data/seoPresets.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  throw new Error(`Missing build output at ${templatePath}. Run "vite build" first.`);
}

const templateHtml = fs.readFileSync(templatePath, 'utf-8');

const routes: string[] = [
  ...CORE_PAGE_SEO.map((p) => p.path),
  ...NICHE_PRESETS.map((p) => `/niche/${p.slug}`),
  ...getSeoIdeasStaticParams().map((p) => `/ideas/${p.slug}`),
  ...DOMAIN_ARTICLES.map((a) => `/articles/${a.slug}`),
];

const uniqueRoutes = Array.from(new Set(routes));

for (const routePath of uniqueRoutes) {
  const { html } = injectRouteSeoHtml(templateHtml, routePath, SITE_ORIGIN);
  if (routePath === '/') {
    fs.writeFileSync(templatePath, html, 'utf-8');
    // Also write a clean flat file? No, Vercel serves index.html for '/' directly.
  } else {
    const cleanRel = routePath.replace(/^\/+/, '');
    const outDir = path.join(distDir, cleanRel);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf-8');
  }
}

// Write a noindex 404.html for unmatched static routes
const notFound = injectRouteSeoHtml(templateHtml, '/__not-found__', SITE_ORIGIN);
fs.writeFileSync(path.join(distDir, '404.html'), notFound.html, 'utf-8');

// Sync robots.txt, sitemap.xml, and rss.xml into both dist/ and public/
const robotsTxt = generateRobotsTxt(SITE_ORIGIN);
const sitemapXml = generateSitemapXml(SITE_ORIGIN);
const rssXml = generateRssXml(SITE_ORIGIN);
fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf-8');
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
fs.writeFileSync(path.join(distDir, 'rss.xml'), rssXml, 'utf-8');
fs.writeFileSync(path.join(distDir, 'feed.xml'), rssXml, 'utf-8');
fs.writeFileSync(path.join(rootDir, 'public', 'robots.txt'), robotsTxt, 'utf-8');
fs.writeFileSync(path.join(rootDir, 'public', 'sitemap.xml'), sitemapXml, 'utf-8');
fs.writeFileSync(path.join(rootDir, 'public', 'rss.xml'), rssXml, 'utf-8');
fs.writeFileSync(path.join(rootDir, 'public', 'feed.xml'), rssXml, 'utf-8');

console.log(
  `Prerendered SEO HTML for ${uniqueRoutes.length} routes + 404.html, robots.txt, sitemap.xml, and rss.xml.`,
);
