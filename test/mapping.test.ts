import { describe, it, expect } from 'vitest';
import { applyMapping, type FieldSpec } from '../src/mapping';
import { ParseError } from '../src/errors';
import type { ExtractResult } from '../src/extract';

const ex = (data: Record<string, unknown>, sr: Record<string, { id: string }> = {}): ExtractResult => ({
  data,
  serviceRequests: sr,
});
interface T { title: string; score?: number; tags?: string[] }

describe('applyMapping', () => {
  const spec: { [K in keyof T]-?: FieldSpec<T[K]> } = {
    title: { path: ['ds:5', 0, 1], required: true },
    score: { path: ['ds:6', 2], map: (v) => (v as number) * 2 },
    tags: { path: ['ds:6', 3] },
  };

  it('reads values and applies map', () => {
    const { value, warnings } = applyMapping<T>('app', spec, ex({ 'ds:5': [[0, 'Hi']], 'ds:6': [0, 0, 4, ['a']] }), { strict: true });
    expect(value).toEqual({ title: 'Hi', score: 8, tags: ['a'] });
    expect(warnings).toEqual([]);
  });

  it('strict + missing required throws ParseError', () => {
    try {
      applyMapping<T>('app', spec, ex({ 'ds:5': [[0]] }), { strict: true });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ParseError);
      expect((e as ParseError).field).toBe('title');
      expect((e as ParseError).path).toEqual(['ds:5', 0, 1]);
    }
  });

  it('non-strict returns undefined plus one warning', () => {
    const { value, warnings } = applyMapping<T>('app', spec, ex({}), { strict: false });
    expect(value.title).toBeUndefined();
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('title');
  });

  it('optional missing gives no warning and map is skipped', () => {
    let called = false;
    const s = { title: { path: ['ds:1'], map: () => { called = true; return 'x'; } } } as { [K in keyof Pick<T, 'title'>]-?: FieldSpec<string> };
    const { warnings } = applyMapping<Pick<T, 'title'>>('app', s, ex({}), { strict: true });
    expect(called).toBe(false);
    expect(warnings).toEqual([]);
  });

  it('map that throws on required field is a ParseError (strict)', () => {
    const s = { title: { path: ['ds:1'], required: true, map: () => { throw new Error('boom'); } } } as { [K in keyof Pick<T, 'title'>]-?: FieldSpec<string> };
    expect(() => applyMapping('app', s, ex({ 'ds:1': 'x' }), { strict: true })).toThrow(ParseError);
  });

  it('service resolves root key via request id', () => {
    const s = { tags: { path: [0, 1], service: 'UsvDTd' } } as { [K in keyof Pick<T, 'tags'>]-?: FieldSpec<string[]> };
    const { value } = applyMapping<Pick<T, 'tags'>>('app', s, ex({ 'ds:9': [[0, ['z']]] }, { 'ds:9': { id: 'UsvDTd' } }), { strict: true });
    expect(value.tags).toEqual(['z']);
  });
});
