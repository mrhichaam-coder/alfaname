import { describe, expect, it } from 'vitest';
import {
  COMPOUND_WORDLIST_NAMES,
  COMPOUND_WORDLISTS,
  COMPOUND_WORD_SOURCES,
  DOMAIN_PREFIXES,
  DOMAIN_SUFFIXES,
  deduplicateDomainIdeas,
  estimateSyllables,
  GenerateRequestSchema,
  GenerationEngineOutputSchema,
  parseCustomWordlistText,
  parseDomainIdeasFromAi,
  safeParseDeepAnalysis,
  safeParseShortlist,
  type DeepAnalysis,
  type DomainIdea,
} from './domainTypes';
import { parseGoogleNewsRss } from '../server/googleNews';
import {
  COMPOUND_SOURCE_OPTIONS,
  DEFAULT_COMPOUND_STATE,
  QUICK_PRESET_TAGS,
  WORDLIST_PRESETS,
  deduplicateCompoundResults,
  mapCompoundStateToGeneratePayload,
} from '../src/types/compoundWords';
import {
  DEFAULT_GEO_STATE,
  GEO_COUNTRY_PRESETS,
  GEO_LOCATION_SOURCE_OPTIONS,
  GEO_QUICK_PRESETS,
  GEO_SERVICE_SOURCE_OPTIONS,
  mapGeoStateToGeneratePayload,
} from '../src/types/geoDomains';
import { computeDeterministicAppraisal } from './domainAppraisal';
import {
  computeMarketBenchmark,
  findComparableSales,
  parseNameBioCsv,
} from './comparableSales';
import {
  extractPrimaryKeyword,
  formatCompactUsd,
  formatCount,
  normalizeNameBioExtension,
  normalizeNameBioKeyword,
} from './namebioTypes';

const makeIdea = (overrides: Partial<DomainIdea> = {}): DomainIdea => ({
  domain: 'mintflow.com',
  name: 'MintFlow',
  tld: '.com',
  style: 'Two-Word Compound',
  tagline: 'Clean cash flow automation',
  rationale: 'Short, memorable, and clearly tied to fintech workflows.',
  brandabilityScore: 84,
  seoScore: 76,
  availabilityStatus: 'Available',
  availabilitySource: 'rdap',
  ...overrides,
});

const makeAnalysis = (overrides: Partial<DeepAnalysis> = {}): DeepAnalysis => ({
  domain: 'mintflow.com',
  radioTestScore: 88,
  radioTestVerdict: 'Easy to spell on first listen with clear syllable stress.',
  pronunciationTip: 'Pronounce evenly as two short beats.',
  phoneticSpelling: 'MINT-flow',
  socialHandle: '@mintflow',
  socialPlatforms: [
    { platform: 'X', handleFormat: '@mintflow', tip: 'Short and clean.' },
    { platform: 'Instagram', handleFormat: '@mintflowhq', tip: 'Fallback if taken.' },
    { platform: 'LinkedIn', handleFormat: 'mintflow', tip: 'Use exact brand name.' },
  ],
  brandDirections: [
    {
      title: 'Swiss Minimal',
      mood: 'Crisp, high-contrast, modern utility',
      fontVibe: 'Geometric grotesk',
      palette: ['#0A0A0A', '#FFFFFF', '#E3FF00'],
    },
    {
      title: 'Warm Editorial',
      mood: 'Trustworthy and approachable fintech',
      fontVibe: 'Humanist serif + clean sans',
      palette: ['#1F2933', '#F5F2EB', '#2D6A4F'],
    },
    {
      title: 'Electric Neo',
      mood: 'Bold developer-first energy',
      fontVibe: 'Tight display sans + mono',
      palette: ['#111827', '#6366F1', '#22D3EE'],
    },
  ],
  strengths: ['Passes the radio test easily', 'Strong fintech recall'],
  risks: ['Similar to existing "Mint" brands'],
  ...overrides,
});

