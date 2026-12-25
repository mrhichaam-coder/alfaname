import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { DOMAIN_ARTICLES, type DomainArticle } from '../src/data/domainArticles.ts';

const QUEUE_FILE_PATH = path.resolve(process.cwd(), 'data', 'articleQueue.json');
const PUBLISHED_FILE_PATH = path.resolve(process.cwd(), 'data', 'publishedArticles.json');

export interface QueueTopic {
  id: string;
  keyword: string;
  category: DomainArticle['category'];
  status: 'pending' | 'published' | 'failed';
  publishedSlug?: string;
  publishedAt?: string;
}

const DEFAULT_TOPICS: Omit<QueueTopic, 'id' | 'status'>[] = [
  { keyword: 'AI domain name valuation trends for 2027', category: 'Valuation' },
  { keyword: 'How to pitch end-user domain buyers via cold email', category: 'Strategy' },
  { keyword: 'Top-level domain comparison: .ai vs .io vs .com for SaaS startups', category: 'Extensions' },
  { keyword: 'Local SEO ranking factors for exact-match geo domain names', category: 'Local SEO' },
  { keyword: 'Protecting your startup trademark across secondary domain markets', category: 'Branding' },
  { keyword: 'RDAP vs WHOIS protocol: what domain investors need to know', category: 'Technical' },
  { keyword: 'High-value domain sales analysis: record 7-figure portfolio exits', category: 'Sales Reports' },
  { keyword: 'Building brandable coined domain names using CVCV syllables', category: 'Branding' },
  { keyword: 'Google News domain drop catching strategies and backlink authority', category: 'Google News' },
  { keyword: 'Evaluating domain liquidity and holding period returns', category: 'Valuation' },
  { keyword: 'Securing defensive domain portfolios for multi-product tech brands', category: 'Strategy' },
  { keyword: 'Optimizing domain portfolio management with automated API tracking', category: 'Technical' },
];

