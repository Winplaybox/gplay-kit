import { CANARY_APPS } from './canary-apps';
import { formatFailure } from './canary-format';

// Methods are registered here as they are implemented; unimplemented ones are listed, not hidden.
const api = (await import('../src/index')) as Record<string, unknown>;
const failures: string[] = [];
let ran = 0;

// Optional fields vanish silently when Google moves them, so the canary demands the important ones.
const APP_FIELDS = ['title', 'summary', 'description', 'installs', 'minInstalls', 'score', 'ratings', 'histogram', 'developer', 'developerId', 'genre', 'genreId', 'icon', 'screenshots', 'contentRating', 'updated'];

function complete(method: string, value: unknown) {
  if (method === 'app') {
    const missing = APP_FIELDS.filter((f) => (value as Record<string, unknown>)[f] === undefined);
    if (missing.length) throw new Error(`app() lost fields: ${missing.join(', ')}`);
  } else if (Array.isArray(value) && value.length === 0) {
    throw new Error(`${method}() returned no results`);
  } else if (method === 'reviews' && (value as { data: unknown[] }).data.length === 0) {
    throw new Error('reviews() returned no reviews');
  }
}

async function check(method: string, subject: string, run: (fn: (o: unknown) => Promise<unknown>) => Promise<unknown>) {
  const fn = api[method] as ((o: unknown) => Promise<unknown>) | undefined;
  if (!fn) {
    console.log(`SKIP ${method}: not implemented yet`);
    return;
  }
  ran++;
  try {
    complete(method, await run(fn));
    console.log(`ok   ${method} ${subject}`);
  } catch (e) {
    failures.push(formatFailure(method, subject, e));
    console.error(`FAIL ${method} ${subject}: ${(e as Error).message}`);
  }
}

for (const a of CANARY_APPS) {
  await check('app', a.appId, (fn) => fn({ appId: a.appId, lang: a.lang, country: a.country, retries: 4, rateLimit: { requests: 1, perMs: 1500 } }));
}
const net = { retries: 4, rateLimit: { requests: 1, perMs: 1500 } };
const ID = 'com.google.android.apps.translate';
await check('search', 'panda', (fn) => fn({ term: 'panda', num: 5, ...net }));
await check('suggest', 'panda', (fn) => fn({ term: 'panda', ...net }));
await check('reviews', ID, (fn) => fn({ appId: ID, num: 5, ...net }));
await check('list', 'GAME', (fn) => fn({ category: 'GAME', ...net }));
await check('developer', 'Google LLC', (fn) => fn({ devId: '5700313618786177705', ...net }));
await check('similar', ID, (fn) => fn({ appId: ID, ...net }));
await check('permissions', ID, (fn) => fn({ appId: ID, ...net }));
await check('categories', 'home', (fn) => fn({ ...net }));

if (failures.length) {
  console.error('\n' + failures.join('\n\n'));
  process.exit(1);
}
console.log(`canary passed (${ran} checks)`);
