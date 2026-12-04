import { extractScriptData } from '../extract';
import { serviceRoot, walk } from '../mapping';
import { createTransport, type Transport } from '../transport';
import type { AppSummary } from '../types';
import { need, locale, summariesFrom, PLAY, type BaseOptions } from './shared';

export interface SimilarOptions extends BaseOptions {
  appId: string;
  num?: number;
}

export async function similarWith(t: Transport, o: SimilarOptions): Promise<AppSummary[]> {
  const html = await t.get(`${PLAY}/store/apps/details?${new URLSearchParams({ id: need(o?.appId, 'appId'), ...locale(o) })}`);
  const ex = extractScriptData(html);
  const clusters = walk(serviceRoot(ex, 'ag2B9c'), [1, 1]);
  if (!Array.isArray(clusters)) return [];
  const idx = clusters.findIndex((c) => walk(c, [21, 0]) !== undefined);
  if (idx < 0) return [];
  return summariesFrom(ex, 'ag2B9c', [1, 1, idx, 21, 0], { strict: o.strict ?? true, num: o.num ?? 20 });
}
export const similar = (o: SimilarOptions) => similarWith(createTransport(o), o);
