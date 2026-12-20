import {
  GEO_CITIES,
  GEO_JOBS,
  NICHE_RELATED_WORDS,
  TWO_WORD_POWER_WORDS,
  type AppraisalMetrics,
  type AppraisalTier,
  type DomainAppraisal,
} from './domainTypes.ts';

export const MULTI_PART_TLDS: ReadonlySet<string> = new Set([
  '.co.uk', '.org.uk', '.me.uk', '.ltd.uk', '.plc.uk', '.ac.uk', '.gov.uk',
  '.com.au', '.net.au', '.org.au', '.edu.au',
  '.co.nz', '.net.nz', '.org.nz',
  '.co.in', '.net.in', '.org.in', '.firm.in', '.gen.in', '.ind.in',
  '.co.jp', '.ne.jp', '.or.jp', '.ac.jp',
  '.com.br', '.net.br', '.org.br',
  '.com.mx', '.org.mx', '.net.mx',
  '.com.sg', '.org.sg', '.net.sg',
  '.com.hk', '.org.hk', '.net.hk',
  '.com.tw', '.org.tw', '.net.tw',
  '.com.tr', '.org.tr', '.net.tr',
  '.com.ar', '.com.co', '.com.pe', '.com.cl',
  '.co.za', '.org.za', '.net.za',
  '.co.il', '.org.il',
  '.co.kr', '.or.kr',
  '.co.id', '.or.id',
  '.co.th', '.in.th',
  '.com.cn', '.net.cn', '.org.cn',
  '.com.my', '.com.ph', '.com.ua', '.com.eg', '.com.sa', '.com.ae', '.co.ae',
  '.co.ke', '.com.ng', '.com.pk', '.com.vn', '.com.pl',
  '.eu.com', '.uk.com', '.us.com', '.de.com',
]);

