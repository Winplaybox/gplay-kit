import { GplayError } from '../errors';
import { applyMapping, serviceRoot, walk, type Path } from '../mapping';
import type { ExtractResult } from '../extract';
import { summaryMapping } from '../mappings/summary';
import type { AppSummary } from '../types';
import type { TransportOptions } from '../transport';

export interface BaseOptions extends TransportOptions {
  lang?: string;
  country?: string;
  strict?: boolean;
}

export const PLAY = 'https://play.google.com';

export function need(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new GplayError(`${name} is required`, 'BAD_INPUT');
  return value;
}

export function locale(o: BaseOptions) {
  return { hl: o.lang ?? 'en', gl: o.country ?? 'us' };
}

/** Parse app containers found at `path` under a service root; `slot` unwraps an extra wrapper level. */
export function summariesFrom(
  ex: ExtractResult,
  serviceId: string,
  path: Path,
  opts: { strict: boolean; slot?: number; num?: number },
): AppSummary[] {
  const list = walk(serviceRoot(ex, serviceId), path);
  if (!Array.isArray(list)) return [];
  const out: AppSummary[] = [];
  for (const entry of list) {
    const container = opts.slot === undefined ? entry : (entry as unknown[] | null)?.[opts.slot];
    if (!container) continue;
    const { value } = applyMapping<Omit<AppSummary, 'url'>>(
      'summary',
      summaryMapping,
      { data: { i: container }, serviceRequests: {} },
      { strict: opts.strict },
    );
    out.push({ ...value, url: `${PLAY}/store/apps/details?id=${value.appId}` } as AppSummary);
    if (opts.num && out.length >= opts.num) break;
  }
  return out;
}
