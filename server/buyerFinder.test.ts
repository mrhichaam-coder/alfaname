import { describe, expect, it } from 'vitest';
import {
  computeWeightedBuyerScore,
  deriveBuyerTier,
  extractDomainKeywords,
  FindBuyersRequestSchema,
  sanitizeExternalUrl,
} from '../shared/buyerFinderTypes.ts';
import {
  extractCitationSources,
  normalizeBuyerResponse,
  runOutboundBuyerResearch,
} from './buyerFinder.ts';
import type { GoogleGenAI } from '@google/genai';

const mockBuyerPayload = (company: string, currentDomain: string) => ({
  executiveSummary: `${company} is a strong match.`,
  buyers: [
    {
      companyName: company,
      currentDomain,
      usesName: { score: 85, matchType: 'Exact Match (Other TLD)', summary: 'Uses exact name.' },
      affordability: { score: 75, level: 'High', summary: 'Funded.' },
      leadership: { score: 70, summary: 'CEO public.' },
    },
  ],
});

const unusedGeminiClient = () => ({}) as GoogleGenAI;

describe('Find a Buyer scoring and normalization', () => {
  it('computes deterministic weighted buyer scores (40/35/25)', () => {
    expect(computeWeightedBuyerScore(100, 100, 100)).toBe(100);
    expect(computeWeightedBuyerScore(80, 60, 40)).toBe(63);
    expect(deriveBuyerTier(85)).toBe('Prime Upgrade');
    expect(deriveBuyerTier(70)).toBe('Strong Fit');
    expect(deriveBuyerTier(50)).toBe('Moderate Fit');
    expect(deriveBuyerTier(30)).toBe('Speculative');
  });

  it('sanitizes external URLs and rejects javascript: URLs', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeExternalUrl('https://example.io/about')).toBe('https://example.io/about');
    expect(sanitizeExternalUrl('example.co')).toBe('https://example.co/');
  });

  it('extracts keywords from compound, CamelCase, and hyphenated domain names', () => {
    expect(extractDomainKeywords('ColdRealty.com')).toEqual(['cold', 'realty']);
    expect(extractDomainKeywords('coldrealty.com')).toEqual(['cold', 'realty']);
    expect(extractDomainKeywords('cold-realty.io')).toEqual(['cold', 'realty']);
    expect(extractDomainKeywords('liteearn.com')).toEqual(['lite', 'earn']);
    expect(extractDomainKeywords('scantoon.com')).toEqual(['scan', 'toon']);
    expect(extractDomainKeywords('mousehost.com')).toEqual(['mouse', 'host']);
    expect(extractDomainKeywords('quickpayhub.com')).toEqual(['quick', 'pay', 'hub']);
  });

  it('penalizes zero-keyword buyers and prioritizes full keyword matches', () => {
    const out = normalizeBuyerResponse(
      {
        buyers: [
          {
            companyName: 'Totally Unrelated Co',
            currentDomain: 'unrelated.com',
            industry: 'Bakery',
            usesName: { score: 95, summary: 'No overlap at all.' },
            affordability: { score: 80, level: 'High' },
            leadership: { score: 80 },
          },
          {
            companyName: 'Cold Realty Group',
            currentDomain: 'coldrealtygroup.com',
            industry: 'Real Estate',
            usesName: { score: 78, summary: 'Uses cold and realty in its brand.' },
            affordability: { score: 80, level: 'High' },
            leadership: { score: 80 },
          },
        ],
      },
      'coldrealty.com',
      [],
      6,
      { keywords: ['cold', 'realty'] },
    );

    expect(out.keywords).toEqual(['cold', 'realty']);
    expect(out.buyers[0].companyName).toBe('Cold Realty Group');
    expect(out.buyers[0].usesName.matchedKeywords).toEqual(['cold', 'realty']);
    expect(out.buyers[0].usesName.score).toBeGreaterThanOrEqual(85);
    expect(out.buyers[1].companyName).toBe('Totally Unrelated Co');
    expect(out.buyers[1].usesName.matchedKeywords).toEqual([]);
    expect(out.buyers[1].usesName.score).toBeLessThanOrEqual(35);
  });

  it('ranks buyers descending by overall score and assigns ranks 1..N', () => {
    const out = normalizeBuyerResponse(
      {
        executiveSummary: 'Two real prospects found.',
        buyers: [
          {
            companyName: 'Lower Fit Corp',
            currentDomain: 'lowerfit.co',
            usesName: { score: 40, matchType: 'Keyword / Category User', summary: 'Uses keyword.' },
            affordability: { score: 50, level: 'Medium', summary: 'SMB.' },
            leadership: { score: 45, summary: 'Public founder.' },
          },
          {
            companyName: 'Top Fit Inc',
            currentDomain: 'topfit.io',
            usesName: { score: 95, matchType: 'Exact Match (Other TLD)', summary: 'Exact .io.' },
            affordability: { score: 90, level: 'High', summary: 'Series B.' },
            leadership: {
              score: 80,
              summary: 'CEO listed.',
              decisionMakers: [{ name: 'Jane Doe', role: 'CEO', profileUrl: 'https://linkedin.com/in/janedoe' }],
            },
          },
          {
            companyName: 'Target Self',
            currentDomain: 'topfit.com',
            usesName: { score: 100 },
          },
        ],
      },
      'topfit.com',
      [{ title: 'Top Fit', url: 'https://topfit.io' }],
      6,
    );

    expect(out.buyers).toHaveLength(2);
    expect(out.buyers[0].rank).toBe(1);
    expect(out.buyers[0].companyName).toBe('Top Fit Inc');
    expect(out.buyers[0].overallScore).toBe(90);
    expect(out.buyers[0].tier).toBe('Prime Upgrade');
    expect(out.buyers[1].rank).toBe(2);
    expect(out.buyers[1].companyName).toBe('Lower Fit Corp');
    expect(out.grounded).toBe(true);
    expect(out.providerUsed).toBe('gemini');
    expect(out.fallbackUsed).toBe(false);
  });

  it('extracts Google Search sources from both google_search_result and url_citation steps', () => {
    const sources = extractCitationSources({
      steps: [
        {
          type: 'google_search_result',
          result: [{ title: 'Coldwell Banker', url: 'https://www.coldwellbanker.com/' }],
        },
        {
          type: 'model_output',
          content: [
            {
              type: 'text',
              annotations: [
                { type: 'url_citation', title: 'Example Realty', url: 'https://examplerealty.io' },
              ],
            },
          ],
        },
      ],
    });
    expect(sources).toEqual([
      { title: 'Coldwell Banker', url: 'https://www.coldwellbanker.com/' },
      { title: 'Example Realty', url: 'https://examplerealty.io/' },
    ]);
  });
});