export function splitDomainWithTld(domain: string): { root: string; tld: string } {
  const clean = normalizeAppraisalDomain(domain);
  const parts = clean.split('.').filter(Boolean);
  if (parts.length < 2) return { root: clean, tld: '' };

  if (parts.length >= 3) {
    const lastTwo = `.${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
    if (MULTI_PART_TLDS.has(lastTwo)) {
      return {
        root: parts[parts.length - 3],
        tld: lastTwo,
      };
    }
  }

  return {
    root: parts[parts.length - 2],
    tld: `.${parts[parts.length - 1]}`,
  };
}

export function normalizeAppraisalDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '')
    .replace(/\.+$/, '')
    .replace(/\s+/g, '');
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

const CITY_SET: Set<string> = new Set(
  Object.values(GEO_CITIES)
    .flat()
    .map((c) => c.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter((w) => w.length >= 3)
);

const SERVICE_SET: Set<string> = new Set(
  GEO_JOBS.flatMap((job) => {
    const cleanFull = job.toLowerCase().replace(/[^a-z0-9]/g, '');
    const tokens = job
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.replace(/[^a-z0-9]/g, ''))
      .filter((t) => t.length >= 3);
    return [cleanFull, ...tokens];
  }).filter((w) => w.length >= 3)
);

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

export function computeDeterministicAppraisal(normalizedDomain: string): {
  appraisal: DomainAppraisal;
  metrics: AppraisalMetrics;
} {
  const cleanDomain = normalizeAppraisalDomain(normalizedDomain);
  const metrics = computeAppraisalMetrics(cleanDomain);
  const analysis = analyzeRoot(metrics.root);
  const tldLower = metrics.tld.toLowerCase();
  const tldInfo = resolveTldConfig(tldLower);

  const len = metrics.length;
  const twoRecognizedWords =
    analysis.matchedParts.length === 2 &&
    (HIGH_VALUE_KEYWORDS.has(analysis.matchedParts[0]) ||
      CITY_SET.has(analysis.matchedParts[0]) ||
      SERVICE_SET.has(analysis.matchedParts[0])) &&
    (HIGH_VALUE_KEYWORDS.has(analysis.matchedParts[1]) ||
      CITY_SET.has(analysis.matchedParts[1]) ||
      SERVICE_SET.has(analysis.matchedParts[1]));

  const isPureNumeric = /^\d+$/.test(metrics.root);
  const isRepeatingTwoLetter =
    len === 2 && /^[a-z]{2}$/.test(metrics.root) && metrics.root[0] === metrics.root[1];

  // Base .com equivalent valuation before extension & penalties
  let baseComValue = 180;

  if (isPureNumeric) {
    // Numeric domains trade as liquid global assets rather than penalized mixed strings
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
      baseComValue = 16500;
    } else if (twoRecognizedWords) {
      baseComValue = 4800;
    } else if (analysis.pronounceability >= 0.72) {
      baseComValue = 2400;
    } else if (analysis.pronounceability >= 0.52) {
      baseComValue = 1150;
    } else {
      baseComValue = 420;
    }
  } else if (len <= 10 && !metrics.hasHyphen && !metrics.hasNumber) {
    if (analysis.isExactKeyword) {
      baseComValue = 8200;
    } else if (analysis.isGeoService) {
      baseComValue = 3900;
    } else if (twoRecognizedWords) {
      baseComValue = 3200;
    } else if (analysis.matchedParts.length === 2 && analysis.pronounceability >= 0.6) {
      baseComValue = 1450;
    } else if (analysis.pronounceability >= 0.72) {
      baseComValue = 1200;
    } else if (analysis.pronounceability >= 0.5) {
      baseComValue = 480;
    } else {
      baseComValue = 140;
    }
  } else if (len <= 15) {
    if (analysis.isGeoService) {
      baseComValue = 2900;
    } else if (twoRecognizedWords) {
      baseComValue = 1950;
    } else if (analysis.isExactKeyword) {
      baseComValue = 2400;
    } else if (analysis.matchedParts.length === 2) {
      baseComValue = 750;
    } else {
      baseComValue = analysis.pronounceability >= 0.65 ? 240 : 95;
    }
  } else {
    if (analysis.isGeoService) {
      baseComValue = 1250;
    } else if (twoRecognizedWords) {
      baseComValue = 680;
    } else {
      baseComValue = Math.max(40, 180 - (len - 15) * 14);
    }
  }

  // Penalties for hyphens & mixed alphanumeric numbers (pure numeric domains already calibrated above)
  let structureMultiplier = 1.0;
  if (metrics.hasHyphen) structureMultiplier *= analysis.hasDoubleHyphen ? 0.14 : 0.24;
  if (metrics.hasNumber && !isPureNumeric) structureMultiplier *= analysis.digitCount > 2 ? 0.22 : 0.38;

  // Deterministic tie-breaker within +/- 12% so similar domains stay differentiated yet fixed forever
  const deterministicJitter = 0.88 + hashFraction(`alfa-val:${cleanDomain}`) * 0.24;

  const rawMid = baseComValue * tldInfo.multiplier * structureMultiplier * deterministicJitter;
  const estimatedValueMid = roundAftermarketUsd(rawMid);
  const estimatedValueLow = Math.min(
    estimatedValueMid,
    Math.max(10, roundAftermarketUsd(estimatedValueMid * 0.56))
  );
  const estimatedValueHigh = Math.max(
    estimatedValueMid,
    roundAftermarketUsd(estimatedValueMid * 1.82)
  );
  const tier = resolveTier(estimatedValueMid);

  // Deterministic component scores (1-99)
  const lengthScore =
    len <= 4 ? 95 : len <= 6 ? 88 : len <= 9 ? 80 : len <= 12 ? 70 : len <= 15 ? 58 : 42;
  const radioTestScore = clampScore(
    isPureNumeric
      ? (len <= 4 ? 86 : len === 5 ? 70 : 54) - (metrics.hasHyphen ? 24 : 0)
      : analysis.pronounceability * 72 +
          (metrics.hasHyphen ? -24 : 16) +
          (metrics.hasNumber ? -18 : 10) +
          (len <= 10 ? 6 : -6)
  );
  const tldPowerScore = tldInfo.score;
  const brandScore = clampScore(
    lengthScore * 0.34 +
      radioTestScore * 0.36 +
      tldPowerScore * 0.2 +
      (analysis.isExactKeyword || twoRecognizedWords ? 14 : isPureNumeric && len <= 4 ? 10 : 4) -
      (metrics.hasHyphen ? 18 : 0) -
      (metrics.hasNumber && !isPureNumeric ? 14 : 0)
  );
  const seoCommercialScore = clampScore(
    (analysis.isGeoService
      ? 88
      : analysis.isExactKeyword
        ? 84
        : twoRecognizedWords
          ? 78
          : isPureNumeric && len <= 4
            ? 62
            : analysis.matchedParts.length === 2
              ? 64
              : 44) *
      0.7 +
      tldPowerScore * 0.3 -
      (metrics.hasHyphen ? 10 : 0)
  );
  const liquidityScore = clampScore(
    tldPowerScore * 0.42 +
      lengthScore * 0.32 +
      (isPureNumeric && len <= 4
        ? 26
        : analysis.isExactKeyword || analysis.isGeoService || twoRecognizedWords
          ? 24
          : analysis.pronounceability * 18) -
      (metrics.hasHyphen ? 22 : 0) -
      (metrics.hasNumber && !isPureNumeric ? 16 : 0)
  );
  const overallScore = clampScore(
    brandScore * 0.35 + seoCommercialScore * 0.3 + liquidityScore * 0.2 + tldPowerScore * 0.15
  );

  // Deterministic concise 1-sentence valuationSummary aligned to the exact price & tier
  let valuationSummary = '';
  if (isPureNumeric) {
    valuationSummary = `Pure ${len}-digit numeric ${tldInfo.label} prized across global markets for scarcity, recall, and cross-language liquidity.`;
  } else if (analysis.isGeoService) {
    valuationSummary = `Exact-match local service ${metrics.tld} combining "${analysis.matchedParts.join(' + ')}" with strong buyer-intent SEO and direct lead-generation demand.`;
  } else if (len <= 4 && !metrics.hasHyphen && !metrics.hasNumber) {
    valuationSummary = `Scarce ${len}-character ${tldInfo.label} prized by founders and domain investors for instant recall and compact branding.`;
  } else if (twoRecognizedWords) {
    valuationSummary = `Clean two-word compound ("${analysis.matchedParts[0]}" + "${analysis.matchedParts[1]}") on ${tldInfo.label} with clear commercial positioning.`;
  } else if (analysis.isExactKeyword) {
    valuationSummary = `Direct category keyword on ${tldInfo.label} offering immediate authority, type-in trust, and strong B2B buyer appeal.`;
  } else if (metrics.hasHyphen || metrics.hasNumber) {
    valuationSummary = `Structurally discounted ${len}-character ${metrics.tld} domain where ${metrics.hasHyphen ? 'hyphens' : 'digits'} limit mainstream end-user liquidity.`;
  } else if (analysis.pronounceability >= 0.65 && len <= 9) {
    valuationSummary = `Pronounceable ${len}-character ${tldInfo.label} brandable suited for a modern startup seeking a memorable, clean identity.`;
  } else {
    valuationSummary = `${len}-character ${tldInfo.label} name positioned in the ${tier} tier based on extension authority, readability, and commercial appeal.`;
  }

  const buyerPersonas = analysis.isGeoService
    ? ['Local service operators seeking exact-match lead flow', 'Regional marketing agencies', 'Multi-location home/pro service franchises']
    : ['Venture-backed startups & SaaS teams', 'Digital brand studios & product launches', 'Domain portfolio investors'];

  const valueDrivers = [
    tldInfo.label,
    len <= 10 ? `Compact ${len}-character root length` : `Descriptive ${len}-character keyword footprint`,
    radioTestScore >= 75 ? 'High spoken clarity (passes the radio test)' : 'Distinct niche positioning',
  ];

  const valueRisks = [
    metrics.hasHyphen || metrics.hasNumber
      ? 'Hyphens or digits reduce type-in traffic and resale demand'
      : tldLower === '.com'
        ? 'End-user sale timeline depends on finding the right motivated buyer'
        : `Non-.com extension (${metrics.tld}) trades at a discount relative to .com`,
  ];

  const monetizationAngles = analysis.isGeoService
    ? ['Local lead-generation site & call tracking', 'Direct outbound sale to top regional businesses']
    : ['Primary flagship company brand', 'Outbound acquisition to funded category startups'];

  const comparablePatterns = [
    {
      archetype: `${metrics.pattern} (${metrics.tld})`,
      priceBand: `$${estimatedValueLow.toLocaleString('en-US')} – $${estimatedValueHigh.toLocaleString('en-US')}`,
      note: `Reflects typical aftermarket appetite for ${len}-character ${metrics.tld} assets of similar clarity.`,
    },
    {
      archetype: analysis.isGeoService ? 'City + Service Lead-Gen Asset' : 'Brandable Startup Domain',
      priceBand: `$${Math.max(250, roundAftermarketUsd(estimatedValueMid * 0.6)).toLocaleString('en-US')} – $${roundAftermarketUsd(estimatedValueMid * 1.6).toLocaleString('en-US')}`,
      note: 'Comparable end-user pricing tier for clean, commercial naming.',
    },
  ];

  return {
    metrics,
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
