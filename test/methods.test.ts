import { describe, it, expect } from 'vitest';
import { search, list, developer, similar, permissions, categories } from '../src/index';
import { fakeFetch, fixture } from './helpers';
import { summariesFrom } from '../src/methods/shared';
import { ParseError } from '../src/errors';

const appPage = () => fixture('app/translate-en-us.html');

describe('search()', () => {
  it('returns app summaries from the real page', async () => {
    const r = await search({ term: 'panda', fetch: fakeFetch([['search', fixture('search/panda.html')]]) });
    expect(r.length).toBeGreaterThan(5);
    for (const a of r) {
      expect(a.appId).toMatch(/^[\w.]+$/);
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.icon).toMatch(/^https:/);
      expect(a.url).toContain(a.appId);
    }
    expect(r.some((a) => typeof a.score === 'number')).toBe(true);
    expect(r.some((a) => a.free === true)).toBe(true);
  });
  it('respects num', async () => {
    const r = await search({ term: 'panda', num: 3, fetch: fakeFetch([['search', fixture('search/panda.html')]]) });
    expect(r).toHaveLength(3);
  });
  it('page with no results -> []', async () => {
    expect(await search({ term: 'zzzz', fetch: fakeFetch([['search', '<html></html>']]) })).toEqual([]);
  });
  it('rejects missing term', async () => {
    await expect(search({} as never)).rejects.toThrow(/term/);
  });
  it('second fixture parses too', async () => {
    const r = await search({ term: 'photo editor', fetch: fakeFetch([['search', fixture('search/photo-editor.html')]]) });
    expect(r.length).toBeGreaterThan(5);
  });
});

describe('list()', () => {
  it('parses a category page', async () => {
    const r = await list({ category: 'GAME', fetch: fakeFetch([['category/GAME', fixture('list/game-top-free.html')]]) });
    expect(r.length).toBe(20);
    expect(r[0]!.title.length).toBeGreaterThan(0);
  });
  it('rejects invalid category', async () => {
    await expect(list({ category: '../x' })).rejects.toThrow(/category/);
  });
  it('empty page -> []', async () => {
    expect(await list({ fetch: fakeFetch([['store/apps', '<html></html>']]) })).toEqual([]);
  });
});

describe('developer()', () => {
  it('parses a developer page', async () => {
    const r = await developer({ devId: '5700313618786177705', fetch: fakeFetch([['dev?', fixture('developer/google-llc.html')]]) });
    expect(r.length).toBeGreaterThan(3);
    expect(r.some((a) => a.appId === 'com.google.android.apps.translate')).toBe(true);
  });
  it('requires devId', async () => {
    await expect(developer({} as never)).rejects.toThrow(/devId/);
  });
});

describe('similar() / permissions()', () => {
  const f = () => fakeFetch([['details', appPage()]]);
  it('similar apps exclude nothing weird and have ids', async () => {
    const r = await similar({ appId: 'com.google.android.apps.translate', fetch: f() });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((a) => a.appId && a.title)).toBe(true);
  });
  it('permissions long and short', async () => {
    const long = await permissions({ appId: 'x.y', fetch: f() });
    expect(long.length).toBeGreaterThan(0);
    expect(long[0]).toHaveProperty('permission');
    expect(long[0]).toHaveProperty('type');
    const short = await permissions({ appId: 'x.y', short: true, fetch: f() });
    expect(short).toContain('Camera');
  });
});

describe('categories()', () => {
  it('lists category ids', async () => {
    const r = await categories({
      fetch: fakeFetch([['category/GAME', fixture('list/game-top-free.html')], ['store/apps?', fixture('categories/home.html')]]),
    });
    expect(r).toContain('TOOLS');
    expect(r).toContain('GAME_ACTION');
    expect(r.length).toBeGreaterThan(40);
    expect(r.every((c) => /^[A-Z_]+$/.test(c))).toBe(true);
  });
});

describe('robustness', () => {
  it('list() default uses the apps home page', async () => {
    const r = await list({ fetch: fakeFetch([['store/apps?', fixture('categories/home.html')]]) });
    expect(r.length).toBeGreaterThan(5);
  });
  const good = () => {
    const c: unknown[] = [];
    c[0] = ['a.b', 7];
    c[1] = [null, 2, null, [null, null, 'https://img/x']];
    c[3] = 'Title';
    return c;
  };
  const ex = (items: unknown[]) => ({ data: { 'ds:1': items }, serviceRequests: { 'ds:1': { id: 'X' } } });

  it('skips one odd entry but keeps the rest', () => {
    const r = summariesFrom(ex([good(), [null, null, null, 'no id or icon'], good()]), 'X', [], { strict: true });
    expect(r).toHaveLength(2);
  });
  it('throws ParseError when nothing parses (strict)', () => {
    expect(() => summariesFrom(ex([[null], [null]]), 'X', [], { strict: true })).toThrow(ParseError);
  });
  it('returns [] when nothing parses (non-strict)', () => {
    expect(summariesFrom(ex([[null]]), 'X', [], { strict: false })).toEqual([]);
  });
});