describe('Find a Buyer Google Search-only enforcement', () => {
  it('invokes Gemini interactions with google_search tool and disables SDK retry stall', async () => {
    const recordedTools: unknown[] = [];
    const recordedOptions: unknown[] = [];
    const fakeClient = {
      interactions: {
        create: async (opts: Record<string, unknown>, reqOpts?: Record<string, unknown>) => {
          recordedTools.push(opts.tools);
          recordedOptions.push(reqOpts);
          return {
            output_text: JSON.stringify(mockBuyerPayload('Top Fit Search', 'topfit.io')),
            steps: [
              {
                type: 'google_search_result',
                result: [{ title: 'Top Fit Search', url: 'https://topfit.io/' }],
              },
            ],
          };
        },
      },
    } as unknown as GoogleGenAI;

    const out = await runOutboundBuyerResearch({
      getGeminiClient: () => fakeClient,
      domain: 'topfit.com',
      maxResults: 6,
      geminiConfiguredOverride: true,
    });

    expect(recordedTools).toEqual([[{ type: 'google_search' }]]);
    expect(recordedOptions[0]).toMatchObject({
      retries: { strategy: 'none' },
      timeout_ms: 22000,
    });
    expect(out.providerUsed).toBe('gemini');
    expect(out.fallbackUsed).toBe(false);
    expect(out.grounded).toBe(true);
    expect(out.sources[0]?.url).toBe('https://topfit.io/');
    expect(out.buyers[0].companyName).toBe('Top Fit Search');
  });

  it('falls back cleanly to Google Search/News/Suggest context when google_search grounding hits 429 quota', async () => {
    let calls = 0;
    const fakeClient = {
      interactions: {
        create: async (opts: Record<string, unknown>) => {
          calls += 1;
          if (Array.isArray(opts.tools) && opts.tools.length > 0) {
            const err = new Error('429 You exceeded your current quota') as Error & {
              statusCode?: number;
            };
            err.statusCode = 429;
            throw err;
          }
          return {
            output_text: JSON.stringify(mockBuyerPayload('Coldwell Banker Realty', 'coldwellbanker.com')),
          };
        },
      },
    } as unknown as GoogleGenAI;

    const out = await runOutboundBuyerResearch({
      getGeminiClient: () => fakeClient,
      domain: 'coldrealty.com',
      maxResults: 6,
      geminiConfiguredOverride: true,
      gatherGoogleContextOverride: async () => ({
        searchHits: [
          {
            title: 'Coldwell Banker Realty Growth Report',
            url: 'https://news.google.com/rss/articles/example',
            sourceLabel: 'Inman',
          },
        ],
        suggestions: ['coldwell realty'],
        liveTldHits: [{ domain: 'coldrealty.co', url: 'https://coldrealty.co/', pageTitle: 'Cold Realty' }],
        sources: [
          { title: 'Coldwell Banker Realty Growth Report (Inman)', url: 'https://news.google.com/rss/articles/example' },
        ],
      }),
    });

    expect(calls).toBe(2);
    expect(out.grounded).toBe(true);
    expect(out.sources).toHaveLength(1);
    expect(out.buyers[0].companyName).toBe('Coldwell Banker Realty');
  });

  it('rejects non-Google-Search provider choices at request validation', () => {
    const parsed = FindBuyersRequestSchema.safeParse({
      domain: 'coldrealty.com',
      provider: 'cloudflare',
    });
    expect(parsed.success).toBe(false);
  });

  it('fails cleanly with 503 instead of using ungrounded fallbacks when GEMINI_API_KEY is missing', async () => {
    await expect(
      runOutboundBuyerResearch({
        getGeminiClient: unusedGeminiClient,
        domain: 'topfit.com',
        maxResults: 6,
        geminiConfiguredOverride: false,
      }),
    ).rejects.toMatchObject({
      statusCode: 503,
    });
  });
});
