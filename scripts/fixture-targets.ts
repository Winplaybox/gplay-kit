import { CANARY_APPS, CANARY_SEARCH_TERMS } from './canary-apps';

export interface Target {
  method: string;
  name: string;
  ext: 'html' | 'json';
  kind: 'get' | 'post';
  url: string;
  body?: string;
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
  return t;
}