function ensureDataDir(): void {
  const dir = path.dirname(QUEUE_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getArticleQueue(): QueueTopic[] {
  ensureDataDir();
  try {
    if (fs.existsSync(QUEUE_FILE_PATH)) {
      const raw = fs.readFileSync(QUEUE_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to default
  }

  const initial: QueueTopic[] = DEFAULT_TOPICS.map((t, idx) => ({
    id: `topic_${idx + 1}_${crypto.randomBytes(3).toString('hex')}`,
    keyword: t.keyword,
    category: t.category,
    status: 'pending',
  }));
  saveArticleQueue(initial);
  return initial;
}

export function saveArticleQueue(queue: QueueTopic[]): void {
  ensureDataDir();
  fs.writeFileSync(QUEUE_FILE_PATH, JSON.stringify(queue, null, 2), 'utf-8');
}

export function getPublishedArticles(): DomainArticle[] {
  ensureDataDir();
  try {
    if (fs.existsSync(PUBLISHED_FILE_PATH)) {
      const raw = fs.readFileSync(PUBLISHED_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to empty
  }
  return [];
}

export function savePublishedArticles(articles: DomainArticle[]): void {
  ensureDataDir();
  fs.writeFileSync(PUBLISHED_FILE_PATH, JSON.stringify(articles, null, 2), 'utf-8');
}

export function getAllDynamicArticles(): DomainArticle[] {
  const dyn = getPublishedArticles();
  const existingSlugs = new Set(DOMAIN_ARTICLES.map((a) => a.slug));
  const uniqueDyn = dyn.filter((d) => !existingSlugs.has(d.slug));
  return [...uniqueDyn, ...DOMAIN_ARTICLES];
}

// Generate Header Image (using reliable professional SVG data URI or Cloudflare Workers AI if configured)
async function generateHeaderImage(title: string, category: string): Promise<{ url: string; alt: string }> {
  // Create a stunning 16:9 programmatic SVG cover banner tailored to the article title & category
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeCategory = category.toUpperCase();

  const svg = `
<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0a0a0a"/>
      <stop offset="0.5" stop-color="#141414"/>
      <stop offset="1" stop-color="#1f1f1f"/>
    </linearGradient>
    <linearGradient id="neonGrad" x1="100" y1="100" x2="1100" y2="530" gradientUnits="userSpaceOnUse">
      <stop stop-color="#E3FF00" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#809900" stop-opacity="0.4"/>
    </linearGradient>
    <radialGradient id="glow" cx="200" cy="150" r="400" gradientUnits="userSpaceOnUse">
      <stop stop-color="#E3FF00" stop-opacity="0.18"/>
      <stop offset="1" stop-color="#0a0a0a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bgGrad)"/>
  <circle cx="200" cy="150" r="400" fill="url(#glow)"/>
  <path d="M0 520L1200 480" stroke="url(#neonGrad)" stroke-width="2" stroke-opacity="0.3"/>
  <path d="M0 550L1200 510" stroke="url(#neonGrad)" stroke-width="1.5" stroke-opacity="0.15"/>
  <g transform="translate(80, 100)">
    <rect x="0" y="0" width="160" height="40" rx="8" fill="#E3FF00"/>
    <text x="80" y="25" font-family="system-ui, sans-serif" font-weight="800" font-size="14" fill="#000000" text-anchor="middle" letter-spacing="1.5">${safeCategory}</text>
  </g>
  <text x="80" y="230" font-family="system-ui, sans-serif" font-weight="800" font-size="48" fill="#FFFFFF" width="1040" style="line-height: 1.2;">
    <tspan x="80" dy="0">${safeTitle.slice(0, 48)}</tspan>
    ${safeTitle.length > 48 ? `<tspan x="80" dy="62">${safeTitle.slice(48, 96)}</tspan>` : ''}
  </text>
  <g transform="translate(80, 520)">
    <circle cx="20" cy="20" r="20" fill="#E3FF00"/>
    <text x="20" y="26" font-family="system-ui, sans-serif" font-weight="bold" font-size="18" fill="#000000" text-anchor="middle">Α</text>
    <text x="56" y="26" font-family="system-ui, sans-serif" font-weight="600" font-size="16" fill="#A3A3A3">Alfa Name AI Intelligence</text>
  </g>
</svg>`.trim();

  const base64Svg = Buffer.from(svg).toString('base64');
  return {
    url: `data:image/svg+xml;base64,${base64Svg}`,
    alt: title,
  };
}

// OAuth 1.0a Signer for X (Twitter) API v2
function getXOAuthHeader(
  method: string,
  url: string,
  params: Record<string, string>,
  consumerKey: string,
  consumerSecret: string,
  accessToken: string,
  accessSecret: string,
): string {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: consumerKey,
    oauth_nonce: crypto.randomBytes(16).toString('hex'),
    oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: accessToken,
    oauth_version: '1.0',
    ...params,
  };

  const sortedKeys = Object.keys(oauthParams).sort();
  const parameterString = sortedKeys
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(oauthParams[k])}`)
    .join('&');

  const baseString = `${method.toUpperCase()}&${encodeURIComponent(url)}&${encodeURIComponent(parameterString)}`;
  const signingKey = `${encodeURIComponent(consumerSecret)}&${encodeURIComponent(accessSecret)}`;
  const signature = crypto.createHmac('sha1', signingKey).update(baseString).digest('base64');

  oauthParams['oauth_signature'] = signature;

  return (
    'OAuth ' +
    Object.keys(oauthParams)
      .sort()
      .map((k) => `${encodeURIComponent(k)}="${encodeURIComponent(oauthParams[k])}"`)
      .join(', ')
  );
}

async function postToX(text: string): Promise<boolean> {
  const apiKey = process.env.X_API_KEY?.trim();
  const apiSecret = process.env.X_API_SECRET?.trim();
  const accessToken = process.env.X_ACCESS_TOKEN?.trim();
  const accessSecret = process.env.X_ACCESS_SECRET?.trim();

  if (!apiKey || !apiSecret || !accessToken || !accessSecret) {
    console.log('[Content Pipeline] X credentials not configured. Skipping automated tweet.');
    return false;
  }

  const endpoint = 'https://api.x.com/2/tweets';
  const body = { text };
  const authHeader = getXOAuthHeader('POST', endpoint, {}, apiKey, apiSecret, accessToken, accessSecret);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[Content Pipeline] X API error (${res.status}): ${errText}`);
      return false;
    }

    console.log('[Content Pipeline] Successfully posted article update to X (Twitter).');
    return true;
  } catch (err) {
    console.error('[Content Pipeline] Failed to post to X:', err);
    return false;
  }
}

export async function runPublishPipeline(): Promise<{ success: boolean; article?: DomainArticle; message: string }> {
  const queue = getArticleQueue();
  const nextTopic = queue.find((t) => t.status === 'pending');

  if (!nextTopic) {
    return { success: false, message: 'Article queue is fully published! All topics exhausted.' };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return { success: false, message: 'GEMINI_API_KEY is not configured.' };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' }, timeout: 45000 },
  });

  const prompt = `Write an authoritative, highly comprehensive SEO article for domain investors, startup founders, and brand builders on the topic/keyword: "${nextTopic.keyword}".
Category: "${nextTopic.category}".
Provide output in valid JSON matching this schema:
{
  "title": "Compelling SEO title including primary keyword",
  "slug": "url-friendly-slug-with-hyphens",
  "primaryKeyword": "${nextTopic.keyword}",
  "longTailKeywords": ["3 to 5 related long-tail keywords"],
  "excerpt": "A concise 2-sentence summary hook.",
  "metaTitle": "SEO title under 60 chars",
  "metaDescription": "Engaging meta description under 155 chars",
  "readTime": "6 min read",
  "keyTakeaways": ["3 distinct bullet point takeaways"],
  "xSharePost": "Short engaging tweet text announcing the article with 2 hashtags and link placeholder.",
  "sections": [
    {
      "heading": "H2 Heading",
      "paragraphs": ["Paragraph 1", "Paragraph 2"]
    }
  ],
  "faq": [
    { "question": "Relevant question?", "answer": "Detailed answer." }
  ],
  "ctaLabel": "Start Generating Domains",
  "ctaTarget": "home"
}
Ensure the content is deeply informative, structured with clear H2 headings and paragraphs, and contains zero markdown outside the JSON object.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: prompt,
      system_instruction: 'You are an expert domain name investor, SEO strategist, and tech journalist.',
      generation_config: { thinking_level: 'low' },
      response_format: { type: 'text', mime_type: 'application/json' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      throw new Error('Gemini returned empty text for article generation.');
    }

    const cleanedJson = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const parsed = JSON.parse(cleanedJson);

    const slug = (parsed.slug || nextTopic.keyword.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/^-|-$/g, '');
    const headerImg = await generateHeaderImage(parsed.title || nextTopic.keyword, nextTopic.category);

    const newArticle: DomainArticle = {
      slug,
      title: parsed.title || nextTopic.keyword,
      category: nextTopic.category,
      readTime: parsed.readTime || '6 min read',
      publishedAt: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      isoDate: new Date().toISOString().split('T')[0],
      primaryKeyword: parsed.primaryKeyword || nextTopic.keyword,
      longTailKeywords: Array.isArray(parsed.longTailKeywords) ? parsed.longTailKeywords : [],
      excerpt: parsed.excerpt || '',
      metaTitle: parsed.metaTitle || parsed.title,
      metaDescription: parsed.metaDescription || parsed.excerpt,
      xSharePost: parsed.xSharePost || `New guide: ${parsed.title}`,
      featuredImage: headerImg.url,
      featuredImageAlt: headerImg.alt,
      keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways : [],
      sections: Array.isArray(parsed.sections) ? parsed.sections : [],
      faq: Array.isArray(parsed.faq) ? parsed.faq : [],
      ctaLabel: parsed.ctaLabel || 'Start Generating Domains',
      ctaTarget: 'home',
    };

    // Save to published store
    const published = getPublishedArticles();
    const deduped = published.filter((a) => a.slug !== slug);
    savePublishedArticles([newArticle, ...deduped]);

    // Mark queue item as published
    const updatedQueue = queue.map((t) =>
      t.id === nextTopic.id
        ? { ...t, status: 'published' as const, publishedSlug: slug, publishedAt: new Date().toISOString() }
        : t,
    );
    saveArticleQueue(updatedQueue);

    // Auto-share to X
    const liveUrl = `https://alfaname.com/articles/${slug}`;
    const tweetText = `${newArticle.xSharePost ?? newArticle.title}\n\nRead more: ${liveUrl}\n#DomainNames #SEO #Startups`;
    await postToX(tweetText);

    return { success: true, article: newArticle, message: `Successfully published article: "${newArticle.title}"` };
  } catch (err) {
    console.error('[Content Pipeline Error]', err);
    // Mark failed or leave pending for retry
    return { success: false, message: err instanceof Error ? err.message : 'Unknown pipeline error' };
  }
}
