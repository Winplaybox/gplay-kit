import { describe, it, expect } from 'vitest';
import { app } from '../src/methods/app';
import { GplayError, NotFoundError, ParseError, ConsentWallError } from '../src/errors';
import { fakeFetch, fixture } from './helpers';

const translate = () => fixture('app/translate-en-us.html');

describe('app()', () => {
  it('parses Google Translate', async () => {
    const a = await app({ appId: 'com.google.android.apps.translate', fetch: fakeFetch([['translate', translate()]]) });
    expect(a.appId).toBe('com.google.android.apps.translate');
    expect(a.title).toBe('Google Translate');
    expect(a.developer).toBe('Google LLC');
    expect(a.developerId).toBe('5700313618786177705');
    expect(a.genreId).toBe('TOOLS');
    expect(a.free).toBe(true);
    expect(a.price).toBe(0);
    expect(a.currency).toBe('USD');
    expect(a.minInstalls).toBeGreaterThanOrEqual(1_000_000_000);
    expect(typeof a.score).toBe('number');
    expect(a.score!).toBeGreaterThan(3);
    expect(Object.keys(a.histogram!)).toEqual(['1', '2', '3', '4', '5']);
    expect(a.icon).toMatch(/^https:\/\//);
    expect(a.screenshots!.length).toBeGreaterThan(0);
    expect(a.description).not.toMatch(/<br|<\/?b>/);
    expect(a.description).toContain('\n');
    expect(a.updated).toBeGreaterThan(1_700_000_000_000);
    expect(a.warnings).toBeUndefined();
  });

  it('parses paid app price', async () => {
    const a = await app({ appId: 'com.mojang.minecraftpe', fetch: fakeFetch([['mojang', fixture('app/minecraft-paid-en-us.html')]]) });
    expect(a.free).toBe(false);
    expect(a.price).toBeCloseTo(6.99, 2);
    expect(a.priceText).toBe('$6.99');
    expect(a.currency).toBe('USD');
  });

  it('parses non-English / INR app', async () => {
    const a = await app({ appId: 'com.phonepe.app', lang: 'hi', country: 'in', fetch: fakeFetch([['phonepe', fixture('app/phonepe-in-hi-in.html')]]) });
    expect(a.title).toContain('PhonePe');
    expect(a.currency).toBe('INR');
    expect(a.genreId).toBe('FINANCE');
  });

  it('every recorded app fixture parses strictly', async () => {
    for (const f of ['clash-of-clans-en-us', 'spotify-en-us', 'whatsapp-en-us']) {
      const a = await app({ appId: 'x.y', fetch: fakeFetch([['x.y', fixture(`app/${f}.html`)]]) });
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.icon).toMatch(/^https:/);
    }
  });

  it('rejects missing appId', async () => {
    await expect(app({} as never)).rejects.toThrow(GplayError);
    await expect(app({} as never)).rejects.toThrow(/appId/);
  });

  it('404 -> NotFoundError', async () => {
    await expect(app({ appId: 'no.such', fetch: fakeFetch([]) })).rejects.toBeInstanceOf(NotFoundError);
  });

  it('page without data + strict -> ParseError; strict:false -> warnings', async () => {
    const f = fakeFetch([['bad', '<html>nothing</html>']]);
    await expect(app({ appId: 'bad.app', fetch: f })).rejects.toBeInstanceOf(ParseError);
    const r = await app({ appId: 'bad.app', fetch: f, strict: false });
    expect(r.warnings!.length).toBeGreaterThan(0);
  });

  it('consent redirect -> ConsentWallError', async () => {
    const f = (async () => ({ ok: true, status: 200, url: 'https://consent.google.com/m', headers: new Headers(), text: async () => '' })) as unknown as typeof fetch;
    await expect(app({ appId: 'a.b', fetch: f })).rejects.toBeInstanceOf(ConsentWallError);
  });
});
