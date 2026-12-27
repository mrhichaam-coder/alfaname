import { describe, expect, it } from 'vitest';
import {
  detectDomainNiche,
  extractAppraisalKeywords,
  segmentDomainRoot,
} from './domainKeywords';
import {
  computeMarketBenchmark,
  findComparableSales,
  parseNameBioCsv,
  REPORTED_DOMAIN_SALES,
} from './comparableSales';
import { computeMarketCalibratedAppraisal } from './domainAppraisal';
import type { RetailStatsResponse, TldStatsResponse } from './namebioTypes';

function makeRetailStats(
  keyword: string,
  overrides: Partial<RetailStatsResponse['data']> = {},
): RetailStatsResponse {
  const zero = { sale_count: 0, price_sum: 0, price_avg: 0, price_max: 0, price_stddev: 0 };
  return {
    keyword,
    data: {
      exact: zero,
      start: zero,
      end: zero,
      middle: zero,
      ...overrides,
    },
  };
}

function makeTldStats(
  extension: string,
  retailAvg: number,
  retailCount: number,
  wholesaleAvg = 320,
  wholesaleCount = 1200,
  sales1y = 14000,
): TldStatsResponse {
  return {
    extension,
    data: {
      all: { sale_count: retailCount + wholesaleCount, price_sum: 0, price_avg: 0, price_max: 0, price_stddev: 0 },
      all_retail: {
        sale_count: retailCount,
        price_sum: retailAvg * retailCount,
        price_avg: retailAvg,
        price_max: retailAvg * 20,
        price_stddev: retailAvg * 1.2,
      },
      all_wholesale: {
        sale_count: wholesaleCount,
        price_sum: wholesaleAvg * wholesaleCount,
        price_avg: wholesaleAvg,
        price_max: wholesaleAvg * 15,
        price_stddev: wholesaleAvg,
      },
      '1y': { sale_count: sales1y, price_sum: 0, price_avg: retailAvg, price_max: 0, price_stddev: 0 },
    },
  };
}

describe('domainKeywords segmentation & niche detection', () => {
  it('segments compound domains into real NameBio-searchable keywords', () => {
    expect(segmentDomainRoot('openclub')).toEqual(['open', 'club']);
    expect(segmentDomainRoot('aquarianhealth')).toEqual(['aquarian', 'health']);
    expect(segmentDomainRoot('austinplumber')).toEqual(['austin', 'plumber']);
    expect(segmentDomainRoot('sportpay')).toEqual(['sport', 'pay']);

    const clubInfo = extractAppraisalKeywords('OpenClub.com');
    expect(clubInfo.keywords).toContain('club');
    expect(clubInfo.keywords).toContain('open');
    expect(clubInfo.keywords).toContain('openclub');
  });

  it('detects realistic commercial niches for domains', () => {
    expect(detectDomainNiche('OpenClub.com').niche).toBe('Community & Events');
    expect(detectDomainNiche('AquarianHealth.com').niche).toBe('Health & Wellness');
    expect(detectDomainNiche('AustinPlumber.com').niche).toBe('Local Service / Geo');
    expect(detectDomainNiche('SportPay.com').niche).toBe('Finance & Fintech');
    expect(detectDomainNiche('Corral.ai').niche).toBe('AI & Data');
    expect(detectDomainNiche('5308.com').niche).toBe('Numeric');
  });
});

describe('comparableSales niche enrichment', () => {
  it('includes the Dec 2026 verified mid-market sales report', () => {
    expect(REPORTED_DOMAIN_SALES.length).toBeGreaterThanOrEqual(40);
    expect(REPORTED_DOMAIN_SALES.some((s) => s.domain === 'openclub.com' && s.price === 19800)).toBe(true);
    expect(REPORTED_DOMAIN_SALES.some((s) => s.domain === 'revalued.com' && s.price === 16888)).toBe(true);
    expect(REPORTED_DOMAIN_SALES.some((s) => s.domain === 'aquarianhealth.com' && s.price === 8888)).toBe(true);
    expect(REPORTED_DOMAIN_SALES.some((s) => s.domain === 'voucher.plus' && s.price === 7999)).toBe(true);
  });

  it('matches niche and shared-keyword comparables for new domains', () => {
    const matches = findComparableSales('VitalHealth.com');
    expect(matches.some((m) => m.domain === 'aquarianhealth.com')).toBe(true);
    expect(matches.some((m) => m.matchReason.toLowerCase().includes('health'))).toBe(true);

    const payMatches = findComparableSales('QuickPay.com');
    expect(payMatches.some((m) => m.domain === 'sportpay.com')).toBe(true);

    const bench = computeMarketBenchmark(matches);
    expect(bench).not.toBeNull();
    expect(bench!.nicheMatchCount).toBeGreaterThanOrEqual(1);
  });
});

