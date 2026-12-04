import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { createTransport } from '../src/transport';
import { targets } from './fixture-targets';

const transport = createTransport({ rateLimit: { requests: 1, perMs: 1500 }, retries: 4 });
const root = join(process.cwd(), 'test', 'fixtures');
let failed = 0;

for (const t of targets()) {
  const file = join(root, t.method, `${t.name}.${t.ext}`);
  try {
    const body =
      t.kind === 'rpc' ? await t.run!(transport) : t.kind === 'get' ? await transport.get(t.url) : await transport.post(t.url, t.body ?? '');
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file + '.gz', gzipSync(body, { level: 9 }));
    console.log(`recorded ${t.method}/${t.name} (${body.length} bytes)`);
  } catch (e) {
    failed++;
    console.error(`FAILED ${t.method}/${t.name}: ${(e as Error).message}`);
  }
}
process.exit(failed ? 1 : 0);