describe('deduplicateDomainIdeas', () => {
  it('removes duplicates by normalized domain and keeps the first by default', () => {
    const first = makeIdea({ domain: 'MintFlow.com', brandabilityScore: 70 });
    const second = makeIdea({ domain: 'https://mintflow.com/', brandabilityScore: 95 });
    const other = makeIdea({ domain: 'ledgerly.io', name: 'Ledgerly', tld: '.io' });

    const result = deduplicateDomainIdeas([first, second, other]);

    expect(result).toHaveLength(2);
    expect(result[0].domain).toBe('mintflow.com');
    expect(result[0].brandabilityScore).toBe(70);
    expect(result[1].domain).toBe('ledgerly.io');
  });

  it('keeps the higher-scoring duplicate when preferHigherScore is true', () => {
    const lower = makeIdea({ domain: 'mintflow.com', brandabilityScore: 78, seoScore: 90 });
    const higher = makeIdea({ domain: 'mintflow.com', brandabilityScore: 86, seoScore: 60 });

    const result = deduplicateDomainIdeas([lower, higher], { preferHigherScore: true });

    expect(result).toHaveLength(1);
    expect(result[0].brandabilityScore).toBe(86);
  });

  it('breaks brandabilityScore ties using seoScore when preferHigherScore is true', () => {
    const lowerSeo = makeIdea({ domain: 'mintflow.com', brandabilityScore: 85, seoScore: 70 });
    const higherSeo = makeIdea({ domain: 'mintflow.com', brandabilityScore: 85, seoScore: 92 });

    const result = deduplicateDomainIdeas([lowerSeo, higherSeo], { preferHigherScore: true });

    expect(result).toHaveLength(1);
    expect(result[0].seoScore).toBe(92);
  });

  it('filters out domains listed in excludeDomains after normalization', () => {
    const kept = makeIdea({ domain: 'vaultiq.ai', name: 'VaultIQ', tld: '.ai' });
    const excluded = makeIdea({ domain: 'mintflow.com' });

    const result = deduplicateDomainIdeas([kept, excluded], {
      excludeDomains: ['HTTPS://MintFlow.COM/'],
    });

    expect(result).toHaveLength(1);
    expect(result[0].domain).toBe('vaultiq.ai');
  });
});

describe('parseDomainIdeasFromAi', () => {
  it('parses markdown-fenced JSON arrays', () => {
    const raw = `\`\`\`json
    ${JSON.stringify([
      makeIdea({ domain: 'https://PulseGrid.IO/', name: 'PulseGrid', tld: 'io' }),
    ])}
    \`\`\``;

    const { ideas, droppedCount } = parseDomainIdeasFromAi(raw);

    expect(droppedCount).toBe(0);
    expect(ideas).toHaveLength(1);
    expect(ideas[0].domain).toBe('pulsegrid.io');
    expect(ideas[0].tld).toBe('.io');
  });

  it.each(['ideas', 'domains', 'items'] as const)(
    'unwraps objects keyed by "%s"',
    (key) => {
      const { ideas, droppedCount } = parseDomainIdeasFromAi({
        [key]: [makeIdea({ domain: 'corestack.ai', name: 'CoreStack', tld: '.ai' })],
      });

      expect(droppedCount).toBe(0);
      expect(ideas).toHaveLength(1);
      expect(ideas[0].domain).toBe('corestack.ai');
    },
  );

  it('salvages valid entries, counts invalid ones, and deduplicates', () => {
    const raw = [
      makeIdea({ domain: 'mintflow.com', brandabilityScore: 80 }),
      { domain: 'invalid-no-dot', name: 'Bad' }, // invalid
      makeIdea({ domain: 'mintflow.com', brandabilityScore: 92 }), // duplicate
      makeIdea({ domain: 'clearpay.co', name: 'ClearPay', tld: '.co' }),
    ];

    const { ideas, droppedCount } = parseDomainIdeasFromAi(raw, {
      preferHigherScore: true,
    });

    expect(droppedCount).toBe(1);
    expect(ideas).toHaveLength(2);
    expect(ideas[0].brandabilityScore).toBe(92);
    expect(ideas[1].domain).toBe('clearpay.co');
  });

  it('returns an empty result for malformed JSON or non-array payloads', () => {
    expect(parseDomainIdeasFromAi('{not valid json')).toEqual({
      ideas: [],
      droppedCount: 0,
    });
    expect(parseDomainIdeasFromAi({ unrelated: true })).toEqual({
      ideas: [],
      droppedCount: 0,
    });
    expect(parseDomainIdeasFromAi('')).toEqual({
      ideas: [],
      droppedCount: 0,
    });
  });

  it('falls back to "Check Availability" for unrecognized availabilityStatus values', () => {
    const raw = [
      { ...makeIdea(), availabilityStatus: 'Maybe Available?' },
    ];

    const { ideas } = parseDomainIdeasFromAi(raw);

    expect(ideas).toHaveLength(1);
    expect(ideas[0].availabilityStatus).toBe('Check Availability');
  });
});

