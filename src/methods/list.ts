import { GplayError } from '../errors';
import { extractScriptData } from '../extract';
import { createTransport, type Transport } from '../transport';
import type { AppSummary } from '../types';
import { locale, summariesFrom, PLAY, type BaseOptions } from './shared';

export interface ListOptions extends BaseOptions {
  /** Play category id, e.g. `GAME`, `TOOLS`, `FINANCE`. Default `APPLICATION`. */
  category?: string;
  num?: number;
}

/** The popular apps shown at the top of a category page. */
export async function listWith(t: Transport, o: ListOptions = {}): Promise<AppSummary[]> {
  const cat = o.category ?? 'APPLICATION';
  if (!/^[A-Z_]+$/.test(cat)) throw new GplayError(`invalid category "${cat}"`, 'BAD_INPUT');
  const path = cat === 'APPLICATION' ? '/store/apps' : `/store/apps/category/${cat}`;
  const html = await t.get(`${PLAY}${path}?${new URLSearchParams(locale(o))}`);
  return summariesFrom(extractScriptData(html), 'w3QCWb', [0, 1, 0, 21, 0], { strict: o.strict ?? true, num: o.num ?? 20 });
}
export const list = (o: ListOptions = {}) => listWith(createTransport(o), o);
