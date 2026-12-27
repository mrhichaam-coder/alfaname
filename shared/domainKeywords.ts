import {
  GEO_CITIES,
  GEO_JOBS,
  NICHE_RELATED_WORDS,
  TWO_WORD_POWER_WORDS,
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

export type DomainNiche =
  | 'AI & Data'
  | 'Finance & Fintech'
  | 'Health & Wellness'
  | 'Real Estate & Home'
  | 'SaaS & Tech'
  | 'Marketing & Agency'
  | 'E-Commerce & Retail'
  | 'Gaming & Betting'
  | 'Local Service / Geo'
  | 'Travel & Hospitality'
  | 'Community & Events'
  | 'Pets & Lifestyle'
  | 'Numeric'
  | 'Short Brandable'
  | 'General Brandable';

const NICHE_LEXICON: Array<{ niche: DomainNiche; words: readonly string[] }> = [
  {
    niche: 'AI & Data',
    words: [
      'ai', 'ml', 'gpt', 'bot', 'llm', 'neural', 'data', 'algo', 'agent', 'causal',
      'intelligence', 'corral', 'analytics', 'analytica', 'model', 'vector', 'quantum',
      'quant', 'automation', 'compute', 'prompt', 'vision', 'robot', 'robotics', 'tensor',
      'cyber', 'cloud', 'node', 'cipher',
    ],
  },
  {
    niche: 'Finance & Fintech',
    words: [
      'pay', 'fintech', 'finance', 'bank', 'cash', 'coin', 'token', 'tokens', 'crypto',
      'loan', 'loans', 'credit', 'debt', 'tax', 'fund', 'funds', 'wealth', 'invest',
      'revalued', 'value', 'equity', 'capital', 'dollar', 'money', 'voucher', 'gold',
      'trade', 'trading', 'yield', 'ledger', 'vault', 'insure', 'insurance', 'mortgage',
      'wallet', 'swap', 'defi', 'mint', 'bill', 'invoice', 'payroll', 'hold',
    ],
  },
  {
    niche: 'Health & Wellness',
    words: [
      'health', 'med', 'medical', 'clinic', 'doctor', 'dental', 'dentist', 'care',
      'spa', 'wellness', 'vital', 'zen', 'yoga', 'fit', 'fitness', 'gym', 'bio',
      'therapy', 'rehab', 'pharma', 'cure', 'nutrition', 'diet', 'sleep', 'mind',
      'skin', 'beauty', 'smile', 'aquarian', 'holistic', 'calm', 'ergo', 'ortho',
      'pure', 'clean', 'heal', 'nurse', 'lab', 'labs',
    ],
  },
  {
    niche: 'Real Estate & Home',
    words: [
      'home', 'homes', 'house', 'houses', 'realty', 'estate', 'property', 'properties',
      'rent', 'rental', 'rentals', 'lease', 'loft', 'condo', 'acres', 'land', 'roof',
      'roofing', 'timber', 'build', 'builder', 'solar', 'seat', 'furniture', 'decor',
      'garden', 'lawn', 'yard', 'brick', 'arch', 'nest', 'haven', 'kitchen', 'bath',
      'floor', 'tile', 'move', 'moving', 'storage', 'dream', 'dreams',
    ],
  },
  {
    niche: 'Gaming & Betting',
    words: [
      'bet', 'bets', 'betting', 'casino', 'poker', 'odds', 'wager', 'igaming', 'game',
      'games', 'gaming', 'play', 'esports', 'tournament', 'sport', 'sports', 'rogue',
      'mob', 'arcade', 'slot', 'slots', 'win', 'winner', 'jackpot', 'quest', 'gg',
    ],
  },
  {
    niche: 'Marketing & Agency',
    words: [
      'marketing', 'agency', 'brand', 'branded', 'branding', 'seo', 'ads', 'media',
      'studio', 'creative', 'design', 'pr', 'growth', 'striker', 'funnel', 'leads',
      'lead', 'social', 'content', 'copy', 'press', 'voice', 'campaign', 'digital',
      'consulting', 'advisory',
    ],
  },
  {
    niche: 'Travel & Hospitality',
    words: [
      'travel', 'trip', 'tour', 'tours', 'hotel', 'hotels', 'stay', 'guest', 'guests',
      'rate', 'rates', 'flight', 'flights', 'fly', 'jet', 'cruise', 'booking', 'book',
      'host', 'roam', 'atlas', 'camp', 'resort', 'villa', 'coast', 'city', 'guide',
      'level', 'gear', 'luggage', 'auto', 'car', 'cars', 'ride', 'taxi', 'limo',
    ],
  },
  {
    niche: 'Community & Events',
    words: [
      'club', 'clubs', 'event', 'events', 'friend', 'friends', 'global', 'social',
      'group', 'guild', 'crew', 'tribe', 'meet', 'forum', 'network', 'circle',
      'chat', 'talk', 'share', 'hive', 'community', 'ticket', 'tickets', 'crowd',
      'summit', 'conf', 'open', 'ace', 'hub',
    ],
  },
  {
    niche: 'E-Commerce & Retail',
    words: [
      'shop', 'store', 'market', 'mart', 'cart', 'deal', 'deals', 'buy', 'sell',
      'retail', 'outlet', 'bazaar', 'crate', 'goods', 'box', 'pack', 'drop', 'ship',
      'commerce', 'supply', 'stock', 'brand', 'merch', 'gift', 'gifts', 'coupon',
    ],
  },
  {
    niche: 'Pets & Lifestyle',
    words: [
      'pet', 'pets', 'dog', 'dogs', 'cat', 'cats', 'vet', 'pup', 'paw', 'buddy',
      'food', 'cook', 'eat', 'chef', 'coffee', 'cafe', 'bake', 'roast', 'menu',
      'music', 'art', 'film', 'photo', 'video', 'book', 'books', 'kids', 'baby',
      'perfect', 'life', 'style', 'fashion', 'wear', 'lux', 'luxe',
    ],
  },
  {
    niche: 'SaaS & Tech',
    words: [
      'app', 'apps', 'saas', 'software', 'tech', 'stack', 'sync', 'flow', 'grid',
      'core', 'base', 'link', 'dev', 'code', 'api', 'crm', 'erp', 'web', 'site',
      'mail', 'host', 'fast', 'speed', 'pulse', 'signal', 'forge', 'shift', 'scale',
      'smart', 'next', 'pro', 'tool', 'tools', 'desk', 'kit', 'work', 'works', 'team',
      'track', 'scout', 'pilot', 'dash', 'hub', 'ev', 'portal', 'engine', 'ware',
    ],
  },
];

export const CITY_WORD_SET: ReadonlySet<string> = new Set(
  Object.values(GEO_CITIES)
    .flat()
    .map((c) => c.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter((w) => w.length >= 3),
);

export const SERVICE_WORD_SET: ReadonlySet<string> = new Set(
  GEO_JOBS.flatMap((job) => {
    const cleanFull = job.toLowerCase().replace(/[^a-z0-9]/g, '');
    const tokens = job
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.replace(/[^a-z0-9]/g, ''))
      .filter((t) => t.length >= 3);
    return [cleanFull, ...tokens];
  }).filter((w) => w.length >= 3),
);

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'my', 'your', 'our', 'a', 'an', 'is', 'it', 'go', 'get',
]);