describe('safeParseDeepAnalysis', () => {
  it('parses valid fenced JSON and normalizes the domain', () => {
    const raw = `\`\`\`json\n${JSON.stringify(
      makeAnalysis({ domain: 'HTTPS://MintFlow.COM/' }),
    )}\n\`\`\``;

    const result = safeParseDeepAnalysis(raw);

    expect(result).not.toBeNull();
    expect(result?.domain).toBe('mintflow.com');
    expect(result?.brandDirections).toHaveLength(3);
  });

  it('returns null when required constraints fail (e.g., invalid hex or wrong direction count)', () => {
    const badHex = makeAnalysis();
    badHex.brandDirections[0].palette = ['not-a-hex', '#000000', '#FFFFFF'];

    const wrongCount = makeAnalysis({
      brandDirections: [makeAnalysis().brandDirections[0]],
    });

    expect(safeParseDeepAnalysis(badHex)).toBeNull();
    expect(safeParseDeepAnalysis(wrongCount)).toBeNull();
    expect(safeParseDeepAnalysis('not json')).toBeNull();
    expect(safeParseDeepAnalysis(null)).toBeNull();
  });
});

describe('safeParseShortlist', () => {
  it('parses valid shortlist items including savedAt and notes, and deduplicates', () => {
    const raw = JSON.stringify([
      {
        ...makeIdea({ domain: 'MintFlow.com' }),
        savedAt: '2026-12-19T12:00:00.000Z',
        notes: 'Top pick for launch',
      },
      {
        ...makeIdea({ domain: 'mintflow.com' }),
        notes: 'Duplicate entry',
      },
      { domain: 'broken' },
    ]);

    const { items, droppedCount } = safeParseShortlist(raw);

    expect(droppedCount).toBe(1);
    expect(items).toHaveLength(1);
    expect(items[0].domain).toBe('mintflow.com');
    expect(items[0].savedAt).toBe('2026-12-19T12:00:00.000Z');
    expect(items[0].notes).toBe('Top pick for launch');
  });

  it('returns empty items for invalid JSON or non-array input', () => {
    expect(safeParseShortlist('{oops')).toEqual({ items: [], droppedCount: 0 });
    expect(safeParseShortlist({ domain: 'mintflow.com' })).toEqual({
      items: [],
      droppedCount: 0,
    });
  });
});

