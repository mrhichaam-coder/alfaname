import {
  detectDomainNiche,
  extractAppraisalKeywords,
  normalizeAppraisalDomain,
  splitDomainWithTld,
  type DomainNiche,
} from './domainKeywords.ts';

export type ComparableSaleSource = 'reported' | 'namebio-csv';

export interface ComparableSale {
  domain: string;
  price: number;
  date: string;
  venue: string;
  source: ComparableSaleSource;
  category?: string;
  niche?: DomainNiche;
  note?: string;
}

export interface ComparableMatch extends ComparableSale {
  matchReason: string;
  relevanceScore: number;
  detectedNiche: DomainNiche;
}

export interface MarketBenchmark {
  sampleCount: number;
  exactSale: ComparableSale | null;
  medianPrice: number;
  weightedMedianPrice: number;
  minPrice: number;
  maxPrice: number;
  nicheMatchCount: number;
}

/**
 * Verified public domain sales reported in 2026 across Alfa Name sales reports
 * (including December 25, 2026 closings, December 18–20, 2026 GoDaddy/NameBio reports,
 * and headline 2026 market transactions). Users can import additional NameBio CSV
 * exports directly inside the Appraisal tool.
 */
export const REPORTED_DOMAIN_SALES: ComparableSale[] = [
  // Dec 25, 2026 verified aftermarket closings ($116,914 combined volume)
  {
    domain: 'openclub.com',
    price: 19800,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Exact Match .com',
    niche: 'Community & Events',
    note: 'Community & club SaaS',
  },
  {
    domain: 'revalued.com',
    price: 16888,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Brandable .com',
    niche: 'Finance & Fintech',
    note: 'Finance & asset valuation',
  },
  {
    domain: 'aquarianhealth.com',
    price: 8888,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Health .com',
    niche: 'Health & Wellness',
    note: 'Holistic health brand',
  },
  {
    domain: 'voucher.plus',
    price: 7999,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Alternative TLD',
    niche: 'Finance & Fintech',
    note: 'Fintech & rewards',
  },
  {
    domain: 'houseofdreams.com',
    price: 7100,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Multi-Word Real Estate .com',
    niche: 'Real Estate & Home',
    note: 'Luxury properties',
  },
  {
    domain: 'r9bet.com',
    price: 7100,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Alphanumeric Betting .com',
    niche: 'Gaming & Betting',
    note: 'Sports betting',
  },
  {
    domain: 'sportpay.com',
    price: 6005,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Fintech .com',
    niche: 'Finance & Fintech',
    note: 'Sports payments',
  },
  {
    domain: 'ace.cc',
    price: 5400,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: '3-Letter .cc',
    niche: 'Short Brandable',
    note: 'Short dictionary ccTLD',
  },
  {
    domain: 'thebrandedagency.com',
    price: 3900,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Agency .com',
    niche: 'Marketing & Agency',
    note: 'Branding studio',
  },
  {
    domain: 'timberbuddy.com',
    price: 3849,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Home .com',
    niche: 'Real Estate & Home',
    note: 'Lumber, home & tools',
  },
  {
    domain: 'strikermarketing.com',
    price: 3600,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Marketing .com',
    niche: 'Marketing & Agency',
    note: 'Digital growth agency',
  },
  {
    domain: 'causalintelligence.com',
    price: 3600,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'AI & Data .com',
    niche: 'AI & Data',
    note: 'Machine learning & causal AI',
  },
  {
    domain: 'aceevents.com',
    price: 3500,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Events .com',
    niche: 'Community & Events',
    note: 'Ticketing & event planning',
  },
  {
    domain: 'ottoalto.com',
    price: 3495,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Brandable .com',
    niche: 'General Brandable',
    note: 'Global brandable',
  },
  {
    domain: 'smartspa.com',
    price: 2802,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Wellness .com',
    niche: 'Health & Wellness',
    note: 'Spa & relaxation',
  },
  {
    domain: 'smilehome.com',
    price: 2550,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Home .com',
    niche: 'Real Estate & Home',
    note: 'Home & dental crossover',
  },
  {
    domain: 'nextdollar.org',
    price: 2488,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Finance .org',
    niche: 'Finance & Fintech',
    note: 'Personal finance',
  },
  {
    domain: 'corral.ai',
    price: 2337,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: '1-Word .ai',
    niche: 'AI & Data',
    note: 'AI infrastructure',
  },
  {
    domain: 'guestrates.com',
    price: 2199,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Travel .com',
    niche: 'Travel & Hospitality',
    note: 'Hospitality pricing',
  },
  {
    domain: 'gorogue.org',
    price: 1800,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word .org',
    niche: 'Gaming & Betting',
    note: 'Indie gaming community',
  },
  {
    domain: 'petperfect.com',
    price: 1778,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Pet .com',
    niche: 'Pets & Lifestyle',
    note: 'Pet care & supplies',
  },
  {
    domain: 'playmob.com',
    price: 1520,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Gaming .com',
    niche: 'Gaming & Betting',
    note: 'Mobile gaming publisher',
  },
  {
    domain: 'leveleight.com',
    price: 1477,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Brand .com',
    niche: 'Travel & Hospitality',
    note: 'Travel gear & lifestyle',
  },
  {
    domain: 'globalfriends.com',
    price: 1325,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word Social .com',
    niche: 'Community & Events',
    note: 'Community network',
  },
  {
    domain: 'purefast.com',
    price: 1288,
    date: '2026-12-25',
    venue: 'Aftermarket',
    source: 'reported',
    category: 'Two-Word SaaS .com',
    niche: 'SaaS & Tech',
    note: 'Speed & logistics',
  },

  // Dec 18–20, 2026 verified GoDaddy / DropCatch / Dynadot / NameBio sales
  {
    domain: 'bb.at',
    price: 30526,
    date: '2026-12-18',
    venue: 'NameBio Report',
    source: 'reported',
    category: '2-Letter ccTLD',
    niche: 'Short Brandable',
    note: 'Repeating 2-letter Austrian ccTLD',
  },
  {
    domain: '5308.com',
    price: 21428,
    date: '2026-12-20',
    venue: 'GoDaddy Auctions',
    source: 'reported',
    category: '4-Digit Numeric .com',
    niche: 'Numeric',
    note: '166 bids · ~24 years old',
  },
  {
    domain: 'marketx.com',
    price: 16050,
    date: '2026-12-18',
    venue: 'Dynadot',
    source: 'reported',
    category: 'Brandable .com',
    niche: 'E-Commerce & Retail',
    note: '7-letter root + X modifier',
  },
  {
    domain: 'ourvoice.com',
    price: 10051,
    date: '2026-12-18',
    venue: 'DropCatch',
    source: 'reported',
    category: 'Two-Word .com',
    niche: 'Marketing & Agency',
    note: 'Exact-match two-word phrase',
  },
  {
    domain: 'menuapp.com',
    price: 5040,
    date: '2026-12-20',
    venue: 'GoDaddy',
    source: 'reported',
    category: 'Two-Word SaaS .com',
    niche: 'SaaS & Tech',
    note: 'Hospitality SaaS tool',
  },
  {
    domain: 'goldcenters.com',
    price: 4949,
    date: '2026-12-20',
    venue: 'Afternic',
    source: 'reported',
    category: 'Two-Word Finance .com',
    niche: 'Finance & Fintech',
    note: 'Precious metals & finance',
  },
  {
    domain: 'friendai.com',
    price: 3383,
    date: '2026-12-20',
    venue: 'Namecheap',
    source: 'reported',
    category: 'Keyword + AI .com',
    niche: 'AI & Data',
    note: 'Companion AI brand',
  },
  {
    domain: 'ergoseat.com',
    price: 1327,
    date: '2026-12-20',
    venue: 'GoDaddy',
    source: 'reported',
    category: 'Product Brand .com',
    niche: 'Real Estate & Home',
    note: 'Ergonomic seating product',
  },
  {
    domain: 'openhold.com',
    price: 716,
    date: '2026-12-20',
    venue: 'GoDaddy',
    source: 'reported',
    category: 'Two-Word Brand .com',
    niche: 'Finance & Fintech',
    note: 'Wholesale 8-letter tech/fintech',
  },
  {
    domain: 'albahub.com',
    price: 491,
    date: '2026-12-20',
    venue: 'GoDaddy',
    source: 'reported',
    category: 'Short Compound .com',
    niche: 'SaaS & Tech',
    note: 'Wholesale 7-letter platform name',
  },
  {
    domain: 'klpm.com',
    price: 468,
    date: '2026-12-20',
    venue: 'GoDaddy',
    source: 'reported',
    category: '4-Letter .com',
    niche: 'Short Brandable',
    note: 'Wholesale LLLL.com floor',
  },
  {
    domain: 'provention.com',
    price: 401,
    date: '2026-12-20',
    venue: 'GoDaddy',
    source: 'reported',
    category: 'Blended Dictionary .com',
    niche: 'Health & Wellness',
    note: 'Wholesale auction close',
  },

  // Flagship 2026 reported high-end transactions (matched mainly for ultra-premium/short peers)
  {
    domain: 'eco.ai',
    price: 850000,
    date: '2026-12',
    venue: 'DomainBooth / Atom',
    source: 'reported',
    category: '3-Letter Dictionary .ai',
    niche: 'AI & Data',
  },
  {
    domain: 'sunpay.com',
    price: 224999,
    date: '2026-12',
    venue: 'Afternic',
    source: 'reported',
    category: 'Two-Word Fintech .com',
    niche: 'Finance & Fintech',
  },
  {
    domain: 'mdn.com',
    price: 200000,
    date: '2026-12',
    venue: 'Atom.com',
    source: 'reported',
    category: '3-Letter .com',
    niche: 'Short Brandable',
  },
  {
    domain: 'zivo.com',
    price: 190000,
    date: '2026-12',
    venue: 'Sedo',
    source: 'reported',
    category: '4-Letter Pronounceable .com',
    niche: 'Short Brandable',
  },
  {
    domain: 'aprentis.com',
    price: 125000,
    date: '2026-12',
    venue: 'DomainMarket',
    source: 'reported',
    category: 'Brandable .com',
    niche: 'General Brandable',
  },
  {
    domain: 'tokens.com',
    price: 5000000,
    date: '2026',
    venue: 'ATM Holdings / Lumis',
    source: 'reported',
    category: '1-Word Category .com',
    niche: 'Finance & Fintech',
  },
  {
    domain: 'green.com',
    price: 7500000,
    date: '2026',
    venue: 'ATM Holdings',
    source: 'reported',
    category: '1-Word Dictionary .com',
    niche: 'General Brandable',
  },
  {
    domain: 'club.com',
    price: 10000000,
    date: '2026',
    venue: 'ATM Holdings / Hilco',
    source: 'reported',
    category: '1-Word Dictionary .com',
    niche: 'Community & Events',
  },
  {
    domain: 'ai.com',
    price: 70000000,
    date: '2026',
    venue: 'Private Brokered',
    source: 'reported',
    category: '2-Letter Ultra-Premium .com',
    niche: 'AI & Data',
  },
  {
    domain: 'shop.com',
    price: 99000000,
    date: '2026-11',
    venue: 'Private (Shopify Filing)',
    source: 'reported',
    category: '1-Word Ultra-Premium .com',
    niche: 'E-Commerce & Retail',
  },
];

