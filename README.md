# gplay-kit

[![npm](https://img.shields.io/npm/v/gplay-kit)](https://www.npmjs.com/package/gplay-kit)
[![CI](https://github.com/Winplaybox/gplay-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/Winplaybox/gplay-kit/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/gplay-kit)](LICENSE)
![types](https://img.shields.io/badge/types-included-blue)
![deps](https://img.shields.io/badge/dependencies-0-brightgreen)

Typed, zero-dependency Google Play scraper for Node, Bun, Deno and edge runtimes. App details, search, suggestions, reviews, developer pages, similar apps, permissions and categories, with retries, rate limiting, caching and a CLI built in.

**Built to keep working.** Scrapers break when Google changes its pages. `gplay-kit` fails loudly instead of returning wrong data, and a daily live canary opens an issue the day the layout changes.

```bash
npm install gplay-kit
```

```ts
import { app, search, reviews } from 'gplay-kit';

const a = await app({ appId: 'com.google.android.apps.translate' });
console.log(a.title, a.score, a.minInstalls);

const results = await search({ term: 'panda', num: 10 });

// Stream as many reviews as you want
for await (const r of reviews.iterate({ appId: a.appId, sort: 'newest', limit: 500 })) {
  console.log(r.score, r.text);
}
```

## Methods

| Method | Returns |
|---|---|
| `app({ appId })` | Full app details |
| `search({ term, num? })` | App summaries (first page, about 20) |
| `suggest({ term, num? })` | Search suggestions |
| `reviews({ appId, sort?, num?, nextPaginationToken? })` | `{ data, nextPaginationToken }`; `reviews.iterate()` streams pages |
| `developer({ devId })` | Apps by a developer (numeric id from `app().developerId`) |
| `similar({ appId })` | Similar apps |
| `permissions({ appId, short? })` | Permissions, or permission group names with `short` |
| `list({ category? })` | Popular apps on a category page (`GAME`, `TOOLS`, ...) |
| `categories()` | Category ids |

Every method accepts `lang` (default `en`), `country` (default `us`) and `strict` (default `true`), plus the transport options below.

## Reliability options

```ts
import { createClient } from 'gplay-kit';

const gplay = createClient({
  rateLimit: { requests: 2, perMs: 1000 }, // shared across all calls
  retries: 3,                               // exponential backoff, honors Retry-After
  timeoutMs: 15000,
  headers: { 'accept-language': 'en-IN' },
  cache: myCache,                           // { get(key), set(key, value, ttlMs) }, off by default
  fetch: customFetch,                       // proxies, undici dispatchers, test doubles
});

await gplay.app({ appId: 'com.whatsapp' });
await gplay.search({ term: 'photo editor', country: 'in' });
```

## Errors

All errors extend `GplayError` and carry a `code`.

| Error | When |
|---|---|
| `NotFoundError` | The app or page does not exist (404) |
| `RateLimitError` | Google kept answering 429 after retries |
| `ConsentWallError` | Google sent a consent redirect (common in the EU); use a proxy or consent cookie |
| `HttpError` | Other HTTP failures |
| `ParseError` | A required field is missing: the page layout probably changed. Carries `method`, `field`, `path` |

With `strict: false` you get partial data and a `warnings` array instead of an exception.

## CLI

```bash
npx gplay-kit app com.google.android.apps.translate
npx gplay-kit search "photo editor" --country in --num 5
npx gplay-kit reviews com.whatsapp
```

## How it stays working

- Parsing is split into one small path table per method, so a Google change is a one-line fix.
- Tests run offline against real recorded Play Store pages.
- A daily GitHub Actions canary calls the live Play Store and opens an issue with the failing method, field and path.
- The parser never uses `eval`; see [SECURITY.md](SECURITY.md).

## Limitations

- `search` and `list` return the first page (about 20 apps). A featured sponsored card at the top of search is skipped.
- `similar` returns the first recommendation cluster Google shows on the app page.
- `list` returns the popular apps of a category page; chart collections (top free, top paid) are not supported yet.
- Google no longer includes `version`, `size`, `androidVersion`, `released`, `offersIAP`, `adSupported` on the app page, so they are omitted.
- This is an unofficial scraper. Respect Google's terms and keep your request rate polite.

Coming from `google-play-scraper`? See [MIGRATING.md](MIGRATING.md).

## License

MIT
