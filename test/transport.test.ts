import { describe, it, expect, vi, afterEach } from 'vitest';
import { createTransport } from '../src/transport';
import { NotFoundError, RateLimitError, ConsentWallError, HttpError } from '../src/errors';

type Init = { status?: number; url?: string; headers?: Record<string, string> };
const res = (body: string, init: Init = {}) =>
  ({
    ok: (init.status ?? 200) < 400,
    status: init.status ?? 200,
    url: init.url ?? 'https://play.google.com/x',
    headers: new Headers(init.headers),
    text: async () => body,
  }) as unknown as Response;

afterEach(() => vi.useRealTimers());

describe('transport', () => {
  it('maps 404 to NotFoundError without retrying', async () => {
    const f = vi.fn(async () => res('', { status: 404 }));
    const t = createTransport({ fetch: f as never, backoffBaseMs: 1 });
    await expect(t.get('https://x')).rejects.toBeInstanceOf(NotFoundError);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('retries 503 twice then succeeds', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(res('', { status: 503 }))
      .mockResolvedValueOnce(res('', { status: 503 }))
      .mockResolvedValueOnce(res('ok'));
    const t = createTransport({ fetch: f as never, retries: 3, backoffBaseMs: 1 });
    expect(await t.get('https://x')).toBe('ok');
    expect(f).toHaveBeenCalledTimes(3);
  });

  it('honors Retry-After then throws RateLimitError when exhausted', async () => {
    vi.useFakeTimers();
    const f = vi.fn(async () => res('', { status: 429, headers: { 'retry-after': '1' } }));
    const t = createTransport({ fetch: f as never, retries: 1, backoffBaseMs: 1 });
    const p = t.get('https://x').catch((e) => e);
    await vi.advanceTimersByTimeAsync(999);
    expect(f).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2);
    const err = await p;
    expect(err).toBeInstanceOf(RateLimitError);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('throws HttpError for non-retryable 4xx/5xx after retries', async () => {
    const f = vi.fn(async () => res('', { status: 500 }));
    const t = createTransport({ fetch: f as never, retries: 1, backoffBaseMs: 1 });
    await expect(t.get('https://x')).rejects.toBeInstanceOf(HttpError);
  });

  it('rate-limits: third call within window waits', async () => {
    vi.useFakeTimers();
    const f = vi.fn(async () => res('ok'));
    const t = createTransport({ fetch: f as never, rateLimit: { requests: 2, perMs: 1000 } });
    const ps = [t.get('a'), t.get('b'), t.get('c')];
    await vi.advanceTimersByTimeAsync(10);
    expect(f).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1000);
    await Promise.all(ps);
    expect(f).toHaveBeenCalledTimes(3);
  });

  it('detects consent wall redirect', async () => {
    const f = vi.fn(async () => res('x', { url: 'https://consent.google.com/m?continue=...' }));
    const t = createTransport({ fetch: f as never });
    await expect(t.get('https://play.google.com/store/apps')).rejects.toBeInstanceOf(ConsentWallError);
  });

  it('abort during backoff rejects and stops further fetches', async () => {
    vi.useFakeTimers();
    const ac = new AbortController();
    const f = vi.fn(async () => res('', { status: 503 }));
    const t = createTransport({ fetch: f as never, retries: 5, backoffBaseMs: 10_000, signal: ac.signal });
    const p = t.get('https://x').catch((e) => e);
    await vi.advanceTimersByTimeAsync(1);
    ac.abort();
    const err = await p;
    expect((err as Error).name).toBe('AbortError');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('cache hit skips fetch; no cache by default', async () => {
    const store = new Map<string, string>();
    const cache = { get: (k: string) => store.get(k), set: (k: string, v: string) => void store.set(k, v) };
    const f = vi.fn(async () => res('body'));
    const t = createTransport({ fetch: f as never, cache });
    await t.get('https://x');
    await t.get('https://x');
    expect(f).toHaveBeenCalledTimes(1);
    const g = vi.fn(async () => res('body'));
    const t2 = createTransport({ fetch: g as never });
    await t2.get('https://x');
    await t2.get('https://x');
    expect(g).toHaveBeenCalledTimes(2);
  });

  it('post sends body and custom headers', async () => {
    const f = vi.fn(async () => res('ok'));
    const t = createTransport({ fetch: f as never, headers: { 'x-a': '1' } });
    await t.post('https://x', 'a=b', { headers: { 'x-b': '2' } });
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('a=b');
    const h = init.headers as Record<string, string>;
    expect(h['x-a']).toBe('1');
    expect(h['x-b']).toBe('2');
  });
});