const SIMPLE_DOMAIN_REGEX = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const MAX_IMPORTED_SALES = 2000;

function normalizeSaleDomain(raw: string): string {
  return normalizeAppraisalDomain(raw).replace(/^['"`]+|['"`]+$/g, '');
}

function splitDomain(domain: string): { root: string; tld: string } {
  return splitDomainWithTld(domain);
}

function sanitizeTextField(raw: string, maxLen = 80): string {
  return raw
    .replace(/^[=+\-@\t\r]+/, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maxLen);
}

/** Parses a single CSV line handling double-quoted fields and escaped quotes. */
function parseCsvLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function parseUsdPrice(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0 || num > 1_000_000_000) return NaN;
  return Math.round(num);
}

/**
 * Parses CSV or TSV text exported from NameBio (or custom comparable sales sheets).
 * Supports flexible column headers: Domain, Price/Sale Price/Amount, Date/Sale Date, Venue/Marketplace.
 */
export function parseNameBioCsv(rawText: string): {
  sales: ComparableSale[];
  skippedCount: number;
} {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return { sales: [], skippedCount: 0 };
  }

  const firstLine = lines[0];
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const isMultiSpace = tabCount === 0 && commaCount === 0 && /\s{2,}/.test(firstLine);
  const splitLine = (line: string): string[] =>
    isMultiSpace
      ? line.split(/\s{2,}/).map((cell) => cell.trim())
      : parseCsvLine(line, tabCount > commaCount ? '\t' : ',');

  const headerCells = splitLine(firstLine).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, ''),
  );

  const findCol = (candidates: string[]) =>
    headerCells.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const domainIdxHeader = findCol(['domain', 'name', 'url']);
  const priceIdxHeader = findCol(['price', 'amount', 'sold', 'usd', 'value']);
  const dateIdxHeader = findCol(['date', 'solddate', 'year', 'closed']);
  const venueIdxHeader = findCol(['venue', 'marketplace', 'platform', 'source', 'registrar']);

  const hasHeader = domainIdxHeader >= 0 && priceIdxHeader >= 0;
  const startRow = hasHeader ? 1 : 0;

  const domainIdx = hasHeader ? domainIdxHeader : 0;
  const priceIdx = hasHeader ? priceIdxHeader : 1;
  const dateIdx = hasHeader ? dateIdxHeader : 2;
  const venueIdx = hasHeader ? venueIdxHeader : 3;

  const seen = new Set<string>();
  const sales: ComparableSale[] = [];
  let skippedCount = 0;

  for (let i = startRow; i < lines.length && sales.length < MAX_IMPORTED_SALES; i++) {
    const cells = splitLine(lines[i]);
    const domain = normalizeSaleDomain(cells[domainIdx] ?? '');
    const price = parseUsdPrice(cells[priceIdx] ?? '');

    if (!domain || !SIMPLE_DOMAIN_REGEX.test(domain) || Number.isNaN(price)) {
      skippedCount++;
      continue;
    }

    const date = dateIdx >= 0 ? sanitizeTextField(cells[dateIdx] ?? '', 24) || 'Imported' : 'Imported';
    const venue = venueIdx >= 0 ? sanitizeTextField(cells[venueIdx] ?? '', 48) || 'NameBio CSV' : 'NameBio CSV';

    const dedupeKey = `${domain}|${price}|${date}`;
    if (seen.has(dedupeKey)) {
      skippedCount++;
      continue;
    }
    seen.add(dedupeKey);

    sales.push({
      domain,
      price,
      date,
      venue,
      source: 'namebio-csv',
      niche: detectDomainNiche(domain).niche,
    });
  }

  return { sales, skippedCount };
}

