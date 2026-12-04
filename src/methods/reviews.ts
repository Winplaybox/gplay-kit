import { extractScriptData } from '../extract';
import { serviceRoot, walk } from '../mapping';
import { createTransport, type Transport } from '../transport';
import type { Review } from '../types';
import { need, locale, PLAY, type BaseOptions } from './shared';

export interface ReviewsOptions extends BaseOptions {
  appId: string;
  num?: number;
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

/** First page of reviews shown on the app page (about 20, Google's default sort). */
export async function reviewsWith(t: Transport, o: ReviewsOptions): Promise<{ data: Review[]; nextPaginationToken: string | null }> {
  const html = await t.get(`${PLAY}/store/apps/details?${new URLSearchParams({ id: need(o?.appId, 'appId'), ...locale(o) })}`);
  const root = serviceRoot(extractScriptData(html), 'oCPfdb');
  const raw = walk(root, [0]);
  const data = Array.isArray(raw) ? raw.map(parseReview).filter((r): r is Review => !!r) : [];
  const token = walk(root, [1, 1]);
  return { data: data.slice(0, o.num ?? 20), nextPaginationToken: typeof token === 'string' ? token : null };
}
export const reviews = (o: ReviewsOptions) => reviewsWith(createTransport(o), o);