describe('computeDeterministicAppraisal', () => {
  it('returns byte-for-byte identical appraisal values, scores, tier, and summary across repeated calls and formatting variants', () => {
    const first = computeDeterministicAppraisal('mintflow.com');
    const second = computeDeterministicAppraisal('mintflow.com');
    const uppercaseWithProto = computeDeterministicAppraisal('HTTPS://WWW.MintFlow.COM/pricing');

    expect(second).toEqual(first);
    expect(uppercaseWithProto).toEqual(first);
  });

  it('orders domain quality tiers realistically (.com compound > hyphenated budget .xyz)', () => {
    const premiumCom = computeDeterministicAppraisal('mintflow.com').appraisal;
    const geoCom = computeDeterministicAppraisal('austinplumber.com').appraisal;
    const shortCom = computeDeterministicAppraisal('rvsz.com').appraisal;
    const weakXyz = computeDeterministicAppraisal('cheap-123-store-online.xyz').appraisal;

    expect(premiumCom.estimatedValueMid).toBeGreaterThan(weakXyz.estimatedValueMid);
    expect(geoCom.estimatedValueMid).toBeGreaterThan(weakXyz.estimatedValueMid);
    expect(shortCom.estimatedValueMid).toBeGreaterThan(weakXyz.estimatedValueMid);
    expect(premiumCom.estimatedValueLow).toBeLessThanOrEqual(premiumCom.estimatedValueMid);
    expect(premiumCom.estimatedValueMid).toBeLessThanOrEqual(premiumCom.estimatedValueHigh);
  });

  it('values pure 4-digit numeric .com domains realistically (not as mixed alphanumeric junk)', () => {
    const res = computeDeterministicAppraisal('5308.com');
    expect(res.metrics.pattern).toBe('4-Digit Numeric');
    expect(res.appraisal.estimatedValueMid).toBeGreaterThanOrEqual(10000);
    expect(res.appraisal.liquidityScore).toBeGreaterThanOrEqual(80);
  });

  it('supports multi-part ccTLDs, long new gTLDs, unlisted ccTLDs, and IDN extensions', () => {
    const uk = computeDeterministicAppraisal('shop.co.uk');
    expect(uk.metrics.root).toBe('shop');
    expect(uk.metrics.tld).toBe('.co.uk');
    expect(uk.metrics.tldTier).toBe('Major Country-Code TLD');

    const au = computeDeterministicAppraisal('solar.com.au');
    expect(au.metrics.root).toBe('solar');
    expect(au.metrics.tld).toBe('.com.au');

    const tax = computeDeterministicAppraisal('robotics.tax');
    expect(tax.metrics.tld).toBe('.tax');
    expect(tax.metrics.tldTier).toBe('Tier 2 Vertical Extension');

    const longTld = computeDeterministicAppraisal('global.international');
    expect(longTld.metrics.root).toBe('global');
    expect(longTld.metrics.tld).toBe('.international');

    const unlistedCc = computeDeterministicAppraisal('studio.lu');
    expect(unlistedCc.metrics.tldTier).toBe('Country-Code TLD');

    const idn = computeDeterministicAppraisal('brand.xn--p1ai');
    expect(idn.metrics.tldTier).toBe('Internationalized (IDN) TLD');
  });
});

describe('comparableSales & NameBio CSV importer', () => {
  it('parses quoted NameBio-style CSV lines and skips invalid or duplicate rows', () => {
    const csv = [
      'Domain,Price,Date,Venue',
      '"8188.com","$29,500","2026-12-10","GoDaddy"',
      '8188.com,$29500,2026-12-10,GoDaddy',
      'not-a-domain,500,2026-12-01,Sedo',
      'marketbay.com,8900,2026-12-15,Afternic',
    ].join('\n');

    const { sales, skippedCount } = parseNameBioCsv(csv);
    expect(sales).toHaveLength(2);
    expect(skippedCount).toBe(2);
    expect(sales[0]).toMatchObject({
      domain: '8188.com',
      price: 29500,
      venue: 'GoDaddy',
      source: 'namebio-csv',
    });
  });

  it('matches exact reported sales and similar numeric or imported comps', () => {
    const exact = findComparableSales('5308.com', []);
    expect(exact[0].domain).toBe('5308.com');
    expect(exact[0].price).toBe(21428);

    const bench = computeMarketBenchmark(exact);
    expect(bench?.exactSale?.price).toBe(21428);

    const customComps = parseNameBioCsv('Domain,Price,Date,Venue\n6308.com,19800,2026-11-20,Sedo').sales;
    const matched = findComparableSales('8128.com', customComps);
    expect(matched.some((m) => m.domain === '5308.com')).toBe(true);
    expect(matched.some((m) => m.domain === '6308.com' && m.source === 'namebio-csv')).toBe(true);
  });
});

