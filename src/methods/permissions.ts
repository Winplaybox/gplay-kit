import { extractScriptData } from '../extract';
import { serviceRoot, walk } from '../mapping';
import { createTransport, type Transport } from '../transport';
import type { Permission } from '../types';
import { need, locale, PLAY, type BaseOptions } from './shared';

export interface PermissionsOptions extends BaseOptions {
  appId: string;
  /** Return only the permission group names (deduplicated). */
  short?: boolean;
}

export async function permissionsWith(t: Transport, o: PermissionsOptions): Promise<Permission[] | string[]> {
  const html = await t.get(`${PLAY}/store/apps/details?${new URLSearchParams({ id: need(o?.appId, 'appId'), ...locale(o) })}`);
  const ex = extractScriptData(html);
  const groups = walk(serviceRoot(ex, 'Ws7gDc'), [1, 2, 74, 2, 0]);
  const out: Permission[] = [];
  if (Array.isArray(groups)) {
    for (const g of groups as unknown[][]) {
      const type = g?.[0];
      if (typeof type !== 'string') continue;
      for (const item of (g[2] as unknown[][] | undefined) ?? []) {
        if (typeof item?.[1] === 'string') out.push({ permission: item[1], type });
      }
    }
  }
  return o.short ? [...new Set(out.map((p) => p.type))] : out;
}
export const permissions = (o: PermissionsOptions) => permissionsWith(createTransport(o), o);
