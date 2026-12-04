# Migrating from `google-play-scraper`

`gplay-kit` keeps the familiar method names, option names and result fields, so most code only changes its import.

```diff
- const gplay = require('google-play-scraper');
- const app = await gplay.app({ appId: 'com.x.y' });
+ import { app } from 'gplay-kit';
+ const details = await app({ appId: 'com.x.y' });
```

## Option changes
| Before | Now |
|---|---|
| `throttle: 10` | `rateLimit: { requests: 10, perMs: 1000 }` |
| `requestOptions: { headers, proxy }` | `headers`, or a custom `fetch` (e.g. an undici `ProxyAgent` dispatcher) |
| `memoized` | `cache: yourCache` (off by default) |
| `reviews({ paginate, nextPaginationToken })` | same token, plus `reviews.iterate({ appId, limit })` |
| `list({ collection })` | `list({ category })` returns the popular apps of that category page |

## Behaviour changes
- **Strict by default.** If Google changes its page and a required field disappears, you get a `ParseError` naming the method, field and path instead of silently wrong data. Pass `strict: false` to get partial data plus `warnings`.
- **Typed errors**: `NotFoundError`, `RateLimitError`, `ConsentWallError`, `HttpError`, `ParseError`, all extending `GplayError`.
- **Promises only**, no callbacks. ESM and CommonJS are both supported (Node 18+).

## Fields not available (yet)
Google no longer ships these on the app page: `version`, `size`, `androidVersion`, `released`, `offersIAP`, `adSupported`, `editorsChoice`, `features`, `video`, `comments`. They are omitted rather than guessed.