describe('namebioTypes helpers', () => {
  it('normalizes keywords and extensions strictly for API safety', () => {
    expect(normalizeNameBioKeyword('  AI-Cloud! ')).toBe('ai-cloud');
    expect(normalizeNameBioKeyword('   ')).toBe('');
    expect(normalizeNameBioExtension('.COM')).toBe('com');
    expect(normalizeNameBioExtension('.co.uk')).toBe('co.uk');
    expect(normalizeNameBioExtension('..ai')).toBe('ai');
    expect(normalizeNameBioExtension('bad ext/path')).toBe('');
  });

  it('extracts meaningful primary keyword and formats USD and counts', () => {
    expect(extractPrimaryKeyword('AI bookkeeping tool for freelancers')).toBe('ai');
    expect(extractPrimaryKeyword('The best coffee roaster online')).toBe('coffee');
    expect(formatCompactUsd(9176.35)).toBe('$9.2k');
    expect(formatCompactUsd(70730251)).toBe('$70.7M');
    expect(formatCount(1555364)).toBe('1.56M');
    expect(formatCount(28)).toBe('28');
  });
});

describe('NameStation engine schema & syllable estimator', () => {
  it('estimates syllables sensibly for single words, compounds, and short brands', () => {
    expect(estimateSyllables('pay')).toBe(1);
    expect(estimateSyllables('PeakFlow')).toBe(2);
    expect(estimateSyllables('AustinRoofing')).toBeGreaterThanOrEqual(3);
  });

  it('validates NameStation-style JSON output with relatedWords, strategy, and syllables', () => {
    const parsed = GenerationEngineOutputSchema.safeParse({
      mode: 'two-word',
      relatedWords: ['ledger', 'vault', 'mint', 'pulse'],
      suggestions: [
        {
          domain: 'PeakFlow.com',
          sld: 'PeakFlow',
          tld: '.com',
          strategy: 'Compound',
          syllables: 2,
          rationale: 'Clean two-word financial workflow name with strong recall.',
        },
      ],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mode).toBe('two-word');
      expect(parsed.data.relatedWords).toHaveLength(4);
      expect(parsed.data.suggestions[0].domain).toBe('peakflow.com');
      expect(parsed.data.suggestions[0].strategy).toBe('Compound');
      expect(parsed.data.suggestions[0].syllables).toBe(2);
    }
  });
});

