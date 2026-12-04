import { GplayError } from '../errors';
import { extractScriptData } from '../extract';
import { applyMapping } from '../mapping';
import { appMapping } from '../mappings/app';
import { createTransport, type Transport, type TransportOptions } from '../transport';
import type { AppDetails } from '../types';

export interface AppOptions extends TransportOptions {
  appId: string;
  lang?: string;
  country?: string;
  /** Throw ParseError on missing required fields (default true). */
  strict?: boolean;
}

export async function appWith(transport: Transport, opts: AppOptions): Promise<AppDetails> {
  if (!opts?.appId || typeof opts.appId !== 'string') throw new GplayError('appId is required', 'BAD_INPUT');
  const url =
    'https://play.google.com/store/apps/details?' +
    new URLSearchParams({ id: opts.appId, hl: opts.lang ?? 'en', gl: opts.country ?? 'us' });
  const html = await transport.get(url);
  const { value, warnings } = applyMapping<AppDetails>('app', appMapping as never, extractScriptData(html), {
    strict: opts.strict ?? true,
  });
  const result: AppDetails = { ...value, appId: opts.appId, url };
  if (warnings.length) result.warnings = warnings;
  return result;
}

export const app = (opts: AppOptions): Promise<AppDetails> => appWith(createTransport(opts), opts);
