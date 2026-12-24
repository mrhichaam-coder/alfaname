import { describe, expect, it, vi } from 'vitest';
import { extractRemoteIp, verifyTurnstileToken } from './turnstile.ts';

describe('Cloudflare Turnstile verification', () => {
  it('extracts the first IP from x-forwarded-for', () => {
    const ip = extractRemoteIp({
      headers: { 'x-forwarded-for': '203.0.113.42, 10.0.0.1' },
      ip: '127.0.0.1',
      socket: { remoteAddress: '127.0.0.1' },
    } as never);
    expect(ip).toBe('203.0.113.42');
  });

  it('fails closed with 503 when TURNSTILE_SECRET_KEY is missing', async () => {
    const fetchSpy = vi.fn();
    const res = await verifyTurnstileToken({
      token: 'valid-token',
      secretKey: '',
      fetchImpl: fetchSpy,
    });
    expect(res).toEqual({
      ok: false,
      status: 503,
      error: 'Security verification is not configured on the server.',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('fails closed with 400 when token is missing', async () => {
    const fetchSpy = vi.fn();
    const res = await verifyTurnstileToken({
      token: '',
      secretKey: 'test-secret',
      fetchImpl: fetchSpy,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('posts application/x-www-form-urlencoded to siteverify and succeeds when verified', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 200 }),
    );
    const res = await verifyTurnstileToken({
      token: 'tok-123',
      remoteIp: '203.0.113.42',
      secretKey: 'sec-456',
      fetchImpl: fetchSpy,
    });
    expect(res).toEqual({ ok: true });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(init.body).toBe('secret=sec-456&response=tok-123&remoteip=203.0.113.42');
  });

  it('fails closed with 403 when Cloudflare returns success: false', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }),
        { status: 200 },
      ),
    );
    const res = await verifyTurnstileToken({
      token: 'bad-tok',
      secretKey: 'sec-456',
      fetchImpl: fetchSpy,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(403);
      expect(res.errorCodes).toEqual(['invalid-input-response']);
    }
  });

  it('fails closed with 403 when network throws', async () => {
    const fetchSpy = vi.fn().mockRejectedValue(new Error('network down'));
    const res = await verifyTurnstileToken({
      token: 'tok-123',
      secretKey: 'sec-456',
      fetchImpl: fetchSpy,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.status).toBe(403);
  });
});
