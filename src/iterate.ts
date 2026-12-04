export interface Page<T> {
  data: T[];
  nextPaginationToken: string | null;
}

/** Turn a token-paginated call into an async iterator; stops when the token runs out or `limit` is hit. */
export async function* iterate<T>(
  page: (token?: string) => Promise<Page<T>>,
  opts: { limit?: number } = {},
): AsyncGenerator<T, void, undefined> {
  const limit = opts.limit ?? Infinity;
  let yielded = 0;
  let token: string | undefined;
  while (yielded < limit) {
    const res = await page(token);
    for (const item of res.data) {
      if (yielded >= limit) return;
      yield item;
      yielded++;
    }
    if (!res.nextPaginationToken) return;
    token = res.nextPaginationToken;
  }
}
