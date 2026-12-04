import { ParseError } from './errors';
import type { Transport } from './transport';

const PLAY = 'https://play.google.com';

export interface RpcOptions {
  hl?: string;
  gl?: string;
  sourcePath?: string;
}

/** Build the URL and form body for one Play Store `batchexecute` call. */
export function buildBatch(rpcid: string, args: unknown, o: RpcOptions = {}): { url: string; body: string } {
  const qs = new URLSearchParams({
    rpcids: rpcid,
    'source-path': o.sourcePath ?? '/store/apps/details',
    hl: o.hl ?? 'en',
    gl: o.gl ?? 'us',
    authuser: '0',
    'soc-app': '121',
    'soc-platform': '1',
    'soc-device': '1',
  });
  const freq = JSON.stringify([[[rpcid, JSON.stringify(args), null, 'generic']]]);
  return {
    url: `${PLAY}/_/PlayStoreUi/data/batchexecute?${qs}`,
    body: `f.req=${encodeURIComponent(freq)}&`,
  };
}

/** Pull the inner JSON payload for `rpcid` out of a batchexecute response. */
export function parseBatch(text: string, rpcid: string): unknown {
  const body = text.replace(/^\)\]\}'\s*/, '');
  for (const line of body.split('\n')) {
    const l = line.trim();
    if (!l.startsWith('[')) continue;
    let outer: unknown;
    try {
      outer = JSON.parse(l);
    } catch {
      continue;
    }
    if (!Array.isArray(outer)) continue;
    for (const row of outer) {
      if (Array.isArray(row) && row[0] === 'wrb.fr' && row[1] === rpcid) {
        if (typeof row[2] !== 'string') return null; // Google answered "no data"
        try {
          return JSON.parse(row[2]);
        } catch {
          break;
        }
      }
    }
  }
  throw new ParseError(`rpc:${rpcid}`, 'response', ['wrb.fr']);
}

export async function callRpc(t: Transport, rpcid: string, args: unknown, o: RpcOptions = {}): Promise<unknown> {
  const { url, body } = buildBatch(rpcid, args, o);
  return parseBatch(await t.post(url, body), rpcid);
}