// Combined vocabulary for accurate compound word splitting
export const SEGMENTATION_WORDS: ReadonlySet<string> = new Set([
  ...TWO_WORD_POWER_WORDS.map((w) => w.toLowerCase().replace(/[^a-z]/g, '')),
  ...Object.values(NICHE_RELATED_WORDS)
    .flat()
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, '')),
  ...NICHE_LEXICON.flatMap((entry) => entry.words),
  ...CITY_WORD_SET,
  ...SERVICE_WORD_SET,
  'open', 'close', 'new', 'old', 'big', 'top', 'best', 'first', 'last', 'one', 'two',
  'eight', 'nine', 'zero', 'plus', 'star', 'fire', 'blue', 'red', 'green', 'black',
  'white', 'gold', 'silver', 'dark', 'light', 'bright', 'sweet', 'fresh', 'hot', 'cold',
  'real', 'true', 'pure', 'safe', 'sure', 'easy', 'fair', 'rich', 'wise', 'high', 'low',
  'free', 'live', 'fast', 'quick', 'swift', 'bold', 'peak', 'edge', 'prime', 'clear',
  'super', 'ultra', 'mega', 'micro', 'meta', 'neo', 'eco', 'geo', 'bio', 'auto', 'omni',
  'otto', 'alto', 'aqua', 'aquarian', 'level', 'timber', 'buddy', 'smile', 'perfect',
  'rogue', 'house', 'dream', 'dreams', 'center', 'centers', 'voucher', 'guest', 'rates',
  'rate', 'voice', 'our', 'your', 'my', 'the', 'of', 'club', 'health', 'value', 'revalued',
  'sport', 'pay', 'branded', 'agency', 'striker', 'marketing', 'causal', 'intelligence',
  'event', 'events', 'smart', 'spa', 'home', 'next', 'dollar', 'corral', 'pet', 'play',
  'mob', 'global', 'friend', 'friends', 'ergo', 'seat', 'hold', 'alba', 'hub', 'market',
  'menu', 'app', 'gold', 'adore', 'tournament', 'grid', 'ev', 'alfa', 'alpha', 'beta',
  'fin', 'lex', 'ver', 'zen', 'nova', 'vera', 'lumen', 'aura', 'vibe', 'echo', 'prism',
  'scout', 'pilot', 'craft', 'spark', 'drift', 'orbit', 'nexus', 'boost', 'reach',
  'plumber', 'plumbing', 'lawyer', 'dentist', 'roofing', 'realtor', 'doctor', 'clinic',
  'austin', 'miami', 'denver', 'london', 'dubai', 'paris', 'chicago', 'dallas', 'seattle',
]);

