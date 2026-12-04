import { CANARY_APPS, CANARY_SEARCH_TERMS } from './canary-apps';
import { buildBatch, parseBatch } from '../src/rpc';
import type { Transport } from '../src/transport';

export interface Target {
  method: string;
  name: string;
  ext: 'html' | 'json';
  kind: 'get' | 'post' | 'rpc';
  url: string;
  body?: string;
  /** For kind 'rpc': produces the raw text to store (may chain calls). */
  run?: (t: Transport) => Promise<string>;
}

const base = 'https://play.google.com/store';

/** Later tasks append POST/RPC targets here (reviews, suggest, permissions…). */
export function targets(): Target[] {
  const t: Target[] = [];
  for (const a of CANARY_APPS) {
    t.push({
      method: 'app',
      name: `${a.name}-${a.lang}-${a.country}`,
      ext: 'html',
      kind: 'get',
      url: `${base}/apps/details?id=${a.appId}&hl=${a.lang}&gl=${a.country}`,
    });
  }
  for (const term of CANARY_SEARCH_TERMS) {
    t.push({
      method: 'search',
      name: term.replace(/\s+/g, '-'),
      ext: 'html',
      kind: 'get',
      url: `${base}/search?q=${encodeURIComponent(term)}&c=apps&hl=en&gl=us`,
    });
  }
  t.push({ method: 'categories', name: 'home', ext: 'html', kind: 'get', url: `${base}/apps?hl=en&gl=us` });
  t.push({ method: 'list', name: 'game-top-free', ext: 'html', kind: 'get', url: `${base}/apps/category/GAME?hl=en&gl=us` });
  t.push({ method: 'developer', name: 'google-llc', ext: 'html', kind: 'get', url: `${base}/apps/dev?id=5700313618786177705&hl=en&gl=us` });
  const aid = 'com.google.android.apps.translate';
  const post = (t: Transport, rpc: string, args: unknown) => {
    const b = buildBatch(rpc, args);
    return t.post(b.url, b.body);
  };
  const revArgs = (sort: number | null, num: number, token: string | null) => [
    null,
    [2, sort, [num, null, token], null, [null, null, null, null, null, null, null, null, 2]],
    [aid, 7],
  ];
  t.push({ method: 'reviews', name: 'translate-newest-p1', ext: 'json', kind: 'rpc', url: '', run: (tr) => post(tr, 'oCPfdb', revArgs(2, 5, null)) });
  t.push({
    method: 'reviews',
    name: 'translate-newest-p2',
    ext: 'json',
    kind: 'rpc',
    url: '',
    run: async (tr) => {
      const first = parseBatch(await post(tr, 'oCPfdb', revArgs(2, 5, null)), 'oCPfdb') as unknown[][];
      const token = (first[1] as unknown[])?.[1] as string;
      return post(tr, 'oCPfdb', revArgs(2, 5, token));
    },
  });
  t.push({ method: 'reviews', name: 'translate-rating-p1', ext: 'json', kind: 'rpc', url: '', run: (tr) => post(tr, 'oCPfdb', revArgs(3, 5, null)) });
  t.push({ method: 'reviews', name: 'translate-helpful-p1', ext: 'json', kind: 'rpc', url: '', run: (tr) => post(tr, 'oCPfdb', revArgs(1, 5, null)) });
  t.push({ method: 'reviews', name: 'translate-newest-num100', ext: 'json', kind: 'rpc', url: '', run: (tr) => post(tr, 'oCPfdb', revArgs(2, 100, null)) });
  t.push({ method: 'suggest', name: 'panda', ext: 'json', kind: 'rpc', url: '', run: (tr) => post(tr, 'IJ4APc', [[null, ['panda'], [10], [2], 4]]) });
  return t;
}