function classifyRoot(root: string): {
  isPureNumeric: boolean;
  isAllLetters: boolean;
  hasHyphen: boolean;
  len: number;
} {
  return {
    isPureNumeric: /^\d+$/.test(root),
    isAllLetters: /^[a-z]+$/.test(root),
    hasHyphen: root.includes('-'),
    len: root.length,
  };
}

function getCommonTokenScore(
  targetTokens: string[],
  saleTokens: string[],
  aRoot: string,
  bRoot: string,
): { score: number; shared: string | null } {
  // Exact meaningful word match first (e.g. "club", "health", "pay", "home")
  const meaningfulTarget = targetTokens.filter((t) => t.length >= 3);
  const saleTokenSet = new Set(saleTokens.filter((t) => t.length >= 3));
  for (const tok of meaningfulTarget) {
    if (saleTokenSet.has(tok)) {
      return { score: 26 + Math.min(12, tok.length * 2), shared: tok };
    }
  }

  // Fallback substring overlap of length >= 4
  if (aRoot.length < 4 || bRoot.length < 4) return { score: 0, shared: null };
  for (let subLen = Math.min(aRoot.length, bRoot.length, 8); subLen >= 4; subLen--) {
    for (let i = 0; i <= aRoot.length - subLen; i++) {
      const sub = aRoot.slice(i, i + subLen);
      if (bRoot.includes(sub)) {
        return { score: 16 + subLen * 3, shared: sub };
      }
    }
  }
  return { score: 0, shared: null };
}