/**
 * Splits a domain root into recognizable component words using dynamic programming.
 * Examples:
 * - "openclub" -> ["open", "club"]
 * - "aquarianhealth" -> ["aquarian", "health"]
 * - "austinplumber" -> ["austin", "plumber"]
 * - "thebrandedagency" -> ["the", "branded", "agency"]
 */
export function segmentDomainRoot(rawRoot: string): string[] {
  const clean = rawRoot.toLowerCase().replace(/[^a-z-]/g, '');
  if (!clean) return [];

  if (clean.includes('-')) {
    return clean
      .split('-')
      .map((part) => part.replace(/[^a-z]/g, ''))
      .filter((part) => part.length >= 2);
  }

  if (clean.length <= 4) {
    return [clean];
  }

  // Exact known word — do not split
  if (SEGMENTATION_WORDS.has(clean)) {
    return [clean];
  }

  const n = clean.length;
  // dp[i] = { score, parts } for clean.slice(0, i)
  const dp: Array<{ score: number; parts: string[] } | null> = new Array(n + 1).fill(null);
  dp[0] = { score: 0, parts: [] };

  for (let i = 0; i < n; i++) {
    const base = dp[i];
    if (!base) continue;

    for (let j = i + 2; j <= n && j - i <= 16; j++) {
      const token = clean.slice(i, j);
      const isKnown = SEGMENTATION_WORDS.has(token);
      if (!isKnown && token.length < 3) continue;

      // Prefer known words, and fewer/longer real words over tiny fragments
      const tokenScore = isKnown
        ? token.length * token.length * 2.2 + 8
        : -(token.length * 1.6 + 6);
      const candidateScore = base.score + tokenScore - 2;

      const existing = dp[j];
      if (!existing || candidateScore > existing.score) {
        dp[j] = {
          score: candidateScore,
          parts: [...base.parts, token],
        };
      }
    }
  }

  const best = dp[n];
  if (!best) return [clean];

  // If the best segmentation contains mostly unknown fragments, return the raw root
  const knownCount = best.parts.filter((p) => SEGMENTATION_WORDS.has(p)).length;
  if (knownCount === 0) return [clean];

  // Keep only parts with length >= 2
  return best.parts.filter((p) => p.length >= 2);
}

/**
 * Extracts ordered, unique NameBio-searchable keywords for a domain.
 * Always prioritizes meaningful commercial words over stop-words and keeps the
 * raw root available as a fallback.
 */
