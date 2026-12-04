import { describe, it, expect, vi } from 'vitest';
import { iterate } from '../src/iterate';

const pages = [
  { data: [1, 2], nextPaginationToken: 't1' },
  { data: [3, 4], nextPaginationToken: 't2' },
  { data: [5], nextPaginationToken: null },
];
const source = () => {
  const fn = vi.fn(async (token?: string) => pages[token ? Number(token.slice(1)) : 0]!);
  return fn;
};

describe('iterate', () => {
  it('yields all items across pages in order', async () => {
    const out: number[] = [];
    for await (const x of iterate(source())) out.push(x);
    expect(out).toEqual([1, 2, 3, 4, 5]);
  });
  it('respects limit', async () => {
    const out: number[] = [];
    for await (const x of iterate(source(), { limit: 3 })) out.push(x);
    expect(out).toEqual([1, 2, 3]);
  });
  it('break stops further page calls', async () => {
    const fn = source();
    for await (const x of iterate(fn)) if (x === 1) break;
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it('empty first page ends cleanly', async () => {
    const out: unknown[] = [];
    for await (const x of iterate(async () => ({ data: [], nextPaginationToken: null }))) out.push(x);
    expect(out).toEqual([]);
  });
});
