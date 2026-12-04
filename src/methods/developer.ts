import { extractScriptData } from '../extract';
import { createTransport, type Transport } from '../transport';
import type { AppSummary } from '../types';
import { need, locale, summariesFrom, PLAY, type BaseOptions } from './shared';

export interface DeveloperOptions extends BaseOptions {
  /** Numeric developer id (from `app().developerId`). */
  devId: string;
  num?: number;
}

export async function developerWith(t: Transport, o: DeveloperOptions): Promise<AppSummary[]> {
  const html = await t.get(`${PLAY}/store/apps/dev?${new URLSearchParams({ id: need(o?.devId, 'devId'), ...locale(o) })}`);
  return summariesFrom(extractScriptData(html), 'MRTdke', [0, 1, 0, 21, 0], { strict: o.strict ?? true, num: o.num ?? 60 });
}
export const developer = (o: DeveloperOptions) => developerWith(createTransport(o), o);