export function extractAppraisalKeywords(domainOrRoot: string): {
  primary: string;
  keywords: string[];
  tokens: string[];
} {
  const { root } = domainOrRoot.includes('.')
    ? splitDomainWithTld(domainOrRoot)
    : { root: domainOrRoot.toLowerCase().trim() };

  const cleanRoot = root.toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!cleanRoot) return { primary: '', keywords: [], tokens: [] };

  const tokens = segmentDomainRoot(cleanRoot);

  // Score tokens so strongest commercial/niche keyword is queried first on NameBio
  const nicheWords = new Set(NICHE_LEXICON.flatMap((entry) => entry.words));
  const scored = tokens
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
    .map((t) => {
      let score = t.length;
      if (nicheWords.has(t)) score += 12;
      if (SERVICE_WORD_SET.has(t)) score += 10;
      if (CITY_WORD_SET.has(t)) score += 4;
      if (SEGMENTATION_WORDS.has(t)) score += 5;
      // Avoid tiny ambiguous suffixes like "ev" or "ed" beating full words
      if (t.length === 2 && !['ai', 'ev', 'hr', 'pr', 'vr', 'ar', 'ml', 'io', 'tx', 'uk'].includes(t)) {
        score -= 8;
      }
      return { token: t, score };
    })
    .sort((a, b) => b.score - a.score);

  const unique: string[] = [];
  const pushUnique = (val: string) => {
    const clean = val.toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!clean || clean.length > 32 || unique.includes(clean)) return;
    unique.push(clean);
  };

  // Single exact keyword or 4-char/short word: raw root first
  if (tokens.length <= 1 || cleanRoot.length <= 5) {
    pushUnique(cleanRoot);
    for (const s of scored) pushUnique(s.token);
  } else {
    for (const s of scored) pushUnique(s.token);
    pushUnique(cleanRoot);
  }

  return {
    primary: unique[0] ?? cleanRoot,
    keywords: unique.slice(0, 4),
    tokens,
  };
}

/**
 * Classifies a domain into its primary market niche using segmented keywords,
 * geo/service detection, numeric/short pattern rules, and TLD cues.
 */
export function detectDomainNiche(domainOrRoot: string): {
  niche: DomainNiche;
  tokens: string[];
  isGeoService: boolean;
} {
  const { root, tld } = domainOrRoot.includes('.')
    ? splitDomainWithTld(domainOrRoot)
    : { root: domainOrRoot.toLowerCase().trim(), tld: '' };

  const cleanRoot = root.toLowerCase();
  if (/^\d+$/.test(cleanRoot)) {
    return { niche: 'Numeric', tokens: [cleanRoot], isGeoService: false };
  }

  const tokens = segmentDomainRoot(cleanRoot);
  const hasCity = tokens.some((t) => CITY_WORD_SET.has(t));
  const hasService = tokens.some((t) => SERVICE_WORD_SET.has(t));
  const isGeoService = hasCity && hasService;

  if (isGeoService) {
    return { niche: 'Local Service / Geo', tokens, isGeoService: true };
  }

  // Score each niche by keyword matches
  const tldClean = tld.replace(/^\./, '').toLowerCase();
  let bestNiche: DomainNiche | null = null;
  let bestScore = 0;

  for (const entry of NICHE_LEXICON) {
    let score = 0;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (entry.words.includes(tok)) {
        const isHeadNoun = tokens.length > 1 && i === tokens.length - 1;
        score += (tok.length >= 4 ? 3 : 2) + (isHeadNoun ? 1.5 : 0);
      }
    }
    // Slight TLD tie-breaker (e.g. .ai -> AI & Data, .tax -> Finance, .health -> Health)
    if (entry.niche === 'AI & Data' && (tldClean === 'ai' || tldClean === 'data' || tldClean === 'bot')) {
      score += 3;
    } else if (entry.niche === 'Finance & Fintech' && ['tax', 'pay', 'bank', 'cash', 'finance', 'fund', 'money', 'plus'].includes(tldClean) && score > 0) {
      score += 2;
    } else if (entry.niche === 'Health & Wellness' && ['health', 'care', 'bio', 'clinic', 'dental', 'fit'].includes(tldClean)) {
      score += 3;
    } else if (entry.niche === 'E-Commerce & Retail' && ['shop', 'store', 'market'].includes(tldClean)) {
      score += 2;
    } else if (entry.niche === 'Gaming & Betting' && ['gg', 'games', 'bet'].includes(tldClean)) {
      score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestNiche = entry.niche;
    }
  }

  if (bestNiche && bestScore >= 2) {
    return { niche: bestNiche, tokens, isGeoService: false };
  }

  if (/^[a-z]+$/.test(cleanRoot) && cleanRoot.length <= 4) {
    return { niche: 'Short Brandable', tokens, isGeoService: false };
  }

  return { niche: 'General Brandable', tokens, isGeoService: false };
}
