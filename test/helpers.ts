import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';

export const fixture = (rel: string) =>
  gunzipSync(readFileSync(join(__dirname, 'fixtures', rel + '.gz'))).toString('utf8');

/** A fetch that serves fixtures; first route whose url part (and optional request-body part) matches wins. */
export function fakeFetch(routes: [string, string, string?][], status = 200): typeof fetch {
  return (async (url: string, init?: RequestInit) => {
    const body = String(init?.body ?? '');
    const hit = routes.find(([part, , bodyPart]) => String(url).includes(part) && (!bodyPart || body.includes(bodyPart)));
    const st = hit ? status : 404;
    return { ok: st < 400, status: st, url: String(url), headers: new Headers(), text: async () => (hit ? hit[1] : '') } as unknown as Response;
  }) as typeof fetch;
}