export function findComparableSales(
  targetDomain: string,
  customSales: ComparableSale[] = [],
  maxResults = 8,
): ComparableMatch[] {
  const cleanTarget = normalizeSaleDomain(targetDomain);
  const target = splitDomain(cleanTarget);
  const targetClass = classifyRoot(target.root);
  const targetNicheInfo = detectDomainNiche(cleanTarget);
  const targetKeywords = extractAppraisalKeywords(cleanTarget).tokens;
  const isTargetUltraShort = targetClass.isAllLetters && targetClass.len <= 3;

  const poolMap = new Map<string, ComparableSale>();
  for (const sale of REPORTED_DOMAIN_SALES) {
    poolMap.set(`${sale.domain}|${sale.price}|${sale.date}`, sale);
  }
  for (const sale of customSales) {
    poolMap.set(`${sale.domain}|${sale.price}|${sale.date}`, sale);
  }

  const ranked: ComparableMatch[] = [];

  for (const sale of poolMap.values()) {
    const cleanSale = normalizeSaleDomain(sale.domain);
    const s = splitDomain(cleanSale);
    const saleClass = classifyRoot(s.root);
    const saleNiche = sale.niche ?? detectDomainNiche(cleanSale).niche;
    const saleTokens = extractAppraisalKeywords(cleanSale).tokens;
    let score = 0;
    let reason = '';

    if (cleanSale === cleanTarget) {
      score = 100;
      reason = sale.source === 'namebio-csv' ? 'Exact imported sale' : 'Exact reported sale';
    } else {
      const sameTld = s.tld === target.tld;
      const lenDiff = Math.abs(saleClass.len - targetClass.len);
      const sameNiche = saleNiche === targetNicheInfo.niche;
      // Avoid using $200k–$99M trophy sales as comps for normal multi-word/brandable names
      const isTrophyOutlier = sale.price >= 100_000;
      const allowOutlier =
        isTargetUltraShort ||
        (sale.price < 1_000_000 && targetClass.len <= 4 && saleClass.len <= 4 && !targetClass.hasHyphen);

      if (targetClass.isPureNumeric && saleClass.isPureNumeric) {
        if (sameTld && lenDiff === 0) {
          score = 88;
          reason = `${targetClass.len}-digit numeric ${target.tld}`;
        } else if (lenDiff === 0) {
          score = 62;
          reason = `${targetClass.len}-digit numeric`;
        } else if (sameTld && lenDiff <= 1) {
          score = 54;
          reason = `Numeric ${target.tld} comp`;
        }
      } else if (s.root === target.root && !sameTld && (!isTrophyOutlier || allowOutlier)) {
        score = 86;
        reason = 'Same root · other TLD';
      } else if (!isTrophyOutlier || allowOutlier) {
        const sub = getCommonTokenScore(targetKeywords, saleTokens, target.root, s.root);

        if (sub.score > 0 && sameTld && !targetClass.hasHyphen) {
          score = 56 + sub.score;
          reason = `Keyword "${sub.shared}" · ${target.tld}`;
        } else if (sub.score > 0 && !targetClass.hasHyphen) {
          score = 44 + sub.score;
          reason = `Keyword "${sub.shared}" (${s.tld})`;
        } else if (sameTld && targetClass.isAllLetters && saleClass.isAllLetters && targetClass.len <= 4 && saleClass.len === targetClass.len) {
          score = 78;
          reason = `${targetClass.len}-letter ${target.tld}`;
        } else if (sameNiche && targetNicheInfo.niche !== 'General Brandable' && sameTld && !targetClass.hasHyphen && !saleClass.hasHyphen) {
          score = Math.max(52, 72 - lenDiff * 2);
          reason = `${saleNiche} · ${target.tld}`;
        } else if (sameNiche && targetNicheInfo.niche !== 'General Brandable' && !targetClass.hasHyphen && !saleClass.hasHyphen) {
          score = Math.max(40, 58 - lenDiff * 2);
          reason = `${saleNiche} (${s.tld})`;
        } else if (targetClass.len === 2 && saleClass.len === 2) {
          score = 64;
          reason = '2-letter domain';
        } else if (sameTld && lenDiff <= 3 && targetClass.len >= 5 && saleClass.len >= 5 && sale.price < 50_000 && !targetClass.hasHyphen) {
          score = 48 - lenDiff * 3;
          reason = `Similar length ${target.tld}`;
        } else if (sameTld && lenDiff <= 3 && sale.price < 25_000) {
          score = 34 - lenDiff * 3;
          reason = `Same TLD (${target.tld})`;
        }
      }

      // User-imported NameBio CSV rows get a modest priority boost
      if (score > 0 && sale.source === 'namebio-csv') {
        score += 6;
      }
    }

    if (score >= 30) {
      ranked.push({
        ...sale,
        niche: saleNiche,
        detectedNiche: saleNiche,
        domain: cleanSale,
        matchReason: reason,
        relevanceScore: Math.min(100, score),
      });
    }
  }

  return ranked
    .sort((a, b) => b.relevanceScore - a.relevanceScore || b.price - a.price)
    .slice(0, maxResults);
}