describe('computeMarketCalibratedAppraisal (non-AI)', () => {
  it('anchors exact reported sales accurately with High confidence', () => {
    const res = computeMarketCalibratedAppraisal('OpenClub.com');
    expect(res.valuationBreakdown.exactSalePrice).toBe(19800);
    expect(res.valuationBreakdown.confidenceLevel).toBe('High');
    expect(res.valuationBreakdown.detectedNiche).toBe('Community & Events');
    expect(res.appraisal.estimatedValueMid).toBeGreaterThanOrEqual(10000);
    expect(res.appraisal.estimatedValueMid).toBeLessThanOrEqual(25000);
    expect(res.valuationBreakdown.wholesaleFloor).toBeLessThanOrEqual(res.appraisal.estimatedValueLow);
    expect(res.appraisal.estimatedValueLow).toBeLessThanOrEqual(res.appraisal.estimatedValueMid);
    expect(res.appraisal.estimatedValueMid).toBeLessThanOrEqual(res.appraisal.estimatedValueHigh);
  });

  it('incorporates user-imported NameBio CSV comps directly into the estimate', () => {
    const csv = parseNameBioCsv([
      'Domain,Price,Date,Venue',
      'brightclub.com,14500,2026-12-01,Afternic',
      'memberclub.com,16200,2026-11-28,Sedo',
      'socialclubpro.com,11800,2026-11-15,GoDaddy',
    ].join('\n')).sales;

    const withoutCsv = computeMarketCalibratedAppraisal('PrimeClub.com');
    const withCsv = computeMarketCalibratedAppraisal('PrimeClub.com', { customSales: csv });

    expect(withCsv.valuationBreakdown.sourcesUsed).toContain('namebio-csv');
    expect(withCsv.appraisal.estimatedValueMid).not.toBe(withoutCsv.appraisal.estimatedValueMid);
    expect(withCsv.valuationBreakdown.compCount).toBeGreaterThanOrEqual(3);
  });

  it('calibrates valuation using live NameBio keyword retailstats', () => {
    const strongKeywordStats = makeRetailStats('club', {
      exact: { sale_count: 15, price_sum: 750000, price_avg: 50000, price_max: 500000, price_stddev: 12000 },
      start: { sale_count: 220, price_sum: 1430000, price_avg: 6500, price_max: 85000, price_stddev: 4200 },
      end: { sale_count: 340, price_sum: 2652000, price_avg: 7800, price_max: 95000, price_stddev: 5100 },
      middle: { sale_count: 90, price_sum: 360000, price_avg: 4000, price_max: 45000, price_stddev: 3200 },
    });

    const weakKeywordStats = makeRetailStats('club', {
      exact: { sale_count: 4, price_sum: 3200, price_avg: 800, price_max: 1200, price_stddev: 250 },
      start: { sale_count: 45, price_sum: 27000, price_avg: 600, price_max: 2400, price_stddev: 300 },
      end: { sale_count: 55, price_sum: 33000, price_avg: 600, price_max: 2500, price_stddev: 310 },
    });

    const strong = computeMarketCalibratedAppraisal('NovaClub.com', {
      retailStatsByKeyword: { club: strongKeywordStats },
    });
    const weak = computeMarketCalibratedAppraisal('NovaClub.com', {
      retailStatsByKeyword: { club: weakKeywordStats },
    });

    expect(strong.valuationBreakdown.namebioKeywordUsed).toBe('club');
    expect(strong.valuationBreakdown.sourcesUsed).toContain('namebio-keyword');
    expect(strong.appraisal.estimatedValueMid).toBeGreaterThan(weak.appraisal.estimatedValueMid);
    expect(strong.appraisal.valuationSummary).toContain('Market data records');
  });

  it('dynamically adjusts extension multiplier from NameBio TLDStats vs .com', () => {
    const comStats = makeTldStats('.com', 2800, 120000, 480, 90000, 65000);
    const strongAiStats = makeTldStats('.ai', 2200, 2200, 390, 420, 4100);
    const weakXyzStats = makeTldStats('.xyz', 280, 1800, 45, 500, 3200);

    const aiRes = computeMarketCalibratedAppraisal('NovaData.ai', {
      tldStats: strongAiStats,
      comStats,
    });
    const xyzRes = computeMarketCalibratedAppraisal('NovaData.xyz', {
      tldStats: weakXyzStats,
      comStats,
    });

    expect(aiRes.valuationBreakdown.sourcesUsed).toContain('namebio-tld');
    expect(xyzRes.valuationBreakdown.sourcesUsed).toContain('namebio-tld');
    expect(aiRes.valuationBreakdown.tldMultiplierApplied).toBeGreaterThan(
      xyzRes.valuationBreakdown.tldMultiplierApplied,
    );
    expect(aiRes.appraisal.estimatedValueMid).toBeGreaterThan(xyzRes.appraisal.estimatedValueMid);
  });

  it('dampens extreme single-sale outliers and degrades cleanly when NameBio is absent', () => {
    const outlierCsv = parseNameBioCsv('Domain,Price,Date,Venue\nzxqwerty.com,950000,2026-12-01,Private').sales;
    const base = computeMarketCalibratedAppraisal('TestHealth.com');
    const withOutlier = computeMarketCalibratedAppraisal('TestHealth.com', { customSales: outlierCsv });

    expect(withOutlier.appraisal.estimatedValueMid).toBeLessThan(25000);
    expect(base.valuationBreakdown.factors.reduce((sum, f) => sum + f.weightPct, 0)).toBe(100);
    expect(base.appraisal.valuationSummary.length).toBeGreaterThan(15);
  });
});
