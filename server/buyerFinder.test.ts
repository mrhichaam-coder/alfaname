import { describe, expect, it } from 'vitest';
import {
  computeWeightedBuyerScore,
  deriveBuyerTier,
  extractDomainKeywords,
  sanitizeExternalUrl,
} from '../shared/buyerFinderTypes.ts';
import { normalizeBuyerResponse, runOutboundBuyerResearch } from './buyerFinder.ts';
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
});

describe('Find a Buyer API switching', () => {
  it('switches automatically from Gemini to Cloudflare AI on 429 rate limit', async () => {
    const out = await runOutboundBuyerResearch({
      getGeminiClient: unusedGeminiClient,
      domain: 'topfit.com',
      maxResults: 6,
      provider: 'auto',
      geminiConfiguredOverride: true,
      cloudflareConfiguredOverride: true,
      runGeminiOverride: async () => {
        const err = new Error('Too many requests') as Error & { status?: number };
        err.status = 429;
        throw err;
      },
      runCloudflareOverride: async () =>
        normalizeBuyerResponse(mockBuyerPayload('Top Fit CF', 'topfit.co'), 'topfit.com', [], 6, {
          providerUsed: 'cloudflare',
        }),
    });

    expect(out.providerUsed).toBe('cloudflare');
    expect(out.fallbackUsed).toBe(true);
    expect(out.fallbackReason).toContain('Gemini');
    expect(out.fallbackReason).toContain('rate limit reached');
    expect(out.grounded).toBe(false);
    expect(out.buyers[0].companyName).toBe('Top Fit CF');
  });

  it('switches from Cloudflare AI to Gemini when Cloudflare fails', async () => {
    const out = await runOutboundBuyerResearch({
      getGeminiClient: unusedGeminiClient,
      domain: 'topfit.com',
      maxResults: 6,
      provider: 'cloudflare',
      geminiConfiguredOverride: true,
      cloudflareConfiguredOverride: true,
      runCloudflareOverride: async () => {
        throw new Error('upstream error');
      },
      runGeminiOverride: async () =>
        normalizeBuyerResponse(
          mockBuyerPayload('Top Fit Gemini', 'topfit.io'),
          'topfit.com',
          [{ title: 'Top Fit', url: 'https://topfit.io' }],
          6,
          { providerUsed: 'gemini' },
        ),
    });

    expect(out.providerUsed).toBe('gemini');
    expect(out.fallbackUsed).toBe(true);
    expect(out.fallbackReason).toContain('Cloudflare AI');
    expect(out.grounded).toBe(true);
  });

  it('skips an unconfigured primary provider directly and reports fallback reason', async () => {
    let geminiCalled = false;
    const out = await runOutboundBuyerResearch({
      getGeminiClient: unusedGeminiClient,
      domain: 'topfit.com',
      maxResults: 6,
      provider: 'auto',
      geminiConfiguredOverride: false,
      cloudflareConfiguredOverride: true,
      runGeminiOverride: async () => {
        geminiCalled = true;
        throw new Error('should not be called');
      },
      runCloudflareOverride: async () =>
        normalizeBuyerResponse(mockBuyerPayload('Direct CF', 'topfit.net'), 'topfit.com', [], 6, {
          providerUsed: 'cloudflare',
        }),
    });

    expect(geminiCalled).toBe(false);
    expect(out.providerUsed).toBe('cloudflare');
    expect(out.fallbackUsed).toBe(true);
    expect(out.fallbackReason).toContain('not configured');
  });
});
