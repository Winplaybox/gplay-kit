import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';

export const fixture = (rel: string) =>
  gunzipSync(readFileSync(join(__dirname, 'fixtures', rel + '.gz'))).toString('utf8');

/** A fetch that serves fixtures; first matching `[urlPart, body]` wins. */
export function fakeFetch(routes: [string, string][], status = 200): typeof fetch {
  return (async (url: string) => {
    const hit = routes.find(([part]) => String(url).includes(part));
    const body = hit ? hit[1] : '';
    const st = hit ? status : 404;
    return { ok: st < 400, status: st, url: String(url), headers: new Headers(), text: async () => body } as unknown as Response;
  }) as typeof fetch;
}
