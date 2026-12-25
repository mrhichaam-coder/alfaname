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
import {
  callCloudflareChatText,
  isCloudflareAiConfigured,
  stripThinkingAndFences,
} from './cloudflareAi.ts';
import { attachDevelopedWebsiteStatus } from './websiteCheck.ts';

const GROUNDED_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const GROUNDED_FALLBACK_MODEL = 'gemini-4-hydrogen';

function extractJsonObject(raw: string): string {
  const stripped = stripThinkingAndFences(raw);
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

function extractCitationSources(interaction: unknown): BuyerSourceLink[] {
  const seen = new Set<string>();
  const sources: BuyerSourceLink[] = [];
  const steps = (interaction as { steps?: unknown[] })?.steps;
  if (!Array.isArray(steps)) return sources;

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as { type?: string; content?: unknown[] };
    if (s.type !== 'model_output' || !Array.isArray(s.content)) continue;
    for (const block of s.content) {
      if (!block || typeof block !== 'object') continue;
      const b = block as { type?: string; annotations?: unknown[] };
      if (b.type !== 'text' || !Array.isArray(b.annotations)) continue;
      for (const ann of b.annotations) {
        if (!ann || typeof ann !== 'object') continue;
        const a = ann as { type?: string; url?: string; title?: string };
        if (a.type === 'url_citation' && a.url) {
          const safeUrl = sanitizeExternalUrl(a.url);
          if (!safeUrl || seen.has(safeUrl)) continue;
          seen.add(safeUrl);
          const fallbackHost = new URL(safeUrl).hostname.replace(/^www\./, '');
          sources.push({
            title:
              typeof a.title === 'string' && a.title.trim()
                ? a.title.trim().slice(0, 140)
                : fallbackHost,
            url: safeUrl,
          });
          if (sources.length >= 16) return sources;
        }
      }
    }
  }
  return sources;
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
            : 'Public leadership and outreach path researched from open web sources.',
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
        : `Identified ${ranked.length} companies matching "${effectiveKeywords.join('", "')}" across name usage, estimated affordability, and public leadership for ${domain}.`,
    grounded: sources.length > 0,
    providerUsed: meta.providerUsed ?? 'gemini',
    fallbackUsed: Boolean(meta.fallbackUsed),
    ...(meta.fallbackReason ? { fallbackReason: meta.fallbackReason } : {}),
    sources,
    buyers: ranked,
  };
}

function buildBuyerPrompts(params: {
  domain: string;
  keywords: string[];
  nicheHint?: string;
  askPrice?: string;
  maxResults: number;
  withWebSearch: boolean;
}): { systemInstruction: string; prompt: string } {
  const { domain, keywords, nicheHint, askPrice, maxResults, withWebSearch } = params;
  const dotIdx = domain.indexOf('.');
  const coreLabel = dotIdx > 0 ? domain.slice(0, dotIdx) : domain;
  const kwList = keywords.length > 0 ? keywords : [coreLabel];
  const kwDisplay = kwList.map((k) => `"${k}"`).join(', ');

  const systemInstruction = [
    'You are Alfa Name Outbound Buyer Researcher, an expert domain aftermarket analyst.',
    withWebSearch
      ? 'Use Google Search grounding to find REAL, active companies and brands that would genuinely be better off owning the target domain.'
      : 'Identify realistic, well-known active companies or buyer archetypes that would genuinely be better off owning the target domain. Do NOT fabricate private emails, fake funding rounds, or unverifiable URLs—if a detail is uncertain, write "Not publicly specified" and suggest how to verify it publicly.',
    `STRICT KEYWORD REQUIREMENT: Every prospect MUST actively use the domain keywords (${kwDisplay}) — ideally ALL of them together or at least one core keyword verbatim in its brand name, domain name, product name, or core service. Do NOT include unrelated companies.`,
    'Structure your research around EXACTLY 3 topics for every buyer:',
    '1. usesName — Who uses the name: exact matches on weaker TLDs (.io, .co, .net, .ai, .org, ccTLDs), modifier domains (get*, try*, my*, hyphens), partial brand matches, product names, or exact category keyword users. Explicitly state which domain keyword(s) they use.',
    '2. affordability — Who could afford it: public funding rounds, revenue/pricing indicators, team size, market maturity, or active growth/ad spend signals.',
    '3. leadership — Who runs it: real publicly named Founders, CEOs, CMOs, or VPs of Marketing/Growth (or the exact decision-maker roles to search for on LinkedIn if not confirmed). NEVER fabricate private email addresses or phone numbers.',
    'Return ONLY a valid JSON object matching the requested structure (no markdown commentary outside JSON).',
  ].join('\n');

  const prompt = [
    `Research up to ${maxResults} outbound buyer prospects for the domain: ${domain} (core name: "${coreLabel}").`,
    `Exact domain keywords to search and match: ${kwDisplay}.`,
    nicheHint ? `Optional niche/industry focus: ${nicheHint}.` : '',
    askPrice ? `Optional target asking price context for affordability scoring: ${askPrice}.` : '',
    'Cover:',
    `- Companies operating "${coreLabel}" or combining ${kwDisplay} on alternative TLDs or modified domains (e.g. get${coreLabel}.com, ${coreLabel}app.com, ${coreLabel}.io, ${coreLabel}.co, ${kwList.join('-')}.com).`,
    `- Active businesses whose brand, flagship product, or main service directly uses the keyword(s) ${kwDisplay}.`,
    '- Funding/size/maturity signals showing who can realistically afford the domain upgrade.',
    '- Decision-maker roles or publicly named leaders (Founder, CEO, CMO, Head of Marketing) who run each company.',
    '',
    'Return ONLY a valid JSON object matching the exact schema below (no commentary outside JSON):',
    '{"executiveSummary":"1-2 sentences","buyers":[{"companyName":"Name","currentDomain":"domain.io","websiteUrl":"https://domain.io","industry":"SaaS","location":"City, Country","whyBetterOff":"1 crisp sentence","usesName":{"score":88,"matchType":"Exact Match (Other TLD)","summary":"Short summary naming matched keywords","signals":["sig1"]},"affordability":{"score":76,"level":"High","companyStage":"Series A","estimatedSize":"25-80","summary":"Short summary","signals":["sig1"]},"leadership":{"score":72,"summary":"Short summary","decisionMakers":[{"name":"Name","role":"CEO","channelHint":"LinkedIn"}]}}]}',
  ]
    .filter(Boolean)
    .join('\n');

  return { systemInstruction, prompt };
}

