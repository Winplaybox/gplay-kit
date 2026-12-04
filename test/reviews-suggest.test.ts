import { describe, it, expect } from 'vitest';
import { reviews, suggest } from '../src/index';
import { fakeFetch, fixture } from './helpers';
import { parseBatch } from '../src/rpc';

const p1 = () => fixture('reviews/translate-newest-p1.json');
const p2 = () => fixture('reviews/translate-newest-p2.json');
const token = () => ((parseBatch(p1(), 'oCPfdb') as unknown[][])[1] as string[])[1]!.slice(0, 24);

const paged = () => {
  const t = token();
  return ((url: string, init?: RequestInit) => {
    const body = String(init?.body ?? '');
    const text = body.includes(t) ? p2() : p1();
    return Promise.resolve({ ok: true, status: 200, url, headers: new Headers(), text: async () => text } as unknown as Response);
  }) as typeof fetch;
};

describe('reviews()', () => {
  it('parses a newest-first page', async () => {
    const r = await reviews({ appId: 'x.y', sort: 'newest', fetch: paged() });
    expect(r.data).toHaveLength(5);
    for (const v of r.data) {
      expect(v.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(v.score).toBeGreaterThanOrEqual(1);
      expect(v.score).toBeLessThanOrEqual(5);
      expect(v.date!).toBeGreaterThan(1_700_000_000_000);
    }
    const dates = r.data.map((v) => v.date!);
    expect([...dates].sort((a, b) => b - a)).toEqual(dates);
    expect(typeof r.nextPaginationToken).toBe('string');
  });
  it('follows the token to an older, different page', async () => {
    const a = await reviews({ appId: 'x.y', fetch: paged() });
    const b = await reviews({ appId: 'x.y', nextPaginationToken: a.nextPaginationToken!, fetch: paged() });
    expect(b.data[0]!.id).not.toBe(a.data[0]!.id);
    expect(b.data[0]!.date!).toBeLessThan(a.data[0]!.date!);
  });
  it('iterate streams across pages up to limit', async () => {
    const out: string[] = [];
    for await (const r of reviews.iterate({ appId: 'x.y', limit: 8, fetch: paged() })) out.push(r.id);
    expect(out).toHaveLength(8);
    expect(new Set(out).size).toBe(8);
  });
  it('keeps emoji/non-latin review text intact', async () => {
    const r = await reviews({ appId: 'x.y', fetch: paged() });
    expect(r.data.some((v) => /[^\u0000-\u007f]/.test(v.text ?? ''))).toBe(true);
  });
  it('Google returning no payload -> empty page', async () => {
    const none = `)]}'\n\n10\n[["wrb.fr","oCPfdb",null,null,null,[3],"generic"]]`;
    const r = await reviews({ appId: 'x.y', fetch: fakeFetch([['batchexecute', none]]) });
    expect(r).toEqual({ data: [], nextPaginationToken: null });
  });
  it('requires appId', async () => {
    await expect(reviews({} as never)).rejects.toThrow(/appId/);
  });
});

describe('suggest()', () => {
  it('returns suggestion strings', async () => {
    const r = await suggest({ term: 'panda', fetch: fakeFetch([['batchexecute', fixture('suggest/panda.json')]]) });
    expect(r.length).toBeGreaterThan(2);
    expect(r.every((x) => typeof x === 'string' && x.length > 0)).toBe(true);
    expect(r).toContain('panda');
  });
  it('num limits results', async () => {
    const r = await suggest({ term: 'panda', num: 3, fetch: fakeFetch([['batchexecute', fixture('suggest/panda.json')]]) });
    expect(r).toHaveLength(3);
  });
  it('requires term', async () => {
    await expect(suggest({} as never)).rejects.toThrow(/term/);
  });
});