function weightedMedian(items: Array<{ value: number; weight: number }>): number {
  if (items.length === 0) return 0;
  const sorted = [...items].sort((a, b) => a.value - b.value);
  const totalWeight = sorted.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return sorted[Math.floor(sorted.length / 2)].value;

  let cumulative = 0;
  for (const item of sorted) {
    cumulative += item.weight;
    if (cumulative >= totalWeight / 2) {
      return Math.round(item.value);
    }
  }
  return Math.round(sorted[sorted.length - 1].value);
}

export function computeMarketBenchmark(matches: ComparableMatch[]): MarketBenchmark | null {
  if (matches.length === 0) return null;

  const exactSale = matches.find((m) => m.relevanceScore === 100) ?? null;
  const eligible = matches.filter((m) => m.relevanceScore >= 40);
  if (eligible.length === 0) return null;

  const numericPool = eligible.map((m) => m.price).sort((a, b) => a - b);
  const mid = Math.floor(numericPool.length / 2);
  const medianPrice =
    numericPool.length % 2 === 0
      ? Math.round((numericPool[mid - 1] + numericPool[mid]) / 2)
      : numericPool[mid];

  const weightedMedianPrice = weightedMedian(
    eligible.map((m) => ({
      value: m.price,
      weight: Math.pow(m.relevanceScore / 100, 2) * (m.source === 'namebio-csv' ? 1.35 : 1.0),
    })),
  );

  const nicheMatchCount = eligible.filter((m) =>
    /Keyword|Exact|Same root|digit numeric|letter/i.test(m.matchReason) ||
    !m.matchReason.startsWith('Similar length') && !m.matchReason.startsWith('Same TLD'),
  ).length;

  return {
    sampleCount: numericPool.length,
    exactSale,
    medianPrice,
    weightedMedianPrice,
    minPrice: numericPool[0],
    maxPrice: numericPool[numericPool.length - 1],
    nicheMatchCount,
  };
}
