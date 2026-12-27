import {
  detectDomainNiche,
  extractAppraisalKeywords,
  MULTI_PART_TLDS,
  normalizeAppraisalDomain,
  splitDomainWithTld,
  CITY_WORD_SET,
  SERVICE_WORD_SET,
} from './domainKeywords.ts';
import {
  computeMarketBenchmark,
  findComparableSales,
  type ComparableMatch,
  type ComparableSale,
} from './comparableSales.ts';
import {
  NICHE_RELATED_WORDS,
  TWO_WORD_POWER_WORDS,
  type AppraisalMetrics,
  type AppraisalTier,
  type DomainAppraisal,
  type ValuationBreakdown,
  type ValuationConfidence,
  type ValuationFactor,
  type ValuationSourceTag,
} from './domainTypes.ts';
import type {
  RetailStatsResponse,
  TldStatsResponse,
} from './namebioTypes.ts';

export { MULTI_PART_TLDS, normalizeAppraisalDomain, splitDomainWithTld };

export interface MarketAppraisalOptions {
  customSales?: ComparableSale[];
  retailStatsByKeyword?: Record<string, RetailStatsResponse>;
  tldStats?: TldStatsResponse | null;
  comStats?: TldStatsResponse | null;
}

export function computeAppraisalMetrics(domain: string): AppraisalMetrics {
  const { root, tld } = splitDomainWithTld(domain);
  const hasHyphen = root.includes('-');
  const hasNumber = /\d/.test(root);
  const isPureNumeric = /^\d+$/.test(root);

  let pattern = 'Brandable Word / Compound';
  if (hasHyphen && hasNumber) pattern = 'Hyphenated Alphanumeric';
  else if (hasHyphen) pattern = 'Hyphenated Phrase';
  else if (isPureNumeric) pattern = `${root.length}-Digit Numeric`;
  else if (hasNumber) pattern = 'Alphanumeric Mix';
  else if (root.length <= 4) pattern = `${root.length}-Char Short / Acronym`;
  else if (root.length <= 6) pattern = 'Short Pronounceable';
  else if (root.length >= 14) pattern = 'Multi-Word / Descriptive';

  const tldInfo = resolveTldConfig(tld);

  return {
    root,
    tld,
    length: root.length,
    hasHyphen,
    hasNumber,
    pattern,
    tldTier: tldInfo.tierLabel,
  };
}

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function hashFraction(input: string): number {
  return fnv1a32(input) / 0xffffffff;
}

function clampScore(value: number): number {
  return Math.min(99, Math.max(12, Math.round(value)));
}

function roundAftermarketUsd(rawUsd: number): number {
  const clamped = Math.max(15, rawUsd);
  if (clamped < 100) return Math.max(15, Math.round(clamped / 5) * 5);
  if (clamped < 500) return Math.round(clamped / 10) * 10;
  if (clamped < 2500) return Math.round(clamped / 50) * 50;
  if (clamped < 10000) return Math.round(clamped / 100) * 100;
  if (clamped < 50000) return Math.round(clamped / 500) * 500;
  return Math.round(clamped / 1000) * 1000;
}

const CITY_SET = CITY_WORD_SET;
const SERVICE_SET = SERVICE_WORD_SET;

const HIGH_VALUE_KEYWORDS: Set<string> = new Set([
  ...TWO_WORD_POWER_WORDS.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')),
  ...Object.values(NICHE_RELATED_WORDS)
    .flat()
    .map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')),
  'ai', 'pay', 'cash', 'bank', 'cloud', 'data', 'flow', 'mint', 'tech', 'shop',
  'home', 'auto', 'law', 'med', 'care', 'hub', 'lab', 'labs', 'pro', 'app',
  'dev', 'bot', 'sync', 'grid', 'core', 'base', 'link', 'zone', 'spot', 'name',
  'mail', 'host', 'code', 'soft', 'ware', 'work', 'team', 'club', 'life', 'city',
  'group', 'world', 'global', 'smart', 'fast', 'best', 'top', 'new', 'now',
  'next', 'open', 'blue', 'green', 'gold', 'star', 'fire', 'bold', 'peak', 'edge',
  'zen', 'nova', 'vera', 'lumen', 'aura', 'vibe', 'echo', 'pulse', 'stack', 'vault',
  'ledger', 'yield', 'trust', 'scout', 'pilot', 'craft', 'forge', 'spark', 'atlas',
  'drift', 'orbit', 'nexus', 'prism', 'shift', 'scale', 'boost', 'reach', 'prime',
  'clear', 'pure', 'true', 'live', 'real', 'safe', 'sure', 'easy', 'fair', 'rich',
  'wise', 'high', 'deal', 'deals', 'buy', 'sell', 'rent', 'loan', 'fund', 'tax',
  'insure', 'health', 'fit', 'skin', 'food', 'cook', 'eat', 'trip', 'tour', 'book',
  'read', 'news', 'blog', 'mart', 'store', 'cart', 'box', 'pack', 'ship', 'move',
  'clean', 'fix', 'build', 'roof', 'paint', 'solar', 'water', 'air', 'heat',
  'cool', 'lock', 'guard', 'pet', 'dog', 'cat', 'vet', 'car', 'tire', 'bike',
  'boat', 'jet', 'fly', 'stay', 'room', 'bed', 'hotel', 'spa', 'gym', 'yoga',
  'golf', 'game', 'play', 'bet', 'win', 'music', 'art', 'film', 'photo', 'video',
  'print', 'sign', 'web', 'site', 'seo', 'ads', 'crm', 'erp', 'api', 'saas',
  'alfa', 'alpha', 'beta', 'meta', 'fin', 'lex', 'ver', 'quant', 'algo',
  'agent', 'studio', 'agency', 'market', 'trade', 'review', 'reviews', 'analytica',
  'realty', 'symbol', 'compat', 'compatible', 'accept', 'save', 'mouse', 'cold',
  'plumber', 'plumbing', 'lawyer', 'dentist', 'roofing', 'realtor', 'doctor',
  'clinic', 'finance', 'crypto', 'wealth', 'invest', 'estate', 'energy',
]);

interface TldConfigEntry {
  multiplier: number;
  score: number;
  label: string;
  tierLabel: string;
}

