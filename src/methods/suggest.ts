import { callRpc } from '../rpc';
import { walk } from '../mapping';
import { createTransport, type Transport } from '../transport';
import { need, locale, type BaseOptions } from './shared';

export interface SuggestOptions extends BaseOptions {
  term: string;
  /** Max suggestions (Google returns up to 10). Default 10. */
  num?: number;
}

export async function suggestWith(t: Transport, o: SuggestOptions): Promise<string[]> {
  const term = need(o?.term, 'term');
  const { hl, gl } = locale(o);
  const data = await callRpc(t, 'IJ4APc', [[null, [term], [10], [2], 4]], { hl, gl, sourcePath: '/store/search' });
  const rows = walk(data, [0, 0]);
  if (!Array.isArray(rows)) return [];
  const out = rows.map((r) => (Array.isArray(r) ? r[0] : undefined)).filter((s): s is string => typeof s === 'string');
  return out.slice(0, o.num ?? 10);
}
export const suggest = (o: SuggestOptions) => suggestWith(createTransport(o), o);
