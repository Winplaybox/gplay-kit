import { describe, it, expect, vi, afterEach } from 'vitest';
import { createClient } from '../src/client';
import { run } from '../src/cli';
import { fakeFetch, fixture } from './helpers';

afterEach(() => vi.unstubAllGlobals());

describe('createClient', () => {
  it('shares one rate limiter across methods', async () => {
    const f = fakeFetch([['details', fixture('app/translate-en-us.html')]]);
    const c = createClient({ fetch: f, rateLimit: { requests: 1, perMs: 300 } });
    const t0 = Date.now();
    await c.app({ appId: 'x.y' });
    await c.permissions({ appId: 'x.y', short: true });
    expect(Date.now() - t0).toBeGreaterThanOrEqual(280);
  });
  it('applies default lang/country and lets calls override', async () => {
    const seen: string[] = [];
    const f = (async (u: string) => {
      seen.push(u);
      return { ok: true, status: 200, url: u, headers: new Headers(), text: async () => fixture('app/translate-en-us.html') } as unknown as Response;
    }) as typeof fetch;
    const c = createClient({ fetch: f, lang: 'hi', country: 'in' });
    await c.app({ appId: 'x.y' });
    await c.app({ appId: 'x.y', lang: 'fr' });
    expect(seen[0]).toContain('hl=hi');
    expect(seen[0]).toContain('gl=in');
    expect(seen[1]).toContain('hl=fr');
  });
});

describe('cli', () => {
  it('prints JSON for app', async () => {
    vi.stubGlobal('fetch', fakeFetch([['details', fixture('app/translate-en-us.html')]]));
    const out: string[] = [];
    const code = await run(['app', 'com.google.android.apps.translate'], (s) => out.push(s));
    expect(code).toBe(0);
    expect(JSON.parse(out.join('')).title).toBe('Google Translate');
  });
  it('unknown method exits 1', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await run(['nope'], () => undefined)).toBe(1);
    expect(err).toHaveBeenCalled();
  });
  it('no args prints usage with exit 1', async () => {
    const out: string[] = [];
    expect(await run([], (s) => out.push(s))).toBe(1);
    expect(out.join('')).toContain('Methods:');
  });
  it('library error -> stderr + exit 1', async () => {
    vi.stubGlobal('fetch', fakeFetch([]));
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await run(['app', 'no.such'], () => undefined)).toBe(1);
    expect(String(err.mock.calls[0]?.[0])).toContain('NotFoundError');
  });
});