describe('Compound Words two-part sources & custom wordlist', () => {
  it('supports all 9 compound word sources and parses custom wordlists cleanly', () => {
    expect(COMPOUND_WORD_SOURCES).toEqual([
      'wordlist',
      'topic',
      'keyword',
      'concept',
      'custom-wordlist',
      'dictionary',
      'random-dictionary',
      'made-up',
      'none',
    ]);
    expect(parseCustomWordlistText('Nova, Crest\nNova,  Harbor! , Peak')).toEqual([
      'Nova',
      'Crest',
      'Harbor',
      'Peak',
    ]);
  });

  it('validates two-word combinations including single-part None and rejects both None', () => {
    const validCustom = GenerateRequestSchema.safeParse({
      mode: 'two-word',
      wordOneSource: 'custom-wordlist',
      wordOneCustomWords: 'Nova, Peak',
      wordTwoSource: 'random-dictionary',
      styles: ['Two-Word Compound'],
      tlds: ['.com'],
    });
    expect(validCustom.success).toBe(true);

    const validSingle = GenerateRequestSchema.safeParse({
      mode: 'two-word',
      wordOneSource: 'made-up',
      wordTwoSource: 'none',
      styles: ['Brandable/Abstract'],
      tlds: ['.com'],
    });
    expect(validSingle.success).toBe(true);

    const invalidBothNone = GenerateRequestSchema.safeParse({
      mode: 'two-word',
      wordOneSource: 'none',
      wordTwoSource: 'none',
      styles: ['Two-Word Compound'],
      tlds: ['.com'],
    });
    expect(invalidBothNone.success).toBe(false);
  });

  it('includes Prefixes and Suffixes on compound wordlists with unique entries', () => {
    expect(COMPOUND_WORDLIST_NAMES).toContain('Prefixes');
    expect(COMPOUND_WORDLIST_NAMES).toContain('Suffixes');
    expect(COMPOUND_WORDLISTS.Prefixes).toEqual(DOMAIN_PREFIXES);
    expect(COMPOUND_WORDLISTS.Suffixes).toEqual(DOMAIN_SUFFIXES);
    expect(new Set(DOMAIN_PREFIXES.map((w) => w.toLowerCase())).size).toBe(DOMAIN_PREFIXES.length);
    expect(new Set(DOMAIN_SUFFIXES.map((w) => w.toLowerCase())).size).toBe(DOMAIN_SUFFIXES.length);

    const parsed = GenerateRequestSchema.safeParse({
      mode: 'two-word',
      wordOneSource: 'wordlist',
      wordOneWordlist: 'Prefixes',
      wordOne: 'Pro',
      wordTwoSource: 'wordlist',
      wordTwoWordlist: 'Suffixes',
      wordTwo: 'ly',
      wordPopularity: 'balanced',
      shortenMode: 'blend-overlap',
      styles: ['Two-Word Compound'],
      tlds: ['.com'],
    });
    expect(parsed.success).toBe(true);
  });

  it('exposes all 9 source options, 7 quick presets, accurate counts, and deduplicates compound results', () => {
    expect(COMPOUND_SOURCE_OPTIONS).toHaveLength(9);
    expect(QUICK_PRESET_TAGS.map((t) => t.label)).toEqual([
      'Corporate Prefixes',
      'Shop',
      'News & Blogging',
      'Consulting',
      'Social',
      'Services',
      'Unique',
    ]);
    for (const preset of WORDLIST_PRESETS) {
      expect(preset.count).toBe(preset.words.length);
      expect(preset.count).toBeGreaterThan(20);
    }

    const payload = mapCompoundStateToGeneratePayload({
      ...DEFAULT_COMPOUND_STATE,
      filters: {
        ...DEFAULT_COMPOUND_STATE.filters,
        wordOrder: 'reversed',
        length: 'short',
        popularity: 'unique',
        shorten: 'drop-vowels',
      },
    });
    expect(payload.wordOrder).toBe('Word 2 + Word 1');
    expect(payload.maxLength).toBe(10);
    expect(payload.wordPopularity).toBe('unique');
    expect(payload.shortenMode).toBe('drop-vowels');

    const deduped = deduplicateCompoundResults([
      makeIdea({ domain: 'CloudMint.com' }),
      makeIdea({ domain: 'cloudmint.com' }),
      makeIdea({ domain: 'swiftpay.io', tld: '.io' }),
    ]);
    expect(deduped).toHaveLength(2);
    expect(deduped[0].domain).toBe('cloudmint.com');
  });

  it('maps GeoDomainsGenerator state and exposes country/service preset counts accurately', () => {
    expect(GEO_LOCATION_SOURCE_OPTIONS).toHaveLength(4);
    expect(GEO_SERVICE_SOURCE_OPTIONS).toHaveLength(5);
    expect(GEO_QUICK_PRESETS).toHaveLength(7);
    for (const preset of GEO_COUNTRY_PRESETS) {
      expect(preset.count).toBe(preset.items.length);
    }

    const payload = mapGeoStateToGeneratePayload({
      ...DEFAULT_GEO_STATE,
      filters: {
        ...DEFAULT_GEO_STATE.filters,
        order: 'service-first',
        length: 'short',
        languages: ['Match City'],
        shorten: 'city-abbr',
      },
    });
    expect(payload.mode).toBe('geo');
    expect(payload.geoOrder).toBe('Service + City');
    expect(payload.maxLength).toBe(12);
    expect(payload.languages).toEqual(['Match City']);
    expect(payload.shortenMode).toBe('city-abbr');
    expect(GenerateRequestSchema.safeParse(payload).success).toBe(true);
  });

  it('parses Google News RSS XML items safely', () => {
    const sampleXml = `<?xml version="1.0"?><rss><channel>
      <item>
        <title>Eco.ai sells for $850,000 - DNJournal</title>
        <link>https://news.google.com/rss/articles/test-1</link>
        <pubDate>Sun, 20 Dec 2026 12:00:00 GMT</pubDate>
        <source url="https://dnjournal.com">DNJournal</source>
      </item>
      <item>
        <title>Blocked non-google url</title>
        <link>http://evil.example.com/phish</link>
        <pubDate>Sun, 20 Dec 2026 11:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;

    const parsed = parseGoogleNewsRss(sampleXml, 'sales');
    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toBe('Eco.ai sells for $850,000');
    expect(parsed[0].source).toBe('DNJournal');
  });
});
