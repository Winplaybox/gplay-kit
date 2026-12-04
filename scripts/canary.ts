import { CANARY_APPS } from './canary-apps';
import { formatFailure } from './canary-format';

// Methods are registered here as they are implemented; unimplemented ones are listed, not hidden.
const api = (await import('../src/index')) as Record<string, unknown>;
const failures: string[] = [];
let ran = 0;

async function check(method: string, subject: string, run: (fn: (o: unknown) => Promise<unknown>) => Promise<unknown>) {
  const fn = api[method] as ((o: unknown) => Promise<unknown>) | undefined;
  if (!fn) {
    console.log(`SKIP ${method}: not implemented yet`);
    return;
  }
  ran++;
  try {
    await run(fn);
    console.log(`ok   ${method} ${subject}`);
  } catch (e) {
    failures.push(formatFailure(method, subject, e));
    console.error(`FAIL ${method} ${subject}: ${(e as Error).message}`);
  }
}

for (const a of CANARY_APPS) {
  await check('app', a.appId, (fn) => fn({ appId: a.appId, lang: a.lang, country: a.country, retries: 4, rateLimit: { requests: 1, perMs: 1500 } }));
}
await check('search', 'panda', (fn) => fn({ term: 'panda', num: 5 }));

if (failures.length) {
  console.error('\n' + failures.join('\n\n'));
  process.exit(1);
}
console.log(`canary passed (${ran} checks)`);
