import type { GoogleGenAI } from '@google/genai';
import {
  AFFORDABILITY_LEVELS,
  computeWeightedBuyerScore,
  deriveBuyerTier,
  extractDomainKeywords,
  matchDomainKeywords,
  NAME_MATCH_TYPES,
  normalizeKeywordList,
  sanitizeExternalUrl,
  type AffordabilityLevel,
  type BuyerCandidate,
  type BuyerDecisionMaker,
  type BuyerProviderChoice,
  type BuyerProviderUsed,
  type BuyerSourceLink,
  type FindBuyersResponse,
  type NameMatchType,
} from '../shared/buyerFinderTypes.ts';
import { attachDevelopedWebsiteStatus } from './websiteCheck.ts';
import { gatherGoogleBuyerContext, type GoogleBuyerContext } from './googleSearch.ts';

const GROUNDED_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const GROUNDED_FALLBACK_MODEL = 'gemini-4-hydrogen';

function stripMarkdownFences(raw: string): string {
  const withoutThinking = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  if (withoutThinking.startsWith('```')) {
    return withoutThinking
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return withoutThinking;
}

function extractJsonObject(raw: string): string {
  const stripped = stripMarkdownFences(raw);
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start !== -1 && end > start) {
    return stripped.slice(start, end + 1);
  }
  return stripped;
}

function clampScore(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function toStringList(value: unknown, maxItems = 4): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((s) => s.length > 0 && s.length <= 240)
    .slice(0, maxItems);
}

function normalizeMatchType(value: unknown): NameMatchType {
  if (typeof value === 'string') {
    const exact = NAME_MATCH_TYPES.find((t) => t.toLowerCase() === value.trim().toLowerCase());
    if (exact) return exact;
    const lower = value.toLowerCase();
    if (lower.includes('exact') || lower.includes('tld')) return 'Exact Match (Other TLD)';
    if (
      lower.includes('modifier') ||
      lower.includes('prefix') ||
      lower.includes('suffix') ||
      lower.includes('hyphen')
    ) {
      return 'Modifier / Prefix-Suffix';
    }
    if (lower.includes('product') || lower.includes('feature')) return 'Product / Feature Name';
    if (lower.includes('partial') || lower.includes('brand')) return 'Partial Brand Match';
  }
  return 'Keyword / Category User';
}

function normalizeAffordabilityLevel(value: unknown, score: number): AffordabilityLevel {
  if (typeof value === 'string') {
    const exact = AFFORDABILITY_LEVELS.find((l) => l.toLowerCase() === value.trim().toLowerCase());
    if (exact) return exact;
  }
  if (score >= 72) return 'High';
  if (score >= 48) return 'Medium';
  return 'Low';
}

function addUniqueSource(
  sources: BuyerSourceLink[],
  seen: Set<string>,
  rawUrl: unknown,
  rawTitle?: unknown,
): void {
  if (typeof rawUrl !== 'string') return;
  const safeUrl = sanitizeExternalUrl(rawUrl);
  if (!safeUrl || seen.has(safeUrl) || sources.length >= 16) return;
  seen.add(safeUrl);
  const fallbackHost = new URL(safeUrl).hostname.replace(/^www\./, '');
  sources.push({
    title:
      typeof rawTitle === 'string' && rawTitle.trim()
        ? rawTitle.trim().slice(0, 140)
        : fallbackHost,
    url: safeUrl,
  });
}

export function extractCitationSources(interaction: unknown): BuyerSourceLink[] {
  const seen = new Set<string>();
  const sources: BuyerSourceLink[] = [];
  const steps = (interaction as { steps?: unknown[] })?.steps;
  if (!Array.isArray(steps)) return sources;

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as { type?: string; content?: unknown[]; result?: unknown[] };

    if (s.type === 'google_search_result') {
      const items = Array.isArray(s.result) ? s.result : Array.isArray(s.content) ? s.content : [];
      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const r = item as { url?: unknown; title?: unknown };
        addUniqueSource(sources, seen, r.url, r.title);
      }
      continue;
    }

    if (s.type !== 'model_output' || !Array.isArray(s.content)) continue;
    for (const block of s.content) {
      if (!block || typeof block !== 'object') continue;
      const b = block as { type?: string; annotations?: unknown[] };
      if (b.type !== 'text' || !Array.isArray(b.annotations)) continue;
      for (const ann of b.annotations) {
        if (!ann || typeof ann !== 'object') continue;
        const a = ann as { type?: string; url?: string; title?: string };
        if (a.type === 'url_citation' && a.url) {
          addUniqueSource(sources, seen, a.url, a.title);
        }
      }
    }
  }
  return sources;
}