const TLD_CONFIG: Record<string, { multiplier: number; score: number; label: string; tierLabel?: string }> = {
  // Tier 1 Global & Tech
  '.com': { multiplier: 1.0, score: 98, label: '.com global commercial standard', tierLabel: 'Tier 1 Global Standard (.com)' },
  '.ai': { multiplier: 0.62, score: 86, label: '.ai high-demand tech extension', tierLabel: 'Tier 1 Tech / AI TLD' },
  '.io': { multiplier: 0.44, score: 80, label: '.io startup and developer extension', tierLabel: 'Tier 1 Tech / Startup TLD' },
  '.co': { multiplier: 0.28, score: 72, label: '.co concise commercial alternative', tierLabel: 'Tier 2 Established Extension' },
  '.net': { multiplier: 0.25, score: 70, label: '.net legacy network extension', tierLabel: 'Tier 2 Established Extension' },
  '.org': { multiplier: 0.26, score: 71, label: '.org trusted institution extension', tierLabel: 'Tier 2 Established Extension' },
  '.app': { multiplier: 0.22, score: 67, label: '.app product-focused extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.dev': { multiplier: 0.22, score: 66, label: '.dev engineering extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.gg': { multiplier: 0.26, score: 69, label: '.gg gaming and tech extension', tierLabel: 'Tier 2 Tech / Gaming TLD' },
  '.vc': { multiplier: 0.24, score: 67, label: '.vc venture and startup extension', tierLabel: 'Tier 2 Startup TLD' },
  '.so': { multiplier: 0.2, score: 64, label: '.so modern SaaS extension', tierLabel: 'Tier 2 Startup TLD' },
  '.sh': { multiplier: 0.2, score: 63, label: '.sh developer extension', tierLabel: 'Tier 2 Tech TLD' },
  '.tv': { multiplier: 0.24, score: 68, label: '.tv media and streaming extension', tierLabel: 'Tier 2 Media TLD' },
  '.me': { multiplier: 0.2, score: 64, label: '.me personal brand extension', tierLabel: 'Tier 2 Brand TLD' },
  '.cc': { multiplier: 0.19, score: 61, label: '.cc short commercial extension', tierLabel: 'Tier 2 Commercial ccTLD' },
  '.to': { multiplier: 0.18, score: 60, label: '.to concise link/brand extension', tierLabel: 'Tier 2 Short ccTLD' },
  '.ly': { multiplier: 0.18, score: 60, label: '.ly short brand extension', tierLabel: 'Tier 2 Short ccTLD' },
  '.is': { multiplier: 0.16, score: 58, label: '.is brandable ccTLD' },
  '.fm': { multiplier: 0.19, score: 62, label: '.fm audio and podcast extension' },
  '.am': { multiplier: 0.16, score: 57, label: '.am media ccTLD' },
  '.la': { multiplier: 0.15, score: 56, label: '.la regional/city ccTLD' },
  '.ws': { multiplier: 0.12, score: 50, label: '.ws web extension' },
  '.cx': { multiplier: 0.15, score: 55, label: '.cx short ccTLD' },
  '.ac': { multiplier: 0.15, score: 55, label: '.ac short ccTLD' },
  '.im': { multiplier: 0.14, score: 54, label: '.im messaging ccTLD' },

  // Major National & Multi-Part ccTLDs
  '.de': { multiplier: 0.34, score: 78, label: '.de Germany flagship ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.uk': { multiplier: 0.3, score: 75, label: '.uk United Kingdom ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.co.uk': { multiplier: 0.32, score: 76, label: '.co.uk United Kingdom commercial ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.org.uk': { multiplier: 0.17, score: 59, label: '.org.uk UK organization ccTLD', tierLabel: 'Country-Code TLD' },
  '.me.uk': { multiplier: 0.14, score: 53, label: '.me.uk UK personal ccTLD', tierLabel: 'Country-Code TLD' },
  '.ca': { multiplier: 0.27, score: 73, label: '.ca Canada flagship ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.au': { multiplier: 0.26, score: 72, label: '.au Australia ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.com.au': { multiplier: 0.28, score: 74, label: '.com.au Australia commercial ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.net.au': { multiplier: 0.15, score: 56, label: '.net.au Australia network ccTLD', tierLabel: 'Country-Code TLD' },
  '.fr': { multiplier: 0.24, score: 70, label: '.fr France flagship ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.nl': { multiplier: 0.25, score: 71, label: '.nl Netherlands ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.eu': { multiplier: 0.22, score: 67, label: '.eu European Union extension', tierLabel: 'Major Regional TLD' },
  '.ch': { multiplier: 0.25, score: 72, label: '.ch Switzerland ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.at': { multiplier: 0.18, score: 62, label: '.at Austria ccTLD', tierLabel: 'Country-Code TLD' },
  '.be': { multiplier: 0.18, score: 62, label: '.be Belgium ccTLD', tierLabel: 'Country-Code TLD' },
  '.se': { multiplier: 0.21, score: 66, label: '.se Sweden ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.no': { multiplier: 0.19, score: 63, label: '.no Norway ccTLD', tierLabel: 'Country-Code TLD' },
  '.dk': { multiplier: 0.19, score: 63, label: '.dk Denmark ccTLD', tierLabel: 'Country-Code TLD' },
  '.fi': { multiplier: 0.18, score: 61, label: '.fi Finland ccTLD', tierLabel: 'Country-Code TLD' },
  '.es': { multiplier: 0.22, score: 67, label: '.es Spain ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.it': { multiplier: 0.22, score: 67, label: '.it Italy ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.pt': { multiplier: 0.16, score: 58, label: '.pt Portugal ccTLD', tierLabel: 'Country-Code TLD' },
  '.pl': { multiplier: 0.18, score: 61, label: '.pl Poland ccTLD', tierLabel: 'Country-Code TLD' },
  '.ie': { multiplier: 0.18, score: 62, label: '.ie Ireland ccTLD', tierLabel: 'Country-Code TLD' },
  '.cz': { multiplier: 0.16, score: 58, label: '.cz Czechia ccTLD', tierLabel: 'Country-Code TLD' },
  '.ro': { multiplier: 0.15, score: 56, label: '.ro Romania ccTLD', tierLabel: 'Country-Code TLD' },
  '.hu': { multiplier: 0.15, score: 56, label: '.hu Hungary ccTLD', tierLabel: 'Country-Code TLD' },
  '.gr': { multiplier: 0.15, score: 56, label: '.gr Greece ccTLD', tierLabel: 'Country-Code TLD' },
  '.si': { multiplier: 0.15, score: 55, label: '.si Slovenia ccTLD', tierLabel: 'Country-Code TLD' },
  '.us': { multiplier: 0.2, score: 64, label: '.us United States ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.in': { multiplier: 0.2, score: 65, label: '.in India ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.co.in': { multiplier: 0.16, score: 58, label: '.co.in India commercial ccTLD', tierLabel: 'Country-Code TLD' },
  '.jp': { multiplier: 0.24, score: 70, label: '.jp Japan ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.co.jp': { multiplier: 0.22, score: 68, label: '.co.jp Japan corporate ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.cn': { multiplier: 0.24, score: 69, label: '.cn China ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.com.cn': { multiplier: 0.2, score: 64, label: '.com.cn China commercial ccTLD', tierLabel: 'Country-Code TLD' },
  '.hk': { multiplier: 0.18, score: 62, label: '.hk Hong Kong ccTLD', tierLabel: 'Country-Code TLD' },
  '.com.hk': { multiplier: 0.16, score: 59, label: '.com.hk Hong Kong commercial ccTLD', tierLabel: 'Country-Code TLD' },
  '.sg': { multiplier: 0.19, score: 63, label: '.sg Singapore ccTLD', tierLabel: 'Country-Code TLD' },
  '.com.sg': { multiplier: 0.17, score: 60, label: '.com.sg Singapore commercial ccTLD', tierLabel: 'Country-Code TLD' },
  '.nz': { multiplier: 0.18, score: 61, label: '.nz New Zealand ccTLD', tierLabel: 'Country-Code TLD' },
  '.co.nz': { multiplier: 0.2, score: 64, label: '.co.nz New Zealand commercial ccTLD', tierLabel: 'Country-Code TLD' },
  '.br': { multiplier: 0.17, score: 60, label: '.br Brazil ccTLD', tierLabel: 'Country-Code TLD' },
  '.com.br': { multiplier: 0.22, score: 68, label: '.com.br Brazil commercial ccTLD', tierLabel: 'Major Country-Code TLD' },
  '.mx': { multiplier: 0.17, score: 60, label: '.mx Mexico ccTLD', tierLabel: 'Country-Code TLD' },
  '.com.mx': { multiplier: 0.18, score: 62, label: '.com.mx Mexico commercial ccTLD', tierLabel: 'Country-Code TLD' },
  '.za': { multiplier: 0.15, score: 56, label: '.za South Africa ccTLD', tierLabel: 'Country-Code TLD' },
  '.co.za': { multiplier: 0.18, score: 61, label: '.co.za South Africa commercial ccTLD', tierLabel: 'Country-Code TLD' },
  '.co.il': { multiplier: 0.18, score: 61, label: '.co.il Israel commercial ccTLD', tierLabel: 'Country-Code TLD' },
  '.ae': { multiplier: 0.19, score: 63, label: '.ae UAE ccTLD', tierLabel: 'Country-Code TLD' },
  '.sa': { multiplier: 0.16, score: 58, label: '.sa Saudi Arabia ccTLD', tierLabel: 'Country-Code TLD' },
  '.tw': { multiplier: 0.16, score: 58, label: '.tw Taiwan ccTLD', tierLabel: 'Country-Code TLD' },
  '.kr': { multiplier: 0.18, score: 62, label: '.kr South Korea ccTLD', tierLabel: 'Country-Code TLD' },
  '.id': { multiplier: 0.16, score: 58, label: '.id Indonesia ccTLD', tierLabel: 'Country-Code TLD' },
  '.th': { multiplier: 0.14, score: 54, label: '.th Thailand ccTLD', tierLabel: 'Country-Code TLD' },
  '.my': { multiplier: 0.15, score: 56, label: '.my Malaysia ccTLD', tierLabel: 'Country-Code TLD' },
  '.ph': { multiplier: 0.15, score: 56, label: '.ph Philippines ccTLD', tierLabel: 'Country-Code TLD' },
  '.ua': { multiplier: 0.15, score: 56, label: '.ua Ukraine ccTLD', tierLabel: 'Country-Code TLD' },
  '.eg': { multiplier: 0.14, score: 54, label: '.eg Egypt ccTLD', tierLabel: 'Country-Code TLD' },

  // Legacy & Commercial gTLDs
  '.info': { multiplier: 0.15, score: 56, label: '.info informational extension', tierLabel: 'Legacy gTLD' },
  '.biz': { multiplier: 0.14, score: 54, label: '.biz business extension', tierLabel: 'Legacy gTLD' },
  '.pro': { multiplier: 0.18, score: 61, label: '.pro professional extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.name': { multiplier: 0.11, score: 46, label: '.name personal extension' },
  '.mobi': { multiplier: 0.1, score: 44, label: '.mobi mobile extension' },

  // High-Demand New gTLDs
  '.shop': { multiplier: 0.19, score: 63, label: '.shop retail vertical extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.store': { multiplier: 0.18, score: 62, label: '.store e-commerce extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.tech': { multiplier: 0.19, score: 64, label: '.tech technology extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.cloud': { multiplier: 0.2, score: 65, label: '.cloud infrastructure extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.online': { multiplier: 0.15, score: 57, label: '.online broad web extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.site': { multiplier: 0.14, score: 54, label: '.site general web extension' },
  '.space': { multiplier: 0.14, score: 54, label: '.space creative extension' },
  '.digital': { multiplier: 0.16, score: 58, label: '.digital marketing/tech extension' },
  '.software': { multiplier: 0.17, score: 60, label: '.software SaaS extension' },
  '.systems': { multiplier: 0.15, score: 56, label: '.systems enterprise extension' },
  '.network': { multiplier: 0.16, score: 58, label: '.network connectivity extension' },
  '.data': { multiplier: 0.19, score: 63, label: '.data analytics extension' },
  '.bot': { multiplier: 0.2, score: 65, label: '.bot automation/AI extension' },
  '.build': { multiplier: 0.17, score: 60, label: '.build maker/dev extension' },
  '.tools': { multiplier: 0.16, score: 58, label: '.tools utility extension' },
  '.run': { multiplier: 0.16, score: 58, label: '.run developer extension' },
  '.codes': { multiplier: 0.16, score: 57, label: '.codes engineering extension' },
  '.tax': { multiplier: 0.18, score: 61, label: '.tax finance and accounting extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.finance': { multiplier: 0.19, score: 63, label: '.finance vertical extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.capital': { multiplier: 0.18, score: 62, label: '.capital investment extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.ventures': { multiplier: 0.18, score: 61, label: '.ventures VC extension' },
  '.fund': { multiplier: 0.18, score: 61, label: '.fund asset extension' },
  '.money': { multiplier: 0.18, score: 62, label: '.money fintech extension' },
  '.cash': { multiplier: 0.17, score: 60, label: '.cash finance extension' },
  '.pay': { multiplier: 0.18, score: 61, label: '.pay payments extension' },
  '.bank': { multiplier: 0.24, score: 69, label: '.bank regulated finance extension', tierLabel: 'Premium Restricted TLD' },
  '.insure': { multiplier: 0.17, score: 60, label: '.insure insurance extension' },
  '.credit': { multiplier: 0.16, score: 58, label: '.credit finance extension' },
  '.loans': { multiplier: 0.16, score: 58, label: '.loans lending extension' },
  '.market': { multiplier: 0.17, score: 60, label: '.market commerce extension' },
  '.trade': { multiplier: 0.16, score: 58, label: '.trade exchange extension' },
  '.homes': { multiplier: 0.17, score: 60, label: '.homes real estate extension' },
  '.realty': { multiplier: 0.17, score: 60, label: '.realty property extension' },
  '.estate': { multiplier: 0.16, score: 58, label: '.estate real estate extension' },
  '.properties': { multiplier: 0.16, score: 58, label: '.properties real estate extension' },
  '.auto': { multiplier: 0.19, score: 63, label: '.auto automotive extension' },
  '.cars': { multiplier: 0.18, score: 61, label: '.cars automotive extension' },
  '.health': { multiplier: 0.2, score: 65, label: '.health wellness/medical extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.care': { multiplier: 0.16, score: 58, label: '.care healthcare extension' },
  '.bio': { multiplier: 0.18, score: 61, label: '.bio biotech/profile extension' },
  '.clinic': { multiplier: 0.16, score: 58, label: '.clinic medical extension' },
  '.dental': { multiplier: 0.16, score: 58, label: '.dental local medical extension' },
  '.fit': { multiplier: 0.15, score: 56, label: '.fit fitness extension' },
  '.law': { multiplier: 0.2, score: 64, label: '.law legal vertical extension', tierLabel: 'Tier 2 Vertical Extension' },
  '.legal': { multiplier: 0.17, score: 60, label: '.legal industry extension' },
  '.news': { multiplier: 0.18, score: 61, label: '.news publishing extension' },
  '.media': { multiplier: 0.17, score: 60, label: '.media content extension' },
  '.press': { multiplier: 0.15, score: 56, label: '.press publishing extension' },
  '.studio': { multiplier: 0.17, score: 60, label: '.studio creative extension' },
  '.design': { multiplier: 0.17, score: 60, label: '.design creative extension' },
  '.agency': { multiplier: 0.16, score: 58, label: '.agency services extension' },
  '.art': { multiplier: 0.17, score: 60, label: '.art creative extension' },
  '.music': { multiplier: 0.17, score: 60, label: '.music entertainment extension' },
  '.film': { multiplier: 0.16, score: 58, label: '.film cinema extension' },
  '.video': { multiplier: 0.16, score: 58, label: '.video media extension' },
  '.photo': { multiplier: 0.14, score: 54, label: '.photo imagery extension' },
  '.photography': { multiplier: 0.15, score: 56, label: '.photography portfolio extension' },
  '.live': { multiplier: 0.17, score: 60, label: '.live broadcast/events extension' },
  '.life': { multiplier: 0.16, score: 58, label: '.life lifestyle extension' },
  '.world': { multiplier: 0.16, score: 58, label: '.world global extension' },
  '.global': { multiplier: 0.16, score: 58, label: '.global enterprise extension' },
  '.group': { multiplier: 0.16, score: 58, label: '.group corporate extension' },
  '.club': { multiplier: 0.17, score: 60, label: '.club community extension' },
  '.games': { multiplier: 0.17, score: 60, label: '.games gaming extension' },
  '.vip': { multiplier: 0.16, score: 58, label: '.vip luxury/membership extension' },
  '.plus': { multiplier: 0.15, score: 56, label: '.plus brand extension' },
  '.one': { multiplier: 0.15, score: 56, label: '.one minimalist extension' },
  '.now': { multiplier: 0.18, score: 61, label: '.now action brand extension' },
  '.new': { multiplier: 0.19, score: 63, label: '.new shortcut extension' },
  '.page': { multiplier: 0.15, score: 56, label: '.page publishing extension' },
  '.blog': { multiplier: 0.15, score: 57, label: '.blog content extension' },
  '.email': { multiplier: 0.14, score: 54, label: '.email communication extension' },
  '.link': { multiplier: 0.14, score: 54, label: '.link short URL extension' },
  '.click': { multiplier: 0.12, score: 49, label: '.click marketing extension' },
  '.work': { multiplier: 0.15, score: 56, label: '.work career/SaaS extension' },
  '.jobs': { multiplier: 0.17, score: 60, label: '.jobs recruiting extension' },
  '.academy': { multiplier: 0.16, score: 58, label: '.academy education extension' },
  '.education': { multiplier: 0.15, score: 56, label: '.education learning extension' },
  '.university': { multiplier: 0.15, score: 56, label: '.university higher-ed extension' },
  '.solutions': { multiplier: 0.15, score: 56, label: '.solutions B2B extension' },
  '.services': { multiplier: 0.15, score: 56, label: '.services B2B extension' },
  '.consulting': { multiplier: 0.16, score: 58, label: '.consulting advisory extension' },
  '.management': { multiplier: 0.14, score: 54, label: '.management corporate extension' },
  '.technologies': { multiplier: 0.15, score: 56, label: '.technologies tech extension' },
  '.engineering': { multiplier: 0.15, score: 56, label: '.engineering technical extension' },
  '.construction': { multiplier: 0.14, score: 54, label: '.construction trades extension' },
  '.international': { multiplier: 0.15, score: 56, label: '.international global extension' },
  '.entertainment': { multiplier: 0.14, score: 54, label: '.entertainment media extension' },
  '.xyz': { multiplier: 0.14, score: 54, label: '.xyz modern budget extension', tierLabel: 'New gTLD' },
  '.top': { multiplier: 0.12, score: 49, label: '.top budget gTLD', tierLabel: 'Budget gTLD' },
  '.fun': { multiplier: 0.12, score: 49, label: '.fun casual gTLD', tierLabel: 'New gTLD' },
  '.ink': { multiplier: 0.13, score: 51, label: '.ink creative gTLD', tierLabel: 'New gTLD' },
  '.wtf': { multiplier: 0.13, score: 50, label: '.wtf viral gTLD', tierLabel: 'New gTLD' },
  '.icu': { multiplier: 0.1, score: 44, label: '.icu budget gTLD', tierLabel: 'Budget gTLD' },
  '.cfd': { multiplier: 0.09, score: 42, label: '.cfd budget gTLD', tierLabel: 'Budget gTLD' },
  '.sbs': { multiplier: 0.09, score: 42, label: '.sbs budget gTLD', tierLabel: 'Budget gTLD' },
  '.cyou': { multiplier: 0.09, score: 42, label: '.cyou budget gTLD', tierLabel: 'Budget gTLD' },
};

function resolveTldConfig(tld: string): TldConfigEntry {
  const lower = tld.toLowerCase();
  const matched = Object.hasOwn(TLD_CONFIG, lower) ? TLD_CONFIG[lower] : undefined;
  if (matched) {
    return {
      multiplier: matched.multiplier,
      score: matched.score,
      label: matched.label,
      tierLabel: matched.tierLabel ?? 'Vertical / Niche TLD',
    };
  }

  // Punycode / Internationalized extension
  if (lower.startsWith('.xn--')) {
    return {
      multiplier: 0.11,
      score: 46,
      label: `${lower} internationalized (IDN) extension`,
      tierLabel: 'Internationalized (IDN) TLD',
    };
  }

  // Unlisted 2-letter country-code TLD (e.g., .ar, .cl, .lu, .ee, .lv, .lt)
  if (/^\.[a-z]{2}$/.test(lower)) {
    return {
      multiplier: 0.15,
      score: 56,
      label: `${lower} country-code extension`,
      tierLabel: 'Country-Code TLD',
    };
  }

  // Unlisted multi-part country-code TLD (e.g., .com.uy, .org.nz)
  if (/^\.[a-z]{2,4}\.[a-z]{2}$/.test(lower)) {
    return {
      multiplier: 0.14,
      score: 54,
      label: `${lower} regional commercial extension`,
      tierLabel: 'Country-Code TLD',
    };
  }

  // Any other valid new gTLD (all 1,400+ ICANN extensions)
  return {
    multiplier: 0.13,
    score: 50,
    label: `${lower || 'specialty'} new gTLD extension`,
    tierLabel: 'Specialty / New gTLD',
  };
}

interface RootAnalysis {
  pronounceability: number; // 0..1
  isGeoService: boolean;
  isExactKeyword: boolean;
  matchedParts: string[];
  hasDoubleHyphen: boolean;
  digitCount: number;
  letterRoot: string;
}

function measurePronounceability(letters: string): number {
  if (!letters) return 0.2;
  const vowels = (letters.match(/[aeiouy]/g) || []).length;
  const vowelRatio = vowels / letters.length;

  let score = 0.55;
  if (vowelRatio >= 0.28 && vowelRatio <= 0.52) score += 0.28;
  else if (vowelRatio >= 0.18 && vowelRatio <= 0.62) score += 0.12;
  else if (vowels === 0) score -= 0.4;
  else score -= 0.18;

  // Heavy consonant clusters hurt radio-test clarity
  if (/[bcdfghjklmnpqrstvwxz]{4,}/.test(letters)) score -= 0.28;
  else if (/[bcdfghjklmnpqrstvwxz]{3}/.test(letters)) score -= 0.1;

  // Awkward letters reduce mainstream brandability slightly
  const hardLetters = (letters.match(/[qxz]/g) || []).length;
  score -= hardLetters * 0.05;

  // CVCV-like smooth alternation bonus for short coined words
  if (letters.length >= 4 && letters.length <= 8) {
    let alternations = 0;
    const isVowel = (ch: string) => 'aeiouy'.includes(ch);
    for (let i = 1; i < letters.length; i++) {
      if (isVowel(letters[i]) !== isVowel(letters[i - 1])) alternations++;
    }
    const altRatio = alternations / (letters.length - 1);
    if (altRatio >= 0.72) score += 0.18;
  }

  return Math.min(0.98, Math.max(0.12, score));
}

function analyzeRoot(root: string): RootAnalysis {
  const clean = root.toLowerCase();
  const letterRoot = clean.replace(/[^a-z]/g, '');
  const digitCount = (clean.match(/\d/g) || []).length;
  const hasDoubleHyphen = clean.includes('--');

  const isKnownWord = (w: string) =>
    HIGH_VALUE_KEYWORDS.has(w) || CITY_SET.has(w) || SERVICE_SET.has(w);

  const isExactKeyword = isKnownWord(letterRoot);
  let matchedParts: string[] = isExactKeyword ? [letterRoot] : [];
  let isGeoService = false;

  if (!isExactKeyword && letterRoot.length >= 5) {
    // Look for clean two-word split
    let bestSplit: [string, string] | null = null;
    for (let i = 2; i <= letterRoot.length - 2; i++) {
      const left = letterRoot.slice(0, i);
      const right = letterRoot.slice(i);
      const leftKnown = isKnownWord(left);
      const rightKnown = isKnownWord(right);

      if (leftKnown && rightKnown) {
        bestSplit = [left, right];
        if ((CITY_SET.has(left) && SERVICE_SET.has(right)) || (SERVICE_SET.has(left) && CITY_SET.has(right))) {
          isGeoService = true;
          break;
        }
      } else if (!bestSplit && (leftKnown || rightKnown) && left.length >= 3 && right.length >= 3) {
        bestSplit = [left, right];
      }
    }

    if (bestSplit) {
      matchedParts = bestSplit;
    }
  }

  const pronounceability = measurePronounceability(letterRoot);

  return {
    pronounceability,
    isGeoService,
    isExactKeyword,
    matchedParts,
    hasDoubleHyphen,
    digitCount,
    letterRoot,
  };
}

function resolveTier(midUsd: number): AppraisalTier {
  if (midUsd >= 25000) return 'Ultra-Premium';
  if (midUsd >= 5000) return 'Premium Asset';
  if (midUsd >= 1500) return 'Commercial Strong';
  if (midUsd >= 350) return 'Brandable Mid';
  return 'Hand-Reg / Starter';
}

function formatUsdPlain(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

function resolveCalibratedTldMultiplier(
  tldLower: string,
  baseMultiplier: number,
  tldStats?: TldStatsResponse | null,
  comStats?: TldStatsResponse | null,
): {
  multiplier: number;
  usedLiveTld: boolean;
  tldAvg: number | null;
  tldWholesaleAvg: number | null;
  tld1ySales: number | null;
  wholesaleRatio: number | null;
} {
  const retailAvg = tldStats?.data?.all_retail?.price_avg ?? 0;
  const retailCount = tldStats?.data?.all_retail?.sale_count ?? 0;
  const wholesaleAvg = tldStats?.data?.all_wholesale?.price_avg ?? 0;
  const wholesaleCount = tldStats?.data?.all_wholesale?.sale_count ?? 0;
  const sales1y = tldStats?.data?.['1y']?.sale_count ?? null;
  const comAvg = comStats?.data?.all_retail?.price_avg ?? 0;
  const comCount = comStats?.data?.all_retail?.sale_count ?? 0;

  const wholesaleRatio =
    retailAvg > 0 && wholesaleAvg > 0 && wholesaleCount >= 10
      ? Math.min(0.45, Math.max(0.08, wholesaleAvg / retailAvg))
      : null;

  if (tldLower === '.com') {
    return {
      multiplier: 1.0,
      usedLiveTld: retailCount >= 20 && retailAvg > 0,
      tldAvg: retailCount > 0 ? Math.round(retailAvg) : null,
      tldWholesaleAvg: wholesaleCount > 0 ? Math.round(wholesaleAvg) : null,
      tld1ySales: sales1y,
      wholesaleRatio,
    };
  }

  if (retailCount >= 20 && retailAvg > 0 && comCount >= 50 && comAvg > 0) {
    const rawRatio = retailAvg / comAvg;
    const clampedRatio = Math.min(0.92, Math.max(0.06, rawRatio));
    // Smooth blend prevents small luxury-skewed TLDs from producing volatile jumps
    const confidence = Math.min(0.65, retailCount / (retailCount + 250) * 0.72);
    const blended = clampedRatio * confidence + baseMultiplier * (1 - confidence);
    return {
      multiplier: Math.round(blended * 1000) / 1000,
      usedLiveTld: true,
      tldAvg: Math.round(retailAvg),
      tldWholesaleAvg: wholesaleCount > 0 ? Math.round(wholesaleAvg) : null,
      tld1ySales: sales1y,
      wholesaleRatio,
    };
  }

  return {
    multiplier: baseMultiplier,
    usedLiveTld: false,
    tldAvg: retailCount > 0 ? Math.round(retailAvg) : null,
    tldWholesaleAvg: wholesaleCount > 0 ? Math.round(wholesaleAvg) : null,
    tld1ySales: sales1y,
    wholesaleRatio,
  };
}

function computeKeywordSignalFromNameBio(
  keywords: string[],
  isExactSingleWord: boolean,
  len: number,
  effectiveTldMult: number,
  structureMult: number,
  retailStatsByKeyword?: Record<string, RetailStatsResponse>,
): {
  estimate: number | null;
  weight: number;
  keywordUsed: string | null;
  keywordAvg: number | null;
  totalSales: number;
  summaryNote: string | null;
} {
  if (!retailStatsByKeyword) {
    return {
      estimate: null,
      weight: 0,
      keywordUsed: null,
      keywordAvg: null,
      totalSales: 0,
      summaryNote: null,
    };
  }

  let bestScore = 0;
  let bestResult: {
    estimate: number;
    weight: number;
    keywordUsed: string;
    keywordAvg: number;
    totalSales: number;
    summaryNote: string;
  } | null = null;

  for (const kw of keywords) {
    const entry = retailStatsByKeyword[kw];
    if (!entry?.data) continue;

    const { exact, start, end, middle } = entry.data;
    const totalSales =
      exact.sale_count + start.sale_count + end.sale_count + middle.sale_count;
    if (totalSales <= 0) continue;

    // Weight buckets according to whether this domain IS the single keyword or a compound
    const bucketCandidates = isExactSingleWord
      ? [
          { b: exact, w: 1.0, label: 'exact' },
          { b: start, w: 0.45, label: 'prefix' },
          { b: end, w: 0.45, label: 'suffix' },
          { b: middle, w: 0.2, label: 'contains' },
        ]
      : [
          { b: start, w: 0.72, label: 'prefix' },
          { b: end, w: 0.72, label: 'suffix' },
          { b: exact, w: 0.36, label: 'exact' },
          { b: middle, w: 0.28, label: 'contains' },
        ];

    let logWeightedSum = 0;
    let weightSum = 0;
    let primaryBucketLabel = 'retail';
    let primaryBucketMaxW = 0;
    let primaryBucketAvg = 0;

    for (const { b, w, label } of bucketCandidates) {
      if (b.sale_count <= 0 || b.price_avg <= 0) continue;
      // Bayesian dampening for small buckets so 1 outlier doesn't skew valuation
      const sampleReliability = b.sale_count / (b.sale_count + 8);
      const effectiveW = w * sampleReliability;
      // For multi-word compounds, exact single-word averages are much higher than compound sales
      const placementScale =
        !isExactSingleWord && label === 'exact'
          ? Math.max(0.14, 0.42 - Math.max(0, len - 8) * 0.025)
          : !isExactSingleWord && label === 'contains'
            ? 0.85
            : 1.0;

      const adjustedAvg = Math.max(50, b.price_avg * placementScale);
      logWeightedSum += Math.log(adjustedAvg) * effectiveW;
      weightSum += effectiveW;

      if (effectiveW > primaryBucketMaxW) {
        primaryBucketMaxW = effectiveW;
        primaryBucketLabel = label;
        primaryBucketAvg = Math.round(b.price_avg);
      }
    }

    if (weightSum <= 0) continue;

    // NameBio retail averages are predominantly .com-anchored; apply calibrated extension & structure multipliers
    const comAnchoredAvg = Math.exp(logWeightedSum / weightSum);
    // Gentle length adjustment for multi-word compounds
    const lengthAdj = isExactSingleWord
      ? 1.0
      : Math.min(1.25, Math.max(0.52, Math.exp(-0.04 * (len - 9))));
    const estimate = Math.max(
      25,
      comAnchoredAvg * Math.pow(effectiveTldMult, 0.88) * structureMult * lengthAdj,
    );

    const signalStrength =
      (totalSales / (totalSales + 25)) *
      (primaryBucketLabel === 'exact' && isExactSingleWord ? 1.2 : 1.0);
    // Keep weight proportional to real sample depth (max 0.40)
    const modelWeight = Math.min(0.4, Math.max(0.12, signalStrength * 0.38));

    const rankScore = signalStrength * (keywords[0] === kw ? 1.15 : 1.0);
    if (rankScore > bestScore) {
      bestScore = rankScore;
      bestResult = {
        estimate,
        weight: modelWeight,
        keywordUsed: kw,
        keywordAvg: primaryBucketAvg,
        totalSales,
        summaryNote: `"${kw}" ${primaryBucketLabel} avg ${formatUsdPlain(primaryBucketAvg)} across ${totalSales.toLocaleString('en-US')} reported sales`,
      };
    }
  }

  if (!bestResult) {
    return {
      estimate: null,
      weight: 0,
      keywordUsed: null,
      keywordAvg: null,
      totalSales: 0,
      summaryNote: null,
    };
  }

  return {
    estimate: bestResult.estimate,
    weight: bestResult.weight,
    keywordUsed: bestResult.keywordUsed,
    keywordAvg: bestResult.keywordAvg,
    totalSales: bestResult.totalSales,
    summaryNote: bestResult.summaryNote,
  };
}

function normalizeComparablePrice(
  match: ComparableMatch,
  targetTldMult: number,
  targetLen: number,
  targetIsPureNumeric: boolean,
): number {
  const { root: compRoot, tld: compTld } = splitDomainWithTld(match.domain);
  const compTldMult = resolveTldConfig(compTld).multiplier;

  // Exact same domain sale needs zero TLD/length normalization
  if (match.relevanceScore >= 100) {
    return match.price;
  }

  let adjusted = match.price;

  // Adjust gently for TLD difference (dampened so cross-TLD comps stay realistic)
  if (compTldMult > 0 && targetTldMult > 0 && Math.abs(compTldMult - targetTldMult) > 0.01) {
    const tldRatio = Math.pow(targetTldMult / compTldMult, 0.72);
    adjusted *= Math.min(3.2, Math.max(0.28, tldRatio));
  }

  // Adjust gently for length difference (pure numeric lengths trade in step-functions)
  if (!targetIsPureNumeric) {
    const lenDiff = targetLen - compRoot.length;
    if (lenDiff !== 0) {
      const lenRatio = Math.exp(-0.045 * lenDiff);
      adjusted *= Math.min(1.55, Math.max(0.55, lenRatio));
    }
  }

  return Math.max(25, adjusted);
}

/**
 * Market-calibrated, non-AI domain valuation engine combining:
 * 1) Comparable recent niche/pattern/keyword sales (reported + user NameBio CSV)
 * 2) Live NameBio keyword `retailstats` (exact/start/end/middle buckets)
 * 3) Live NameBio extension `tldstats` (retail average vs .com + wholesale floor)
 * 4) Transparent structural baseline (length, TLD tier, hyphen/digit penalties, pronounceability)
 */
export function computeMarketCalibratedAppraisal(
  normalizedDomain: string,
  options: MarketAppraisalOptions = {},
): {
  appraisal: DomainAppraisal;
  metrics: AppraisalMetrics;
  valuationBreakdown: ValuationBreakdown;
  comparableMatches: ComparableMatch[];
} {
  const cleanDomain = normalizeAppraisalDomain(normalizedDomain);
  const metrics = computeAppraisalMetrics(cleanDomain);
  const analysis = analyzeRoot(metrics.root);
  const nicheInfo = detectDomainNiche(cleanDomain);
  const keywordInfo = extractAppraisalKeywords(cleanDomain);
  const tldLower = metrics.tld.toLowerCase();
  const tldInfo = resolveTldConfig(tldLower);

  const calibratedTld = resolveCalibratedTldMultiplier(
    tldLower,
    tldInfo.multiplier,
    options.tldStats,
    options.comStats,
  );
  const effectiveTldMult = calibratedTld.multiplier;

  const len = metrics.length;
  const twoRecognizedWords =
    (analysis.matchedParts.length >= 2 &&
      (HIGH_VALUE_KEYWORDS.has(analysis.matchedParts[0]) ||
        CITY_SET.has(analysis.matchedParts[0]) ||
        SERVICE_SET.has(analysis.matchedParts[0])) &&
      (HIGH_VALUE_KEYWORDS.has(analysis.matchedParts[1]) ||
        CITY_SET.has(analysis.matchedParts[1]) ||
        SERVICE_SET.has(analysis.matchedParts[1]))) ||
    nicheInfo.tokens.length >= 2;

  const isPureNumeric = /^\d+$/.test(metrics.root);
  const isRepeatingTwoLetter =
    len === 2 && /^[a-z]{2}$/.test(metrics.root) && metrics.root[0] === metrics.root[1];

  // 1. Structural baseline (.com-equivalent before extension & penalties)
  let baseComValue = 180;

  if (isPureNumeric) {
    const hasFour = metrics.root.includes('4');
    const endsWithEight = metrics.root.endsWith('8');
    const luckFactor = (hasFour ? 0.62 : 1.12) * (endsWithEight ? 1.18 : 1.0);
    if (len <= 2) baseComValue = 420000 * luckFactor;
    else if (len === 3) baseComValue = 95000 * luckFactor;
    else if (len === 4) baseComValue = 16500 * luckFactor;
    else if (len === 5) baseComValue = 1250 * luckFactor;
    else baseComValue = 220 * luckFactor;
  } else if (len <= 2 && !metrics.hasHyphen && !metrics.hasNumber) {
    baseComValue = isRepeatingTwoLetter ? 185000 : 165000;
  } else if (len === 3 && !metrics.hasHyphen && !metrics.hasNumber) {
    baseComValue = analysis.isExactKeyword ? 85000 : analysis.pronounceability >= 0.65 ? 36000 : 19500;
  } else if (len === 4 && !metrics.hasHyphen && !metrics.hasNumber) {
    if (analysis.isExactKeyword) {
      baseComValue = 28000;
    } else if (analysis.pronounceability >= 0.72) {
      baseComValue = 6200;
    } else if (analysis.pronounceability >= 0.5) {
      baseComValue = 2600;
    } else {
      baseComValue = 1250;
    }
  } else if (len <= 6 && !metrics.hasHyphen && !metrics.hasNumber) {
    if (analysis.isExactKeyword) {
      baseComValue = 15500;
    } else if (twoRecognizedWords) {
      baseComValue = 4400;
    } else if (analysis.pronounceability >= 0.72) {
      baseComValue = 2200;
    } else if (analysis.pronounceability >= 0.52) {
      baseComValue = 1050;
    } else {
      baseComValue = 380;
    }
  } else if (len <= 10 && !metrics.hasHyphen && !metrics.hasNumber) {
    if (analysis.isExactKeyword) {
      baseComValue = 7800;
    } else if (analysis.isGeoService || nicheInfo.isGeoService) {
      baseComValue = 3800;
    } else if (twoRecognizedWords) {
      baseComValue = 3100;
    } else if (analysis.matchedParts.length === 2 && analysis.pronounceability >= 0.6) {
      baseComValue = 1400;
    } else if (analysis.pronounceability >= 0.72) {
      baseComValue = 1150;
    } else if (analysis.pronounceability >= 0.5) {
      baseComValue = 440;
    } else {
      baseComValue = 140;
    }
  } else if (len <= 15) {
    if (analysis.isGeoService || nicheInfo.isGeoService) {
      baseComValue = 2800;
    } else if (twoRecognizedWords) {
      baseComValue = 1900;
    } else if (analysis.isExactKeyword) {
      baseComValue = 2300;
    } else if (analysis.matchedParts.length === 2) {
      baseComValue = 720;
    } else {
      baseComValue = analysis.pronounceability >= 0.65 ? 240 : 95;
    }
  } else {
    if (analysis.isGeoService || nicheInfo.isGeoService) {
      baseComValue = 1200;
    } else if (twoRecognizedWords) {
      baseComValue = 650;
    } else {
      baseComValue = Math.max(40, 175 - (len - 15) * 14);
    }
  }

  // Structural penalties for hyphens & mixed alphanumeric strings
  let structureMultiplier = 1.0;
  if (metrics.hasHyphen) structureMultiplier *= analysis.hasDoubleHyphen ? 0.14 : 0.24;
  if (metrics.hasNumber && !isPureNumeric) structureMultiplier *= analysis.digitCount > 2 ? 0.22 : 0.38;

  // Deterministic +/- 3% tie-breaker only (no synthetic 12% jitter overriding real data)
  const tieBreaker = 0.97 + hashFraction(`alfa-val:${cleanDomain}`) * 0.06;
  const baselineEstimate = Math.max(
    15,
    baseComValue * effectiveTldMult * structureMultiplier * tieBreaker,
  );

  // 2. Comparable Niche & Pattern Sales Signal
  const comparableMatches = findComparableSales(cleanDomain, options.customSales ?? [], 8);
  const benchmark = computeMarketBenchmark(comparableMatches);

  let compEstimate: number | null = null;
  let compWeight = 0;
  let hasExactSale = false;
  let hasCsvComp = false;

  if (benchmark && comparableMatches.length > 0) {
    const exactMatch = comparableMatches.find((m) => m.relevanceScore >= 100);
    hasCsvComp = comparableMatches.some((m) => m.source === 'namebio-csv' && m.relevanceScore >= 40);

    if (exactMatch) {
      hasExactSale = true;
      compEstimate = exactMatch.price;
      compWeight = 0.78;
    } else {
      const strongComps = comparableMatches.filter((m) => m.relevanceScore >= 46);
      if (strongComps.length > 0) {
        // Compute relevance-weighted geometric mean of TLD/length-normalized comps
        let logSum = 0;
        let wSum = 0;
        for (const match of strongComps) {
          const normPrice = normalizeComparablePrice(
            match,
            effectiveTldMult,
            len,
            isPureNumeric,
          );
          // Clamp extreme normalized values relative to baseline (0.18x .. 4.5x) so a single outlier can't explode value
          const clampedPrice = Math.min(
            baselineEstimate * 4.5,
            Math.max(baselineEstimate * 0.18, normPrice),
          );
          const relW =
            Math.pow(match.relevanceScore / 100, 2) * (match.source === 'namebio-csv' ? 1.4 : 1.0);
          logSum += Math.log(clampedPrice) * relW;
          wSum += relW;
        }
        if (wSum > 0) {
          compEstimate = Math.exp(logSum / wSum);
          // Weight grows with real niche/keyword sample count (max 0.48)
          const nicheQuality = Math.min(1, benchmark.nicheMatchCount / 3);
          const countFactor = Math.min(1, strongComps.length / 4);
          compWeight =
            metrics.hasHyphen || (metrics.hasNumber && !isPureNumeric)
              ? 0.14
              : 0.22 + nicheQuality * 0.14 + countFactor * 0.12;
        }
      }
    }
  }

  // 3. NameBio Keyword RetailStats Signal
  const isExactSingleWord =
    !metrics.hasHyphen && !metrics.hasNumber && (analysis.isExactKeyword || nicheInfo.tokens.length <= 1);
  const keywordSignal = computeKeywordSignalFromNameBio(
    keywordInfo.keywords,
    isExactSingleWord,
    len,
    effectiveTldMult,
    structureMultiplier,
    options.retailStatsByKeyword,
  );

  // 4. Weighted Log-Space Blend (realistic for skewed aftermarket domain prices)
  const blendComponents: Array<{
    id: string;
    label: string;
    estimate: number;
    weight: number;
    detail: string;
    source: ValuationSourceTag;
  }> = [];

  if (compEstimate !== null && compWeight > 0) {
    blendComponents.push({
      id: hasExactSale ? 'exact-sale' : 'niche-comps',
      label: hasExactSale
        ? 'Verified Prior Sale'
        : `${nicheInfo.niche} Comparable Sales`,
      estimate: compEstimate,
      weight: compWeight,
      detail: hasExactSale
        ? `Exact historical sale recorded at ${formatUsdPlain(compEstimate)}`
        : `${benchmark?.sampleCount ?? 0} matched sales (median ${formatUsdPlain(benchmark?.medianPrice ?? compEstimate)}) normalized for ${metrics.tld} and ${len} chars`,
      source: hasExactSale ? 'exact-sale' : hasCsvComp ? 'namebio-csv' : 'niche-comps',
    });
  }

  if (keywordSignal.estimate !== null && keywordSignal.weight > 0) {
    blendComponents.push({
      id: 'namebio-keyword',
      label: `Keyword Retail Stats ("${keywordSignal.keywordUsed}")`,
      estimate: keywordSignal.estimate,
      weight: keywordSignal.weight,
      detail: keywordSignal.summaryNote ?? `Historical keyword retail sales signal`,
      source: 'namebio-keyword',
    });
  }

  const marketWeightUsed = blendComponents.reduce((sum, c) => sum + c.weight, 0);
  const baselineWeight = Math.max(0.22, 1 - marketWeightUsed);
  blendComponents.push({
    id: 'structural-baseline',
    label: 'Structural Quality & Length',
    estimate: baselineEstimate,
    weight: baselineWeight,
    detail: `${metrics.pattern} on ${metrics.tld} (${calibratedTld.usedLiveTld ? 'live TLD-calibrated' : 'baseline TLD ratio'})`,
    source: 'structural-baseline',
  });

  const totalW = blendComponents.reduce((sum, c) => sum + c.weight, 0);
  const blendedLog = blendComponents.reduce(
    (sum, c) => sum + Math.log(Math.max(15, c.estimate)) * (c.weight / totalW),
    0,
  );
  const estimatedValueMid = roundAftermarketUsd(Math.exp(blendedLog));

  // Confidence level based on real market evidence attached
  let confidenceScore = 0;
  if (hasExactSale) confidenceScore += 4;
  else if ((benchmark?.nicheMatchCount ?? 0) >= 3) confidenceScore += 2;
  else if ((benchmark?.sampleCount ?? 0) >= 1) confidenceScore += 1;
  if (keywordSignal.estimate !== null && keywordSignal.totalSales >= 10) confidenceScore += 2;
  else if (keywordSignal.estimate !== null) confidenceScore += 1;
  if (calibratedTld.usedLiveTld) confidenceScore += 1;
  if (hasCsvComp) confidenceScore += 1;

  const confidenceLevel: ValuationConfidence =
    confidenceScore >= 4 ? 'High' : confidenceScore >= 2 ? 'Medium' : 'Low';

  const lowFactor = confidenceLevel === 'High' ? 0.64 : confidenceLevel === 'Medium' ? 0.56 : 0.48;
  const highFactor = confidenceLevel === 'High' ? 1.58 : confidenceLevel === 'Medium' ? 1.78 : 2.05;

  const estimatedValueLow = Math.min(
    estimatedValueMid,
    Math.max(10, roundAftermarketUsd(estimatedValueMid * lowFactor)),
  );
  const estimatedValueHigh = Math.max(
    estimatedValueMid,
    roundAftermarketUsd(estimatedValueMid * highFactor),
  );

  // Realistic Wholesale (liquid auction floor) vs End-User Retail
  const defaultWholesaleRatio = isPureNumeric && len <= 4
    ? 0.52
    : !metrics.hasHyphen && !metrics.hasNumber && len <= 4 && tldLower === '.com'
      ? 0.34
      : 0.18;
  const effectiveWholesaleRatio = calibratedTld.wholesaleRatio
    ? calibratedTld.wholesaleRatio * 0.55 + defaultWholesaleRatio * 0.45
    : defaultWholesaleRatio;
  const wholesaleFloor = Math.min(
    estimatedValueLow,
    Math.max(10, roundAftermarketUsd(estimatedValueMid * effectiveWholesaleRatio)),
  );

  const tier = resolveTier(estimatedValueMid);

  // Factor rows with normalized integer weights summing to 100
  const rawFactors: ValuationFactor[] = blendComponents.map((c) => ({
    id: c.id,
    label: c.label,
    valueLabel: formatUsdPlain(roundAftermarketUsd(c.estimate)),
    weightPct: Math.max(1, Math.round((c.weight / totalW) * 100)),
    detail: c.detail,
    source: c.source,
  }));
  // Correct rounding drift so percentages sum to 100
  const pctSum = rawFactors.reduce((sum, f) => sum + f.weightPct, 0);
  if (rawFactors.length > 0 && pctSum !== 100) {
    rawFactors[rawFactors.length - 1].weightPct = Math.max(
      1,
      rawFactors[rawFactors.length - 1].weightPct + (100 - pctSum),
    );
  }

  if (calibratedTld.usedLiveTld && calibratedTld.tldAvg) {
    rawFactors.push({
      id: 'namebio-tld',
      label: `Extension Market Avg (${metrics.tld})`,
      valueLabel: `${formatUsdPlain(calibratedTld.tldAvg)} avg`,
      weightPct: 0,
      detail: `Calibrated ${metrics.tld} multiplier to ${Math.round(effectiveTldMult * 100)}% of .com${
        calibratedTld.tldWholesaleAvg ? ` · wholesale avg ${formatUsdPlain(calibratedTld.tldWholesaleAvg)}` : ''
      }${calibratedTld.tld1ySales !== null ? ` · ${calibratedTld.tld1ySales.toLocaleString('en-US')} sales/yr` : ''}`,
      source: 'namebio-tld',
    });
  }

  const sourcesUsed = Array.from(
    new Set<ValuationSourceTag>([
      ...blendComponents.map((c) => c.source),
      ...(calibratedTld.usedLiveTld ? (['namebio-tld'] as ValuationSourceTag[]) : []),
    ]),
  );

  const valuationBreakdown: ValuationBreakdown = {
    method: 'market-calibrated',
    confidenceLevel,
    wholesaleFloor,
    retailLow: estimatedValueLow,
    retailMid: estimatedValueMid,
    retailHigh: estimatedValueHigh,
    detectedNiche: nicheInfo.niche,
    searchedKeywords: keywordInfo.keywords,
    primaryKeyword: keywordInfo.primary,
    sourcesUsed,
    compCount: benchmark?.sampleCount ?? 0,
    compMedianPrice: benchmark?.medianPrice ?? null,
    exactSalePrice: benchmark?.exactSale?.price ?? null,
    namebioKeywordUsed: keywordSignal.keywordUsed,
    namebioKeywordAvg: keywordSignal.keywordAvg,
    namebioKeywordSales: keywordSignal.totalSales,
    namebioTldAvg: calibratedTld.tldAvg,
    namebioTldWholesaleAvg: calibratedTld.tldWholesaleAvg,
    namebioTld1ySales: calibratedTld.tld1ySales,
    tldMultiplierApplied: effectiveTldMult,
    factors: rawFactors,
  };

  // Component scores (1-99) driven by real market signals + structure
  const lengthScore =
    len <= 4 ? 95 : len <= 6 ? 88 : len <= 9 ? 80 : len <= 12 ? 70 : len <= 15 ? 58 : 42;
  const radioTestScore = clampScore(
    isPureNumeric
      ? (len <= 4 ? 86 : len === 5 ? 70 : 54) - (metrics.hasHyphen ? 24 : 0)
      : analysis.pronounceability * 72 +
          (metrics.hasHyphen ? -24 : 16) +
          (metrics.hasNumber ? -18 : 10) +
          (len <= 10 ? 6 : -6),
  );
  const tldPowerScore = calibratedTld.usedLiveTld
    ? clampScore(tldInfo.score * 0.55 + Math.min(98, 38 + effectiveTldMult * 62) * 0.45)
    : tldInfo.score;
  const brandScore = clampScore(
    lengthScore * 0.34 +
      radioTestScore * 0.36 +
      tldPowerScore * 0.2 +
      (analysis.isExactKeyword || twoRecognizedWords ? 14 : isPureNumeric && len <= 4 ? 10 : 4) -
      (metrics.hasHyphen ? 18 : 0) -
      (metrics.hasNumber && !isPureNumeric ? 14 : 0),
  );
  const seoCommercialScore = clampScore(
    (analysis.isGeoService || nicheInfo.isGeoService
      ? 88
      : analysis.isExactKeyword
        ? 84
        : twoRecognizedWords
          ? 78
          : isPureNumeric && len <= 4
            ? 62
            : analysis.matchedParts.length >= 2
              ? 66
              : 44) *
      0.66 +
      tldPowerScore * 0.26 +
      (keywordSignal.totalSales >= 100 ? 8 : keywordSignal.totalSales >= 10 ? 4 : 0) -
      (metrics.hasHyphen ? 10 : 0),
  );
  const liquidityScore = clampScore(
    tldPowerScore * 0.38 +
      lengthScore * 0.3 +
      (isPureNumeric && len <= 4
        ? 28
        : analysis.isExactKeyword || analysis.isGeoService || nicheInfo.isGeoService || twoRecognizedWords
          ? 22
          : analysis.pronounceability * 18) +
      (hasExactSale ? 6 : (benchmark?.nicheMatchCount ?? 0) >= 2 ? 4 : 0) +
      ((calibratedTld.tld1ySales ?? 0) >= 5000 ? 4 : 0) -
      (metrics.hasHyphen ? 22 : 0) -
      (metrics.hasNumber && !isPureNumeric ? 16 : 0),
  );
  const overallScore = clampScore(
    brandScore * 0.35 + seoCommercialScore * 0.3 + liquidityScore * 0.2 + tldPowerScore * 0.15,
  );

  // Plain-English, data-backed summary (no generic AI phrasing)
  const summaryParts: string[] = [];
  if (hasExactSale && benchmark?.exactSale) {
    summaryParts.push(
      `Anchored to its verified historical sale of ${formatUsdPlain(benchmark.exactSale.price)} (${benchmark.exactSale.venue}, ${benchmark.exactSale.date}).`,
    );
  } else if (benchmark && benchmark.sampleCount > 0) {
    summaryParts.push(
      `Priced in the ${nicheInfo.niche} niche against ${benchmark.sampleCount} comparable sale${benchmark.sampleCount === 1 ? '' : 's'} (median ${formatUsdPlain(benchmark.medianPrice)}).`,
    );
  } else {
    summaryParts.push(
      `${len}-character ${metrics.pattern.toLowerCase()} on ${tldInfo.label} in the ${nicheInfo.niche} niche.`,
    );
  }
  if (keywordSignal.keywordUsed && keywordSignal.keywordAvg) {
    summaryParts.push(
      `Market data records ${keywordSignal.totalSales.toLocaleString('en-US')} retail sales for "${keywordSignal.keywordUsed}" (${formatUsdPlain(keywordSignal.keywordAvg)} avg).`,
    );
  } else if (calibratedTld.usedLiveTld && calibratedTld.tldAvg) {
    summaryParts.push(
      `Extension ratio calibrated to live ${metrics.tld} retail avg (${formatUsdPlain(calibratedTld.tldAvg)}).`,
    );
  } else if (metrics.hasHyphen || (metrics.hasNumber && !isPureNumeric)) {
    summaryParts.push(
      `Discounted for ${metrics.hasHyphen ? 'hyphens' : 'mixed digits'}, which lower end-user liquidity.`,
    );
  }
  const valuationSummary = summaryParts.join(' ');

  const buyerPersonas = analysis.isGeoService || nicheInfo.isGeoService
    ? ['Local service operators seeking exact-match lead flow', 'Regional marketing agencies', 'Multi-location home/pro service franchises']
    : [`${nicheInfo.niche} startups & operators`, 'Digital brand studios & product launches', 'Domain portfolio investors'];

  const valueDrivers = [
    `${nicheInfo.niche} niche demand`,
    len <= 10 ? `Compact ${len}-character root length` : `Descriptive ${len}-character keyword footprint`,
    ...(benchmark && benchmark.sampleCount > 0
      ? [`${benchmark.sampleCount} comparable sale${benchmark.sampleCount === 1 ? '' : 's'} (median ${formatUsdPlain(benchmark.medianPrice)})`]
      : [tldInfo.label]),
    ...(keywordSignal.keywordUsed && keywordSignal.totalSales > 0
      ? [`Historical liquidity for "${keywordSignal.keywordUsed}" (${keywordSignal.totalSales.toLocaleString('en-US')} sales)`]
      : []),
  ].slice(0, 5);

  const valueRisks = [
    metrics.hasHyphen || (metrics.hasNumber && !isPureNumeric)
      ? 'Hyphens or mixed digits reduce type-in traffic and resale demand'
      : tldLower === '.com'
        ? `End-user retail sale requires a patient buyer; liquid wholesale floor is near ${formatUsdPlain(wholesaleFloor)}`
        : `Non-.com extension (${metrics.tld}) trades at ~${Math.round(effectiveTldMult * 100)}% of .com`,
  ];

  const monetizationAngles = analysis.isGeoService || nicheInfo.isGeoService
    ? ['Local lead-generation site & call tracking', 'Direct outbound sale to top regional businesses']
    : [`Flagship ${nicheInfo.niche} brand`, 'Outbound sale to funded niche companies'];

  const comparablePatterns = [
    {
      archetype: `${nicheInfo.niche} (${metrics.tld})`,
      priceBand: `${formatUsdPlain(estimatedValueLow)} – ${formatUsdPlain(estimatedValueHigh)}`,
      note: `End-user retail target based on ${benchmark?.sampleCount ?? 0} comps and ${confidenceLevel.toLowerCase()}-confidence market signals.`,
    },
    {
      archetype: 'Wholesale / Liquid Auction Floor',
      priceBand: `${formatUsdPlain(wholesaleFloor)} – ${formatUsdPlain(Math.max(wholesaleFloor, roundAftermarketUsd(estimatedValueLow * 0.65)))}`,
      note: 'Typical investor-to-investor resale band at expired auctions or quick-sale venues.',
    },
  ];

  return {
    metrics,
    valuationBreakdown,
    comparableMatches,
    appraisal: {
      domain: cleanDomain,
      estimatedValueLow,
      estimatedValueMid,
      estimatedValueHigh,
      tier,
      overallScore,
      brandScore,
      seoCommercialScore,
      liquidityScore,
      tldPowerScore,
      radioTestScore,
      valuationSummary,
      buyerPersonas,
      valueDrivers,
      valueRisks,
      monetizationAngles,
      comparablePatterns,
    },
  };
}

export function computeDeterministicAppraisal(normalizedDomain: string): {
  appraisal: DomainAppraisal;
  metrics: AppraisalMetrics;
  valuationBreakdown: ValuationBreakdown;
  comparableMatches: ComparableMatch[];
} {
  return computeMarketCalibratedAppraisal(normalizedDomain);
}
