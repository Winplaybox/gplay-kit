// Plain-Node smoke test of the BUILT package (no dev tooling), so it runs on Node 18.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const html = gunzipSync(readFileSync('test/fixtures/app/clash-of-clans-en-us.html.gz')).toString('utf8');
const fetchStub = async (url) => ({ ok: true, status: 200, url: String(url), headers: new Headers(), text: async () => html });

const esm = await import('../dist/index.js');
const cjs = createRequire(import.meta.url)('../dist/index.cjs');
for (const lib of [esm, cjs]) {
  for (const m of ['app', 'search', 'list', 'developer', 'similar', 'permissions', 'categories', 'reviews', 'suggest', 'createClient']) {
    assert.equal(typeof lib[m] ?? lib.default?.[m], 'function', `missing export ${m}`);
  }
  const a = await lib.app({ appId: 'com.supercell.clashofclans', fetch: fetchStub });
  assert.equal(a.appId, 'com.supercell.clashofclans');
  assert.ok(a.title && a.developer && a.icon);
}
console.log(`smoke ok on node ${process.version}`);