function hasGoogleSearchStep(interaction: unknown): boolean {
  const steps = (interaction as { steps?: unknown[] })?.steps;
  if (!Array.isArray(steps)) return false;
  return steps.some(
    (step) =>
      Boolean(step) &&
      typeof step === 'object' &&
      ((step as { type?: string }).type === 'google_search_call' ||
        (step as { type?: string }).type === 'google_search_result'),
  );
}

export function normalizeBuyerResponse(
  rawJson: unknown,
  domain: string,
  sources: BuyerSourceLink[],
  maxResults: number,
  meta: {
    providerUsed?: BuyerProviderUsed;
    fallbackUsed?: boolean;
    fallbackReason?: string;
    keywords?: string[];
    searchGrounded?: boolean;
  } = {},
): FindBuyersResponse {
  const effectiveKeywords =
    meta.keywords && meta.keywords.length > 0
      ? normalizeKeywordList(meta.keywords)
      : extractDomainKeywords(domain);

  const obj = (rawJson && typeof rawJson === 'object' ? rawJson : {}) as {
    executiveSummary?: unknown;
    buyers?: unknown[];
  };

  const rawBuyers = Array.isArray(obj.buyers) ? obj.buyers : [];
  const parsed: BuyerCandidate[] = [];

  for (const item of rawBuyers) {
    if (!item || typeof item !== 'object') continue;
    const b = item as Record<string, unknown>;
    const companyName = typeof b.companyName === 'string' ? b.companyName.trim().slice(0, 100) : '';
    if (!companyName) continue;

    const currentDomainRaw = typeof b.currentDomain === 'string' ? b.currentDomain.trim() : '';
    const websiteUrl =
      sanitizeExternalUrl(b.websiteUrl) ??
      sanitizeExternalUrl(currentDomainRaw) ??
      `https://www.google.com/search?q=${encodeURIComponent(companyName)}`;
    const currentDomain =
      currentDomainRaw
        .replace(/^https?:\/\//i, '')
        .replace(/\/.*$/, '')
        .toLowerCase() || new URL(websiteUrl).hostname.replace(/^www\./, '');

    if (currentDomain === domain.toLowerCase()) continue;

    const usesObj = (b.usesName && typeof b.usesName === 'object' ? b.usesName : {}) as Record<string, unknown>;
    const affObj = (b.affordability && typeof b.affordability === 'object' ? b.affordability : {}) as Record<string, unknown>;
    const leadObj = (b.leadership && typeof b.leadership === 'object' ? b.leadership : {}) as Record<string, unknown>;
    const pitchObj = (b.suggestedPitch && typeof b.suggestedPitch === 'object' ? b.suggestedPitch : {}) as Record<string, unknown>;

    const rawUsesScore = clampScore(usesObj.score, 60);
    const affScore = clampScore(affObj.score, 55);
    const leadScore = clampScore(leadObj.score, 50);

    const usesSummary =
      typeof usesObj.summary === 'string' && usesObj.summary.trim()
        ? usesObj.summary.trim().slice(0, 280)
        : `Uses a closely related brand or category phrase currently hosted on ${currentDomain}.`;
    const industry =
      typeof b.industry === 'string' && b.industry.trim()
        ? b.industry.trim().slice(0, 80)
        : 'Commercial Brand';
    const whyBetterOff =
      typeof b.whyBetterOff === 'string' && b.whyBetterOff.trim()
        ? b.whyBetterOff.trim().slice(0, 320)
        : `Upgrading from ${currentDomain} to ${domain} strengthens brand recall, trust, and direct navigation traffic.`;

    // Score keyword relevance deterministically from the candidate's own brand, domain, industry,
    // and model-written summary — excluding the target domain string itself so fallback text never
    // creates false keyword matches.
    const identityMatches = matchDomainKeywords(
      effectiveKeywords,
      `${companyName} ${currentDomain}`,
    );
    const rawWhyBetterOff = typeof b.whyBetterOff === 'string' ? b.whyBetterOff : '';
    const rawUsesSummary = typeof usesObj.summary === 'string' ? usesObj.summary : '';
    const targetDomainLower = domain.toLowerCase();
    const targetSldLower = targetDomainLower.split('.')[0] ?? targetDomainLower;
    const cleanSummaryText = `${rawUsesSummary} ${rawWhyBetterOff}`
      .toLowerCase()
      .replaceAll(targetDomainLower, ' ')
      .replaceAll(targetSldLower, ' ');
    const candidateContext = `${companyName} ${currentDomain} ${industry} ${cleanSummaryText}`;
    const contextMatches = matchDomainKeywords(effectiveKeywords, candidateContext);
    let usesScore = rawUsesScore;
    if (effectiveKeywords.length > 0) {
      if (contextMatches.length === 0) {
        usesScore = Math.min(rawUsesScore, 35);
      } else if (identityMatches.length === effectiveKeywords.length) {
        usesScore = Math.min(100, Math.max(rawUsesScore, 85));
      } else if (identityMatches.length > 0) {
        usesScore = Math.min(100, rawUsesScore);
      } else {
        // Matches only indirectly in summary/industry rather than brand name/domain.
        usesScore = Math.min(rawUsesScore, 72);
      }
    }
    const overallScore = computeWeightedBuyerScore(usesScore, affScore, leadScore);

    const rawLeaders = Array.isArray(leadObj.decisionMakers) ? leadObj.decisionMakers : [];
    const decisionMakers: BuyerDecisionMaker[] = [];
    for (const dm of rawLeaders.slice(0, 4)) {
      if (!dm || typeof dm !== 'object') continue;
      const d = dm as Record<string, unknown>;
      const name = typeof d.name === 'string' ? d.name.trim().slice(0, 80) : '';
      if (!name) continue;
      decisionMakers.push({
        name,
        role: typeof d.role === 'string' && d.role.trim() ? d.role.trim().slice(0, 80) : 'Leadership',
        channelHint:
          typeof d.channelHint === 'string' && d.channelHint.trim()
            ? d.channelHint.trim().slice(0, 100)
            : 'Public company website / LinkedIn',
        profileUrl: sanitizeExternalUrl(d.profileUrl),
      });
    }

    parsed.push({
      rank: 0,
      companyName,
      currentDomain,
      websiteUrl,
      industry,
      location: typeof b.location === 'string' && b.location.trim() ? b.location.trim().slice(0, 80) : 'Global',
      overallScore,
      tier: deriveBuyerTier(overallScore),
      whyBetterOff,
      usesName: {
        score: usesScore,
        matchType: normalizeMatchType(usesObj.matchType),
        summary: usesSummary,
        signals: toStringList(usesObj.signals, 3),
        matchedKeywords: contextMatches,
      },
      affordability: {
        score: affScore,
        level: normalizeAffordabilityLevel(affObj.level, affScore),
        companyStage:
          typeof affObj.companyStage === 'string' && affObj.companyStage.trim()
            ? affObj.companyStage.trim().slice(0, 60)
            : 'Active Business',
        estimatedSize:
          typeof affObj.estimatedSize === 'string' && affObj.estimatedSize.trim()
            ? affObj.estimatedSize.trim().slice(0, 50)
            : 'Not publicly specified',
        summary:
          typeof affObj.summary === 'string' && affObj.summary.trim()
            ? affObj.summary.trim().slice(0, 280)
            : 'Commercial activity suggests potential budget to upgrade their primary domain.',
        signals: toStringList(affObj.signals, 3),
      },
      leadership: {
        score: leadScore,
        summary:
          typeof leadObj.summary === 'string' && leadObj.summary.trim()
            ? leadObj.summary.trim().slice(0, 240)
            : 'Public leadership and outreach path researched from Google Search results.',
        decisionMakers,
      },
      suggestedPitch: {
        subject:
          typeof pitchObj.subject === 'string' && pitchObj.subject.trim()
            ? pitchObj.subject.trim().slice(0, 120)
            : `${domain} — domain upgrade inquiry for ${companyName}`,
        body:
          typeof pitchObj.body === 'string' && pitchObj.body.trim()
            ? pitchObj.body.trim().slice(0, 900)
            : `Hi ${decisionMakers[0]?.name?.split(' ')[0] || 'team'},\n\nI noticed ${companyName} operates on ${currentDomain}. I currently own ${domain}, which could be a shorter, cleaner upgrade for brand trust and direct traffic.\n\nIf you are open to exploring it, I would be happy to share pricing details.\n\nBest regards,`,
      },
    });
  }

  parsed.sort((a, b) => {
    const aKw = a.usesName.matchedKeywords?.length ?? 0;
    const bKw = b.usesName.matchedKeywords?.length ?? 0;
    if (b.overallScore !== a.overallScore) return b.overallScore - a.overallScore;
    if (bKw !== aKw) return bKw - aKw;
    if (b.usesName.score !== a.usesName.score) return b.usesName.score - a.usesName.score;
    return b.affordability.score - a.affordability.score;
  });

  const ranked = parsed.slice(0, maxResults).map((candidate, idx) => ({
    ...candidate,
    rank: idx + 1,
  }));

  return {
    domain,
    keywords: effectiveKeywords,
    researchedAt: new Date().toISOString(),
    executiveSummary:
      typeof obj.executiveSummary === 'string' && obj.executiveSummary.trim()
        ? obj.executiveSummary.trim().slice(0, 420)
        : `Identified ${ranked.length} companies from Google Search matching "${effectiveKeywords.join('", "')}" across name usage, estimated affordability, and public leadership for ${domain}.`,
    grounded: Boolean(meta.searchGrounded || sources.length > 0),
    providerUsed: meta.providerUsed ?? 'gemini',
    fallbackUsed: Boolean(meta.fallbackUsed),
    ...(meta.fallbackReason ? { fallbackReason: meta.fallbackReason } : {}),
    sources,
    buyers: ranked,
  };
}

function buildGoogleSearchBuyerPrompts(params: {
  domain: string;
  keywords: string[];
  maxResults: number;
}): { systemInstruction: string; prompt: string } {
  const { domain, keywords, maxResults } = params;
  const dotIdx = domain.indexOf('.');
  const coreLabel = dotIdx > 0 ? domain.slice(0, dotIdx) : domain;
  const kwList = keywords.length > 0 ? keywords : [coreLabel];
  const kwDisplay = kwList.map((k) => `"${k}"`).join(', ');

  const systemInstruction = [
    'You are Alfa Name Outbound Buyer Researcher, an expert domain aftermarket analyst.',
    'GOOGLE SEARCH ONLY: You MUST run Google Search queries via the google_search tool to discover and verify every prospect. ONLY return real, active companies and real websites that appear in Google Search results. NEVER guess, extrapolate, or invent company names, domains, URLs, funding figures, or emails.',
    `STRICT KEYWORD REQUIREMENT: Every prospect MUST actively use the domain keywords (${kwDisplay}) — ideally ALL of them together or at least one core keyword verbatim in its brand name, domain name, product name, or core service. Do NOT include unrelated companies.`,
    'Structure your research around EXACTLY 3 topics for every buyer:',
    '1. usesName — Who uses the name: exact matches on weaker TLDs (.io, .co, .net, .ai, .org, ccTLDs), modifier domains (get*, try*, my*, hyphens), partial brand matches, product names, or exact category keyword users verified in Google Search. Explicitly state which domain keyword(s) they use.',
    '2. affordability — Who could afford it: public funding rounds, revenue/pricing indicators, team size, market maturity, or active growth signals found in Google Search.',
    '3. leadership — Who runs it: real publicly named Founders, CEOs, CMOs, or VPs of Marketing/Growth (or the exact decision-maker roles to search for on LinkedIn if not confirmed in search results). NEVER fabricate private email addresses or phone numbers.',
    'Return ONLY a valid JSON object matching the requested structure (no markdown commentary outside JSON).',
  ].join('\n');

  const prompt = [
    `Use Google Search to find up to ${maxResults} real outbound buyer prospects for the domain: ${domain} (core name: "${coreLabel}").`,
    `Exact domain keywords to search on Google and match: ${kwDisplay}.`,
    'Search Google for:',
    `- Real active businesses operating "${coreLabel}" or combining ${kwDisplay} on alternative TLDs or modified domains (e.g. "${coreLabel}" site:.io OR site:.co OR get${coreLabel} OR ${coreLabel}app).`,
    `- Active commercial brands whose company name, flagship product, or main service directly uses ${kwDisplay}.`,
    '- Public funding, company size, or commercial activity showing who can realistically afford the domain upgrade.',
    '- Publicly named leaders (Founder, CEO, CMO, Head of Marketing) running each company.',
    'Keep each summary concise (under 25 words) and return ONLY a valid JSON object matching this exact schema:',
    '{"executiveSummary":"1-2 sentences","buyers":[{"companyName":"Name","currentDomain":"domain.io","websiteUrl":"https://domain.io","industry":"SaaS","location":"City, Country","whyBetterOff":"1 crisp sentence","usesName":{"score":88,"matchType":"Exact Match (Other TLD)","summary":"Short summary naming matched keywords","signals":["sig1"]},"affordability":{"score":76,"level":"High","companyStage":"Series A","estimatedSize":"25-80","summary":"Short summary","signals":["sig1"]},"leadership":{"score":72,"summary":"Short summary","decisionMakers":[{"name":"Name","role":"CEO","channelHint":"LinkedIn"}]}}]}',
  ].join('\n');

  return { systemInstruction, prompt };
}

function buildGoogleContextSynthesisPrompts(params: {
  domain: string;
  keywords: string[];
  maxResults: number;
  context: GoogleBuyerContext;
}): { systemInstruction: string; prompt: string } {
  const { domain, keywords, maxResults, context } = params;
  const dotIdx = domain.indexOf('.');
  const coreLabel = dotIdx > 0 ? domain.slice(0, dotIdx) : domain;
  const kwList = keywords.length > 0 ? keywords : [coreLabel];
  const kwDisplay = kwList.map((k) => `"${k}"`).join(', ');

  const searchLines =
    context.searchHits.length > 0
      ? context.searchHits
          .map(
            (h, idx) =>
              `[${idx + 1}] ${h.title} | ${h.url}${h.snippet ? ` — ${h.snippet}` : ''}`,
          )
          .join('\n')
      : 'None returned.';

  const liveTldLines =
    context.liveTldHits.length > 0
      ? context.liveTldHits
          .map(
            (l) =>
              `- ${l.domain} (${l.url})${l.pageTitle ? ` — Title: "${l.pageTitle}"` : ''}`,
          )
          .join('\n')
      : 'None active on common exact TLD variants.';

  const suggestionLine =
    context.suggestions.length > 0 ? context.suggestions.join(', ') : 'None';

  const systemInstruction = [
    'You are Alfa Name Outbound Buyer Researcher, an expert domain aftermarket analyst.',
    'Analyze the real Google Search, Google News, Google Autocomplete, and live domain check findings below to identify REAL, active companies and brands that would genuinely be better off owning the target domain.',
    `STRICT KEYWORD REQUIREMENT: Every prospect MUST actively use the domain keywords (${kwDisplay}) — ideally ALL of them together or at least one core keyword verbatim in its brand name, domain name, product name, or core service. Do NOT include unrelated companies.`,
    'Prioritize real companies present in the Google Search / Google News / live website findings below, plus well-known verified commercial brands operating on alternative TLDs or modified domains that match the exact keywords. NEVER fabricate private emails or fake URLs.',
    'Structure every buyer across EXACTLY 3 topics:',
    '1. usesName — Who uses the name (matching exact keywords on weaker TLDs, modifier domains, brand/product names).',
    '2. affordability — Who could afford it (company stage, public funding, size, commercial pricing signals).',
    '3. leadership — Who runs it (real publicly known CEO/Founder/CMO or role to target on LinkedIn).',
    'Return ONLY a valid JSON object matching the requested schema (no markdown commentary outside JSON).',
  ].join('\n');

  const prompt = [
    `Identify and rank up to ${maxResults} real outbound buyer prospects for ${domain} (keywords: ${kwDisplay}).`,
    '',
    'LIVE GOOGLE SEARCH & GOOGLE NEWS RESULTS:',
    searchLines,
    '',
    'GOOGLE AUTOCOMPLETE SEARCH ENTITIES:',
    suggestionLine,
    '',
    'LIVE DEVELOPED ALTERNATIVE-TLD / MODIFIER WEBSITES:',
    liveTldLines,
    '',
    'Keep each summary concise (under 25 words) and return ONLY valid JSON matching this exact schema:',
    '{"executiveSummary":"1-2 sentences","buyers":[{"companyName":"Name","currentDomain":"domain.io","websiteUrl":"https://domain.io","industry":"SaaS","location":"City, Country","whyBetterOff":"1 crisp sentence","usesName":{"score":88,"matchType":"Exact Match (Other TLD)","summary":"Short summary naming matched keywords","signals":["sig1"]},"affordability":{"score":76,"level":"High","companyStage":"Series A","estimatedSize":"25-80","summary":"Short summary","signals":["sig1"]},"leadership":{"score":72,"summary":"Short summary","decisionMakers":[{"name":"Name","role":"CEO","channelHint":"LinkedIn"}]}}]}',
  ].join('\n');

  return { systemInstruction, prompt };
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const status = (err as { status?: number; statusCode?: number })?.status ??
    (err as { statusCode?: number })?.statusCode;
  if (status === 429) return true;
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('exceeded your current quota') ||
    msg.includes('rate limit')
  );
}

