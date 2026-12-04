import { extractScriptData } from '../extract';
import { createTransport, type Transport } from '../transport';
import { CATEGORIES } from '../constants';
import { locale, PLAY, type BaseOptions } from './shared';

/** Known category ids plus any newly linked on the Play Store apps and games pages. */
export async function categoriesWith(t: Transport, o: BaseOptions = {}): Promise<string[]> {
  const qs = new URLSearchParams(locale(o));
  const pages = await Promise.all([t.get(`${PLAY}/store/apps?${qs}`), t.get(`${PLAY}/store/apps/category/GAME?${qs}`)]);
  const found = new Set<string>(CATEGORIES);
  const scan = (v: unknown) => {
    if (typeof v === 'string') {
      const m = /\/store\/apps\/category\/([A-Z][A-Z_]+)/.exec(v);
      if (m) found.add(m[1] as string);
    } else if (Array.isArray(v)) v.forEach(scan);
    else if (v && typeof v === 'object') Object.values(v).forEach(scan);
  };
  for (const html of pages) scan(extractScriptData(html).data);
  return [...found].sort();
}
export const categories = (o: BaseOptions = {}) => categoriesWith(createTransport(o), o);
