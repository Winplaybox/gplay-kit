import { GplayError } from '../errors';
import { iterate } from '../iterate';
import { callRpc } from '../rpc';
import { walk } from '../mapping';
import { createTransport, type Transport } from '../transport';
import type { Review } from '../types';
import { need, locale, type BaseOptions } from './shared';

export type ReviewSort = 'newest' | 'rating' | 'helpfulness';
const SORT: Record<ReviewSort, number> = { helpfulness: 1, newest: 2, rating: 3 };

export interface ReviewsOptions extends BaseOptions {
  appId: string;
  sort?: ReviewSort;
  /** Reviews per page. Default 100. */
  num?: number;
  nextPaginationToken?: string;
}

export interface ReviewsPage {
  data: Review[];
  nextPaginationToken: string | null;
}

const s = (v: unknown) => (typeof v === 'string' ? v : undefined);
const n = (v: unknown) => (typeof v === 'number' ? v : undefined);

export function parseReview(r: unknown): Review | undefined {
  const id = s(walk(r, [0]));
  const score = n(walk(r, [2]));
  if (!id || score === undefined) return undefined;
  const date = n(walk(r, [5, 0]));
  const replyDate = n(walk(r, [7, 2, 0]));
  return {
    id,
    userName: s(walk(r, [1, 0])) ?? '',
    userImage: s(walk(r, [1, 3, 2])),
    score,
    text: s(walk(r, [4])),
    date: date === undefined ? undefined : date * 1000,
    thumbsUp: n(walk(r, [6])),
    version: s(walk(r, [10])),
    replyText: s(walk(r, [7, 1])),
    replyDate: replyDate === undefined ? undefined : replyDate * 1000,
  };
}

export async function reviewsWith(t: Transport, o: ReviewsOptions): Promise<ReviewsPage> {
  const appId = need(o?.appId, 'appId');
  const sortKey = o.sort ?? 'newest';
  const sort = SORT[sortKey];
  if (!sort) throw new GplayError(`unknown sort "${sortKey}" (use newest, rating or helpfulness)`, 'BAD_INPUT');
  const args = [
    null,
    [2, sort, [o.num ?? 100, null, o.nextPaginationToken ?? null], null, [null, null, null, null, null, null, null, null, 2]],
    [appId, 7],
  ];
  const { hl, gl } = locale(o);
  const data = await callRpc(t, 'oCPfdb', args, { hl, gl });
  const raw = walk(data, [0]);
  const list = Array.isArray(raw) ? raw.map(parseReview).filter((r): r is Review => !!r) : [];
  const token = walk(data, [1, 1]);
  return { data: list, nextPaginationToken: typeof token === 'string' && list.length ? token : null };
}

function build(t: Transport) {
  const fn = (o: ReviewsOptions) => reviewsWith(t, o);
  fn.iterate = (o: ReviewsOptions & { limit?: number }) =>
    iterate((token) => reviewsWith(t, { ...o, nextPaginationToken: token ?? o.nextPaginationToken }), { limit: o.limit });
  return fn;
}

/** Paginated reviews. Use `reviews.iterate({ appId, limit: 500 })` to stream many. */
export const reviews = Object.assign((o: ReviewsOptions) => reviewsWith(createTransport(o), o), {
  iterate: (o: ReviewsOptions & { limit?: number }) => build(createTransport(o)).iterate(o),
});