function withTimeout<T>(
  run: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    run(controller.signal),
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        const err = new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s.`) as Error & {
          status?: number;
        };
        err.status = 504;
        reject(err);
      }, timeoutMs);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function isNonRetryableAuthError(err: unknown): boolean {
  const status = (err as { status?: number; statusCode?: number })?.status ??
    (err as { statusCode?: number })?.statusCode;
  if (status === 401 || status === 403 || status === 503) return true;
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return msg.includes('api_key_invalid') || msg.includes('gemini_api_key is not configured');
}

export async function runOutboundBuyerResearch(params: {
  getGeminiClient: () => GoogleGenAI;
  domain: string;
  keywords?: string[];
  maxResults: number;
  provider?: BuyerProviderChoice;
  // Injectable overrides for deterministic unit tests
  runGeminiOverride?: () => Promise<FindBuyersResponse>;
  geminiConfiguredOverride?: boolean;
  gatherGoogleContextOverride?: (domain: string, keywords: string[]) => Promise<GoogleBuyerContext>;
}): Promise<FindBuyersResponse> {
  const providedKeywords = normalizeKeywordList(params.keywords);
  const keywords =
    providedKeywords.length > 0 ? providedKeywords : extractDomainKeywords(params.domain);

  const geminiConfigured =
    params.geminiConfiguredOverride ??
    Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');

  if (!geminiConfigured) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.') as Error & {
      statusCode?: number;
    };
    err.statusCode = 503;
    throw err;
  }

  const runGoogleSearchResearch =
    params.runGeminiOverride ??
    (async (): Promise<FindBuyersResponse> => {
      const ai = params.getGeminiClient();
      const { systemInstruction, prompt } = buildGoogleSearchBuyerPrompts({
        domain: params.domain,
        keywords,
        maxResults: params.maxResults,
      });

      const modelsToTry = [GROUNDED_PRIMARY_MODEL, GROUNDED_FALLBACK_MODEL];
      let lastError: unknown;

      // Pass 1: Built-in Gemini Google Search grounding tool.
      for (const model of modelsToTry) {
        const timeoutMs = model === 'gemini-3.5-flash-lite' ? 22000 : 22000;
        try {
          const interaction = await withTimeout(
            (signal) =>
              ai.interactions.create(
                {
                  model,
                  input: prompt,
                  system_instruction: systemInstruction,
                  tools: [{ type: 'google_search' }],
                  generation_config: {
                    thinking_level: model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low',
                  },
                  store: false,
                },
                {
                  retries: { strategy: 'none' },
                  timeout_ms: timeoutMs,
                  fetch_options: { signal },
                },
              ),
            timeoutMs + 500,
            `Google Search (${model})`,
          );

          const outputText = interaction.output_text;
          if (!outputText || !outputText.trim()) {
            throw new Error('Google Search research returned an empty response.');
          }

          const parsed = JSON.parse(extractJsonObject(outputText));
          const sources = extractCitationSources(interaction);
          const searchGrounded = sources.length > 0 || hasGoogleSearchStep(interaction);
          const normalized = normalizeBuyerResponse(parsed, params.domain, sources, params.maxResults, {
            providerUsed: 'gemini',
            fallbackUsed: false,
            keywords,
            searchGrounded,
          });

          if (normalized.buyers.length === 0) {
            throw new Error('No verified buyer matches were found in Google Search for this domain.');
          }
          return normalized;
        } catch (error) {
          lastError = error;
          if (isNonRetryableAuthError(error)) {
            throw error;
          }
          if (isQuotaOrRateLimitError(error)) {
            // Free-tier Google Search Grounding quota is project-wide; skip directly to Pass 2
            // (server-side Google Search/News/Suggest + live website probing + Gemini synthesis).
            break;
          }
        }
      }

      // Pass 2: Server-side Google Search/News/Autocomplete + live alternative-TLD probing,
      // synthesized via Gemini without the rate-limited google_search grounding tool.
      const context = await (
        params.gatherGoogleContextOverride ?? gatherGoogleBuyerContext
      )(params.domain, keywords);
      const contextPrompts = buildGoogleContextSynthesisPrompts({
        domain: params.domain,
        keywords,
        maxResults: params.maxResults,
        context,
      });

      for (const model of modelsToTry) {
        try {
          const interaction = await withTimeout(
            (signal) =>
              ai.interactions.create(
                {
                  model,
                  input: contextPrompts.prompt,
                  system_instruction: contextPrompts.systemInstruction,
                  generation_config: {
                    thinking_level: model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low',
                  },
                  store: false,
                },
                {
                  retries: { strategy: 'none' },
                  timeout_ms: 18000,
                  fetch_options: { signal },
                },
              ),
            18500,
            `Google Buyer Synthesis (${model})`,
          );

          const outputText = interaction.output_text;
          if (!outputText || !outputText.trim()) {
            throw new Error('Buyer research synthesis returned an empty response.');
          }

          const parsed = JSON.parse(extractJsonObject(outputText));
          const normalized = normalizeBuyerResponse(
            parsed,
            params.domain,
            context.sources,
            params.maxResults,
            {
              providerUsed: 'gemini',
              fallbackUsed: false,
              keywords,
              searchGrounded: context.sources.length > 0,
            },
          );

          if (normalized.buyers.length === 0) {
            throw new Error('No verified buyer matches were found in Google Search for this domain.');
          }
          return normalized;
        } catch (error) {
          lastError = error;
          if (isNonRetryableAuthError(error)) {
            throw error;
          }
        }
      }

      throw lastError ?? new Error('Unable to complete Google Search buyer research.');
    });

  const rawResult = await runGoogleSearchResearch();
  const skipLiveCheck = Boolean(params.runGeminiOverride);
  const result = skipLiveCheck
    ? rawResult
    : {
        ...rawResult,
        buyers: await attachDevelopedWebsiteStatus(rawResult.buyers),
      };

  return {
    ...result,
    providerUsed: 'gemini',
    fallbackUsed: false,
  };
}
