import { extractScriptData } from '../extract';
import { serviceRoot, walk } from '../mapping';
import { createTransport, type Transport } from '../transport';
import type { AppSummary } from '../types';
import { need, locale, summariesFrom, PLAY, type BaseOptions } from './shared';

export interface SearchOptions extends BaseOptions {
  term: string;
  /** Max results (the first Play page holds about 20). Default 20. */
  num?: number;
  price?: 'all' | 'free' | 'paid';
}

export async function searchWith(t: Transport, o: SearchOptions): Promise<AppSummary[]> {
  const q: Record<string, string> = { q: need(o?.term, 'term'), c: 'apps', ...locale(o) };
  if (o.price === 'free') q.price = '1';
  if (o.price === 'paid') q.price = '2';
  const html = await t.get(`${PLAY}/store/search?${new URLSearchParams(q)}`);
  const ex = extractScriptData(html);
  const groups = walk(serviceRoot(ex, 'lGYRle'), [0, 1]);
  // A featured card shifts the result list by one slot, so locate it instead of hard-coding the index.
  const idx = Array.isArray(groups) ? groups.findIndex((g) => Array.isArray(walk(g, [22, 0]))) : -1;
  if (idx < 0) return [];
  return summariesFrom(ex, 'lGYRle', [0, 1, idx, 22, 0], {
    strict: o.strict ?? true,
    slot: 0,
    num: o.num ?? 20,
  });
}
export const search = (o: SearchOptions) => searchWith(createTransport(o), o);
