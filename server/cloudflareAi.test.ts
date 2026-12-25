import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildCloudflareDomainPrompts,
  CloudflareGenerateRequestSchema,
  generateDomainsWithCloudflareFallback,
  parseDomainStringsFromAiOutput,
  stripThinkingAndFences,
} from './cloudflareAi.ts';

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.restoreAllMocks();
});

describe('Cloudflare Workers AI helpers', () => {
  it('builds dynamic prompts with exact JSON array instruction for all 3 modes', () => {
    const desc = buildCloudflareDomainPrompts({
      mode: 'description',
      query: 'AI bookkeeping for freelancers',
      country: 'All',
      extension: '.ai',
    });
    expect(desc.userPrompt).toContain('AI bookkeeping for freelancers');
    expect(desc.userPrompt).toContain('Return ONLY a valid JSON array of 10 domain name strings');
    expect(desc.extension).toBe('.ai');

    const twoWord = buildCloudflareDomainPrompts({
      mode: 'two-word',
      part1: 'Cloud',
      part2: 'Ledger',
      country: 'All',
      extension: 'com',
    });
    expect(twoWord.userPrompt).toContain('Part 1 word/theme: Cloud.');
    expect(twoWord.userPrompt).toContain('Part 2 word/theme: Ledger.');
    expect(twoWord.extension).toBe('.com');

    const geoUs = buildCloudflareDomainPrompts({
      mode: 'geo',
      country: 'US',
      jobOrService: 'Plumber',
      niche: 'Home Services',
      extension: '.com',
    });
    expect(geoUs.systemPrompt).toContain('STRICT COUNTRY FILTER: Every city or region MUST be located in US only.');
    expect(geoUs.userPrompt).toContain('Country filter: US.');
    expect(geoUs.userPrompt).toContain('Job / Service: Plumber.');
  });

  it('validates mode-specific request payloads with Zod', () => {
    expect(
      CloudflareGenerateRequestSchema.safeParse({
        mode: 'description',
        query: 'modern coffee roaster',
      }).success,
    ).toBe(true);

    expect(
      CloudflareGenerateRequestSchema.safeParse({
        mode: 'geo',
        country: 'UK',
        jobOrService: 'Dentist',
      }).success,
    ).toBe(true);

    expect(
      CloudflareGenerateRequestSchema.safeParse({
        mode: 'description',
        country: 'All',
      }).success,
    ).toBe(false);
  });

  it('strips Qwen <think> blocks, markdown code fences, and stray text', () => {
    const raw = `<think>Thinking through crisp startup brands...</think>\n\`\`\`json\n["AlphaFlow.com", "https://www.betamint.com", "alphaflow.com", "gamma"]\n\`\`\``;
    const stripped = stripThinkingAndFences(raw);
    expect(stripped).toContain('AlphaFlow.com');
    expect(stripped).not.toContain('<think>');
    expect(stripped).not.toContain('```');

    const parsed = parseDomainStringsFromAiOutput(raw, {
      defaultExtension: '.com',
      mode: 'description',
    });
    expect(parsed.domains).toEqual(['alphaflow.com', 'betamint.com', 'gamma.com']);
    expect(parsed.ideas).toHaveLength(3);
  });

  it('automatically falls back to Gemini when Cloudflare returns 429', async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'acct_1234567890';
    process.env.CLOUDFLARE_API_TOKEN = 'cf-test-token';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: false }), { status: 429 })),
    );

    const geminiFallback = vi.fn().mockResolvedValue(['FallbackOne.com', 'FallbackTwo.com']);
    const result = await generateDomainsWithCloudflareFallback(
      { mode: 'description', query: 'invoice tool', country: 'All', extension: '.com' },
      geminiFallback,
    );

    expect(geminiFallback).toHaveBeenCalledTimes(1);
    expect(result.provider).toBe('gemini');
    expect(result.fallbackUsed).toBe(true);
    expect(result.domains).toEqual(['fallbackone.com', 'fallbacktwo.com']);
  });

  it('returns Cloudflare results when Workers AI succeeds with valid JSON', async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'acct_1234567890';
    process.env.CLOUDFLARE_API_TOKEN = 'cf-test-token';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            result: {
              response: '```json\n["AustinPlumber.com", "DenverRoof.com", "austinplumber.com"]\n```',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    const geminiFallback = vi.fn();
    const result = await generateDomainsWithCloudflareFallback(
      { mode: 'geo', country: 'US', jobOrService: 'Plumber', extension: '.com' },
      geminiFallback,
    );

    expect(geminiFallback).not.toHaveBeenCalled();
    expect(result.provider).toBe('cloudflare');
    expect(result.fallbackUsed).toBe(false);
    expect(result.domains).toEqual(['austinplumber.com', 'denverroof.com']);
  });

  it('retries with the next active Cloudflare model on HTTP 410 and parses OpenAI choices shape', async () => {
    process.env.CLOUDFLARE_ACCOUNT_ID = 'acct_1234567890';
    process.env.CLOUDFLARE_API_TOKEN = 'cf-test-token';

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, errors: [{ code: 5028, message: 'Model deprecated' }] }),
          { status: 410, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            result: {
              choices: [
                {
                  index: 0,
                  message: {
                    role: 'assistant',
                    content: '["PulseLedger.com", "MintScope.com"]',
                  },
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const geminiFallback = vi.fn();
    const result = await generateDomainsWithCloudflareFallback(
      { mode: 'description', query: 'fintech ledger', country: 'All', extension: '.com' },
      geminiFallback,
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain('@cf/mistralai/mistral-small-3.1-24b-instruct');
    expect(String(fetchMock.mock.calls[1][0])).toContain('@cf/meta/llama-4-scout-17b-16e-instruct');
    expect(geminiFallback).not.toHaveBeenCalled();
    expect(result.provider).toBe('cloudflare');
    expect(result.domains).toEqual(['pulseledger.com', 'mintscope.com']);
  });
});
