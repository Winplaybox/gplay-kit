import { ConsentWallError, GplayError, HttpError, NotFoundError, RateLimitError } from './errors';

export interface Cache {
  get(key: string): string | undefined | Promise<string | undefined>;
  set(key: string, value: string, ttlMs: number): void | Promise<void>;
}

export interface RequestOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export interface TransportOptions {
  /** Custom fetch (proxy agents, mocks, undici dispatchers). Defaults to global fetch. */
  fetch?: typeof fetch;
  headers?: Record<string, string>;
  /** Per-attempt timeout. Default 15000. */
  timeoutMs?: number;
  /** Retries after the first attempt. Default 3. */
  retries?: number;
  /** Base for exponential backoff. Default 300. */
  backoffBaseMs?: number;
  /** At most `requests` calls per `perMs` window. Off by default. */
  rateLimit?: { requests: number; perMs: number };
  /** Off by default. */
  cache?: Cache;
  cacheTtlMs?: number;
  signal?: AbortSignal;
}

export interface Transport {
  get(url: string, init?: RequestOptions): Promise<string>;
  post(url: string, body: string, init?: RequestOptions): Promise<string>;
}

const DEFAULT_HEADERS: Record<string, string> = {
  'user-agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
};

const RETRYABLE = new Set([429, 500, 502, 503, 504]);

function abortError(): Error {
  const e = new Error('The operation was aborted');
  e.name = 'AbortError';
  return e;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const secs = Number(value);
  if (Number.isFinite(secs)) return Math.max(0, secs * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

export function createTransport(opts: TransportOptions = {}): Transport {
  const doFetch = opts.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const retries = opts.retries ?? 3;
  const base = opts.backoffBaseMs ?? 300;
  const timeoutMs = opts.timeoutMs ?? 15_000;
  const stamps: number[] = [];
  let gate: Promise<void> = Promise.resolve();

  function acquire(signal?: AbortSignal): Promise<void> {
    const rl = opts.rateLimit;
    if (!rl) return Promise.resolve();
    const run = async () => {
      for (;;) {
        const now = Date.now();
        while (stamps.length && now - (stamps[0] as number) >= rl.perMs) stamps.shift();
        if (stamps.length < rl.requests) {
          stamps.push(Date.now());
          return;
        }
        await sleep((stamps[0] as number) + rl.perMs - now, signal);
      }
    };
    const next = gate.then(run);
    gate = next.catch(() => undefined);
    return next;
  }

  async function attempt(url: string, init: RequestInit, signal?: AbortSignal): Promise<Response> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const onAbort = () => ctrl.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      return await doFetch(url, { ...init, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  async function request(
    method: 'GET' | 'POST',
    url: string,
    body: string | undefined,
    ro: RequestOptions = {},
  ): Promise<string> {
    const signal = ro.signal ?? opts.signal;
    const key = `${method} ${url} ${body ?? ''}`;
    if (opts.cache) {
      const hit = await opts.cache.get(key);
      if (hit !== undefined) return hit;
    }
    const headers: Record<string, string> = {
      ...DEFAULT_HEADERS,
      ...(body !== undefined ? { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' } : {}),
      ...opts.headers,
      ...ro.headers,
    };
    const init: RequestInit = { method, headers, ...(body !== undefined ? { body } : {}) };
    let last: unknown;
    let lastStatus = 0;
    let lastRetryAfter: number | undefined;

    for (let i = 0; i <= retries; i++) {
      if (signal?.aborted) throw abortError();
      await acquire(signal);
      let wait = base * 2 ** i + Math.random() * base;
      try {
        const res = await attempt(url, init, signal);
        if (res.url && /(^|\.)consent\.google\.com/.test(new URL(res.url).hostname)) {
          throw new ConsentWallError(res.url);
        }
        if (res.status === 404) throw new NotFoundError(url);
        if (res.ok) {
          const text = await res.text();
          if (opts.cache) await opts.cache.set(key, text, opts.cacheTtlMs ?? 300_000);
          return text;
        }
        if (!RETRYABLE.has(res.status)) throw new HttpError(res.status, url);
        lastStatus = res.status;
        lastRetryAfter = parseRetryAfter(res.headers.get('retry-after'));
        if (lastRetryAfter !== undefined) wait = Math.max(wait, lastRetryAfter);
        last = undefined;
      } catch (e) {
        if (e instanceof GplayError || (e as Error).name === 'AbortError' && signal?.aborted) throw e;
        last = e; // network error or per-attempt timeout: retry
      }
      if (i < retries) await sleep(wait, signal);
    }
    if (lastStatus === 429) throw new RateLimitError(lastRetryAfter);
    if (lastStatus) throw new HttpError(lastStatus, url);
    throw new GplayError(`Network error requesting ${url}: ${(last as Error)?.message ?? 'unknown'}`, 'NETWORK');
  }

  return {
    get: (url, init) => request('GET', url, undefined, init),
    post: (url, body, init) => request('POST', url, body, init),
  };
}