function buildCompactCloudflarePrompt(params: {
  domain: string;
  keywords: string[];
  nicheHint?: string;
  askPrice?: string;
  batchSize: number;
  focusAngle: string;
}): { systemPrompt: string; userPrompt: string } {
  const dotIdx = params.domain.indexOf('.');
  const coreLabel = dotIdx > 0 ? params.domain.slice(0, dotIdx) : params.domain;
  const kwList = params.keywords.length > 0 ? params.keywords : [coreLabel];
  const kwDisplay = kwList.map((k) => `"${k}"`).join(', ');

  const systemPrompt =
    `You are a domain aftermarket analyst. Every suggested company MUST actually contain or directly use the domain keywords (${kwDisplay}) in its name, domain, or core product. Skip unrelated companies. Return ONLY minified valid JSON matching the exact schema requested. No markdown prose, no fabricated private emails.`;
  const userPrompt = [
    `Find ${params.batchSize} real companies that actively use the keywords ${kwDisplay} and would benefit from owning ${params.domain} ("${coreLabel}").`,
    params.nicheHint ? `Niche: ${params.nicheHint}.` : '',
    params.askPrice ? `Target price: ${params.askPrice}.` : '',
    params.focusAngle,
    `In usesName.summary state which keyword(s) from ${kwDisplay} the company uses.`,
    'Every string under 12 words. Use "Not publicly specified" if uncertain.',
    'JSON schema (omit suggestedPitch):',
    '{"executiveSummary":"1 sentence","buyers":[{"companyName":"","currentDomain":"","industry":"","location":"","whyBetterOff":"","usesName":{"score":80,"matchType":"Exact Match (Other TLD)|Modifier / Prefix-Suffix|Partial Brand Match|Product / Feature Name|Keyword / Category User","summary":"","signals":[""]},"affordability":{"score":70,"level":"High|Medium|Low","companyStage":"","estimatedSize":"","summary":"","signals":[""]},"leadership":{"score":65,"summary":"","decisionMakers":[{"name":"","role":"","channelHint":"LinkedIn"}]}}]}',
  ]
    .filter(Boolean)
    .join('\n');
  return { systemPrompt, userPrompt };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => {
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

function summarizeProviderError(err: unknown): string {
  const status = (err as { status?: number; statusCode?: number })?.status ??
    (err as { statusCode?: number })?.statusCode;
  if (status === 410) return 'model retired';
  if (status === 429) return 'rate limit reached';
  if (status === 503) return 'not configured';
  if (status === 504) return 'request timed out';
  const msg = err instanceof Error ? err.message : '';
  const lower = msg.toLowerCase();
  if (lower.includes('quota') || msg.includes('429')) return 'quota reached';
  if (lower.includes('not configured')) return 'not configured';
  if (lower.includes('timed out')) return 'request timed out';
  if (lower.includes('json')) return 'invalid JSON response';
  return 'provider unavailable';
}

export async function runOutboundBuyerResearch(params: {
  getGeminiClient: () => GoogleGenAI;
  domain: string;
  keywords?: string[];
  nicheHint?: string;
  askPrice?: string;
  maxResults: number;
  provider?: BuyerProviderChoice;
  // Injectable overrides for deterministic unit tests
  runGeminiOverride?: () => Promise<FindBuyersResponse>;
  runCloudflareOverride?: () => Promise<FindBuyersResponse>;
  geminiConfiguredOverride?: boolean;
  cloudflareConfiguredOverride?: boolean;
}): Promise<FindBuyersResponse> {
  const choice: BuyerProviderChoice = params.provider ?? 'auto';
  const providedKeywords = normalizeKeywordList(params.keywords);
  const keywords =
    providedKeywords.length > 0 ? providedKeywords : extractDomainKeywords(params.domain);
  const kwJoined = keywords.join(' + ');

  const geminiConfigured =
    params.geminiConfiguredOverride ??
    Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  const cloudflareConfigured = params.cloudflareConfiguredOverride ?? isCloudflareAiConfigured();

  const runGemini =
    params.runGeminiOverride ??
    (async (): Promise<FindBuyersResponse> => {
      const ai = params.getGeminiClient();
      const { systemInstruction, prompt } = buildBuyerPrompts({
        domain: params.domain,
        keywords,
        nicheHint: params.nicheHint,
        askPrice: params.askPrice,
        maxResults: params.maxResults,
        withWebSearch: true,
      });

      const modelsToTry = [GROUNDED_PRIMARY_MODEL, GROUNDED_FALLBACK_MODEL];
      let lastError: unknown;

      for (const model of modelsToTry) {
        try {
          const interaction = await withTimeout(
            ai.interactions.create({
              model,
              input: prompt,
              system_instruction: systemInstruction,
              tools: [{ type: 'google_search' }],
              generation_config: {
                thinking_level: model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low',
              },
              store: false,
            }),
            model === 'gemini-3.5-flash-lite' ? 11000 : 18000,
            `Gemini (${model})`,
          );

          const outputText = interaction.output_text;
          if (!outputText || !outputText.trim()) {
            throw new Error('Search research returned an empty response.');
          }

          const parsed = JSON.parse(extractJsonObject(outputText));
          const sources = extractCitationSources(interaction);
          const normalized = normalizeBuyerResponse(parsed, params.domain, sources, params.maxResults, {
            providerUsed: 'gemini',
            fallbackUsed: false,
            keywords,
          });

          if (normalized.buyers.length === 0) {
            throw new Error('No verified buyer matches were found for this domain.');
          }
          return normalized;
        } catch (error) {
          lastError = error;
          // If even the fast Gemini model timed out, fail over directly to fast parallel Cloudflare
          // batches instead of spending another 18s on the heavier model.
          const errStatus = (error as { status?: number })?.status;
          if (model === 'gemini-3.5-flash-lite' && errStatus === 504 && cloudflareConfigured) {
            break;
          }
        }
      }

      throw lastError ?? new Error('Unable to complete buyer research with Gemini.');
    });

  const runCloudflare =
    params.runCloudflareOverride ??
    (async (): Promise<FindBuyersResponse> => {
      // Split larger buyer counts into parallel 2–3 buyer batches so Workers AI returns in ~6–12s
      // instead of timing out generating 2,000+ sequential tokens.
      const batchSizes: number[] = [];
      let remaining = params.maxResults;
      const chunkMax = params.maxResults <= 4 ? 2 : 3;
      while (remaining > 0) {
        const size = Math.min(chunkMax, remaining);
        batchSizes.push(size);
        remaining -= size;
      }

      const focusAngles = [
        `Focus on companies combining ALL domain keywords (${kwJoined}) on alternative TLDs (.io, .co, .net, .ai) or modified domains.`,
        `Focus on established brands whose name or flagship product uses the exact keywords (${keywords.join(', ')}).`,
        `Focus on funded startups or commercial leaders whose core service matches the keywords (${keywords.join(', ')}).`,
      ];

      const batchResults = await Promise.allSettled(
        batchSizes.map(async (batchSize, idx) => {
          const { systemPrompt, userPrompt } = buildCompactCloudflarePrompt({
            domain: params.domain,
            keywords,
            nicheHint: params.nicheHint,
            askPrice: params.askPrice,
            batchSize,
            focusAngle: focusAngles[idx % focusAngles.length],
          });
          const text = await callCloudflareChatText({
            systemPrompt,
            userPrompt,
            temperature: 0.3 + idx * 0.08,
            maxTokens: 900,
            timeoutMs: 25000,
            retryOnTimeout: false,
          });
          const parsed = JSON.parse(extractJsonObject(text)) as {
            executiveSummary?: string;
            buyers?: unknown[];
          };
          return parsed;
        }),
      );

      const combinedBuyers: unknown[] = [];
      const seenDomains = new Set<string>();
      const seenNames = new Set<string>();
      let summary = '';
      let lastBatchErr: unknown = null;

      for (const res of batchResults) {
        if (res.status === 'rejected') {
          lastBatchErr = res.reason;
          continue;
        }
        if (!summary && typeof res.value?.executiveSummary === 'string' && res.value.executiveSummary.trim()) {
          summary = res.value.executiveSummary.trim();
        }
        if (Array.isArray(res.value?.buyers)) {
          for (const rawBuyer of res.value.buyers) {
            if (!rawBuyer || typeof rawBuyer !== 'object') continue;
            const rec = rawBuyer as Record<string, unknown>;
            const domKey = String(rec.currentDomain ?? '')
              .trim()
              .toLowerCase()
              .replace(/^https?:\/\//, '')
              .replace(/^www\./, '')
              .replace(/\/.*$/, '');
            const nameKey = String(rec.companyName ?? '').trim().toLowerCase();
            if (!domKey && !nameKey) continue;
            if ((domKey && seenDomains.has(domKey)) || (nameKey && seenNames.has(nameKey))) continue;
            if (domKey) seenDomains.add(domKey);
            if (nameKey) seenNames.add(nameKey);
            combinedBuyers.push(rawBuyer);
          }
        }
      }

      if (combinedBuyers.length === 0) {
        throw lastBatchErr ?? new Error('Cloudflare AI returned no buyer prospects for this domain.');
      }

      const normalized = normalizeBuyerResponse(
        { executiveSummary: summary, buyers: combinedBuyers },
        params.domain,
        [],
        params.maxResults,
        {
          providerUsed: 'cloudflare',
          fallbackUsed: false,
          keywords,
        },
      );

      if (normalized.buyers.length === 0) {
        throw new Error('Cloudflare AI returned no valid buyer prospects for this domain.');
      }
      return normalized;
    });

  // Build ordered attempt plan so the page switches cleanly between both APIs.
  const order: BuyerProviderUsed[] =
    choice === 'cloudflare' ? ['cloudflare', 'gemini'] : ['gemini', 'cloudflare'];

  let firstFailure: { provider: BuyerProviderUsed; reason: string; error: unknown } | null = null;

  for (const candidate of order) {
    const isConfigured = candidate === 'gemini' ? geminiConfigured : cloudflareConfigured;
    if (!isConfigured) {
      if (!firstFailure) {
        firstFailure = {
          provider: candidate,
          reason: 'not configured',
          error: new Error(`${candidate} is not configured.`),
        };
      }
      continue;
    }

    try {
      const rawResult = candidate === 'gemini' ? await runGemini() : await runCloudflare();
      const skipLiveCheck = Boolean(params.runGeminiOverride || params.runCloudflareOverride);
      const result = skipLiveCheck
        ? rawResult
        : {
            ...rawResult,
            buyers: await attachDevelopedWebsiteStatus(rawResult.buyers),
          };
      if (firstFailure && firstFailure.provider !== candidate) {
        return {
          ...result,
          providerUsed: candidate,
          fallbackUsed: true,
          fallbackReason: `Switched from ${firstFailure.provider === 'gemini' ? 'Gemini' : 'Cloudflare AI'} (${firstFailure.reason}).`,
        };
      }
      return {
        ...result,
        providerUsed: candidate,
        fallbackUsed: false,
      };
    } catch (err) {
      const reason = summarizeProviderError(err);
      console.warn(
        `[Alfa Name /find-buyers] ${candidate} failed (${reason}), attempting fallback if available.`,
      );
      if (!firstFailure) {
        firstFailure = { provider: candidate, reason, error: err };
      } else {
        throw err;
      }
    }
  }

  throw (
    firstFailure?.error ??
    new Error('Neither Gemini nor Cloudflare Workers AI is configured on the server.')
  );
}
