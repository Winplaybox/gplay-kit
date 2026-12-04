import { GplayError } from '../errors';
import { applyMapping, fromService, type Path } from '../mapping';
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

/**
 * Parse app containers found at `path` under a service root; `slot` unwraps an extra wrapper level.
 * Odd entries (ads, placeholders) are skipped, but if nothing at all parses the first error is thrown
 * (strict) so a real layout change is never hidden.
 */
export function summariesFrom(
  ex: ExtractResult,
  serviceId: string,
  path: Path,
  opts: { strict: boolean; slot?: number; num?: number },
): AppSummary[] {
  const list = fromService(ex, serviceId, path);
  if (!Array.isArray(list)) return [];
  const out: AppSummary[] = [];
  let firstError: unknown;
  let tried = 0;
  for (const entry of list) {
    const container = opts.slot === undefined ? entry : (entry as unknown[] | null)?.[opts.slot];
    if (!container) continue;
    tried++;
    try {
      const { value } = applyMapping<Omit<AppSummary, 'url'>>(
        'summary',
        summaryMapping,
        { data: { i: container }, serviceRequests: {} },
        { strict: true },
      );
      out.push({ ...value, url: `${PLAY}/store/apps/details?id=${value.appId}` } as AppSummary);
    } catch (e) {
      firstError ??= e;
    }
    if (opts.num && out.length >= opts.num) break;
  }
  if (tried > 0 && out.length === 0 && opts.strict) throw firstError;
  return out;
}
