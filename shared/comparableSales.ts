export type ComparableSaleSource = 'reported' | 'namebio-csv';

export interface ComparableSale {
  domain: string;
  price: number;
  date: string;
  venue: string;
  source: ComparableSaleSource;
  category?: string;
  note?: string;
}

export interface ComparableMatch extends ComparableSale {
  matchReason: string;
  relevanceScore: number;
}

export interface MarketBenchmark {
  sampleCount: number;
  exactSale: ComparableSale | null;
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
}

/**
 * Verified public domain sales reported in 2026 (including the December 2026 sales report).
 * Users can import additional NameBio CSV exports directly inside the Appraisal tool.
 */
export const REPORTED_DOMAIN_SALES: ComparableSale[] = [
  {
    domain: 'bb.at',
    price: 30526,
    date: '2026-12-18',
    venue: 'NameBio Report',
    source: 'reported',
    category: '2-Letter ccTLD',
    note: 'Repeating 2-letter Austrian ccTLD',
  },
  {
    domain: '5308.com',
    price: 21428,
    date: '2026-12-20',
    venue: 'GoDaddy Auctions',
    source: 'reported',
    category: '4-Digit Numeric .com',
    note: '166 bids · ~24 years old',
  },
  {
    domain: 'marketx.com',
    price: 16050,
    date: '2026-12-18',
    venue: 'Dynadot',
    source: 'reported',
    category: 'Brandable .com',
    note: '7-letter root + X modifier',
  },
  {
    domain: 'ourvoice.com',
    price: 10051,
    date: '2026-12-18',
    venue: 'DropCatch',
    source: 'reported',
    category: 'Two-Word .com',
    note: 'Exact-match two-word phrase',
  },
  {
    domain: 'eco.ai',
    price: 850000,
    date: '2026-12',
    venue: 'DomainBooth / Atom',
    source: 'reported',
    category: '3-Letter Dictionary .ai',
  },
  {
    domain: 'sunpay.com',
    price: 224999,
    date: '2026-12',
    venue: 'Afternic',
    source: 'reported',
    category: 'Two-Word Fintech .com',
  },
  {
    domain: 'mdn.com',
    price: 200000,
    date: '2026-12',
    venue: 'Atom.com',
    source: 'reported',
    category: '3-Letter .com',
  },
  {
    domain: 'zivo.com',
    price: 190000,
    date: '2026-12',
    venue: 'Sedo',
    source: 'reported',
    category: '4-Letter Pronounceable .com',
  },
  {
    domain: 'aprentis.com',
    price: 125000,
    date: '2026-12',
    venue: 'DomainMarket',
    source: 'reported',
    category: 'Brandable .com',
  },
  {
    domain: 'tokens.com',
    price: 5000000,
    date: '2026',
    venue: 'ATM Holdings / Lumis',
    source: 'reported',
    category: '1-Word Category .com',
  },
  {
    domain: 'green.com',
    price: 7500000,
    date: '2026',
    venue: 'ATM Holdings',
    source: 'reported',
    category: '1-Word Dictionary .com',
  },
  {
    domain: 'club.com',
    price: 10000000,
    date: '2026',
    venue: 'ATM Holdings / Hilco',
    source: 'reported',
    category: '1-Word Dictionary .com',
  },
  {
    domain: 'ai.com',
    price: 70000000,
    date: '2026',
    venue: 'Private Brokered',
    source: 'reported',
    category: '2-Letter Ultra-Premium .com',
  },
  {
    domain: 'shop.com',
    price: 99000000,
    date: '2026-11',
    venue: 'Private (Shopify Filing)',
    source: 'reported',
    category: '1-Word Ultra-Premium .com',
  },
];

const SIMPLE_DOMAIN_REGEX = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const MAX_IMPORTED_SALES = 2000;

function normalizeSaleDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^['"`]+|['"`]+$/g, '')
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '')
    .replace(/\s+/g, '');
}

function splitDomain(domain: string): { root: string; tld: string } {
  const dotIdx = domain.indexOf('.');
  if (dotIdx < 0) return { root: domain, tld: '' };
  return { root: domain.slice(0, dotIdx), tld: domain.slice(dotIdx) };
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

function getCommonTokenScore(a: string, b: string): { score: number; shared: string | null } {
  if (a.length < 3 || b.length < 3) return { score: 0, shared: null };
  // Check common prefix/suffix substrings of length >= 4
  for (let subLen = Math.min(a.length, b.length, 8); subLen >= 4; subLen--) {
    for (let i = 0; i <= a.length - subLen; i++) {
      const sub = a.slice(i, i + subLen);
      if (b.includes(sub)) {
        return { score: 18 + subLen * 3, shared: sub };
      }
    }
  }
  return { score: 0, shared: null };
}

export function findComparableSales(
  targetDomain: string,
  customSales: ComparableSale[] = [],
  maxResults = 6,
): ComparableMatch[] {
  const cleanTarget = normalizeSaleDomain(targetDomain);
  const target = splitDomain(cleanTarget);
  const targetClass = classifyRoot(target.root);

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
    let score = 0;
    let reason = '';

    if (cleanSale === cleanTarget) {
      score = 100;
      reason = sale.source === 'namebio-csv' ? 'Exact imported sale' : 'Exact reported sale';
    } else {
      const sameTld = s.tld === target.tld;
      const lenDiff = Math.abs(saleClass.len - targetClass.len);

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
      } else if (s.root === target.root && !sameTld) {
        score = 86;
        reason = 'Same root · other TLD';
      } else if (targetClass.isAllLetters && saleClass.isAllLetters) {
        const sub = getCommonTokenScore(target.root, s.root);
        if (sub.score > 0 && sameTld) {
          score = 55 + sub.score;
          reason = `Shared "${sub.shared}" · ${target.tld}`;
        } else if (sub.score > 0) {
          score = 38 + sub.score;
          reason = `Shared "${sub.shared}"`;
        } else if (sameTld && targetClass.len <= 4 && saleClass.len === targetClass.len) {
          score = 78;
          reason = `${targetClass.len}-letter ${target.tld}`;
        } else if (targetClass.len === 2 && saleClass.len === 2) {
          score = 64;
          reason = '2-letter domain';
        } else if (sameTld && lenDiff <= 2 && targetClass.len >= 5 && saleClass.len >= 5 && sale.price < 1_000_000) {
          score = 46 - lenDiff * 4;
          reason = `Similar length ${target.tld}`;
        }
      } else if (sameTld && lenDiff <= 2 && sale.price < 1_000_000) {
        score = 34 - lenDiff * 4;
        reason = `Same TLD (${target.tld})`;
      }

      if (score > 0 && sale.source === 'namebio-csv') {
        score += 4;
      }
    }

    if (score >= 30) {
      ranked.push({
        ...sale,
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

export function computeMarketBenchmark(matches: ComparableMatch[]): MarketBenchmark | null {
  if (matches.length === 0) return null;

  const exactSale = matches.find((m) => m.relevanceScore === 100) ?? null;
  const numericPool = matches
    .filter((m) => m.relevanceScore >= 40)
    .map((m) => m.price)
    .sort((a, b) => a - b);

  if (numericPool.length === 0) return null;

  const mid = Math.floor(numericPool.length / 2);
  const medianPrice =
    numericPool.length % 2 === 0
      ? Math.round((numericPool[mid - 1] + numericPool[mid]) / 2)
      : numericPool[mid];

  return {
    sampleCount: numericPool.length,
    exactSale,
    medianPrice,
    minPrice: numericPool[0],
    maxPrice: numericPool[numericPool.length - 1],
  };
}
