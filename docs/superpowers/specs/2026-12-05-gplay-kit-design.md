# gplay-kit — Design

Status: draft for Sagar's approval (2026-12-05)

## Intent and why
A fresh, public npm library for scraping Google Play data, replacing the user's old fork of an unmaintained Node scraper (last commit 2021, deprecated deps, hand-written typings, tests hitting live Play Store). Goal: be the library people pick on npm, and the one that stays working. Winplaybox apps (Multi View Browser etc.) dogfood it.

Core insight: scrapers die when Google changes its page. "Best" = fastest to detect and fix breakage, not most features.

## Goals
- The 9 core capabilities: app, list, search, developer, suggest, reviews, similar, permissions, categories.
- TypeScript-first, full types generated from the same schemas used at runtime.
- ESM + CJS, Node 18+; no Node-only APIs in core so Bun, Deno and edge work.
- Near-zero runtime deps (native `fetch`, own tiny HTML/script-data extractor, no ramda/cheerio/request).
- Self-healing layer (below).
- Ergonomics: async iterators for paginated calls, retry/backoff, rate limit, proxy/custom fetch, optional cache.
- CLI: `npx gplay-kit app com.x.y --lang en --country us`.

## Non-goals
- No official Google API / no login / no private user data.
- No Python port, no REST server (can be separate repos later).
- No browser automation (Puppeteer) in core.

## Anti-goals (failure even if it "works")
- Silently returning wrong or empty fields after a Google change.
- Tests that need live Google to pass in normal CI.
- Heavy dependency tree or breaking API churn between minors.

## Approaches considered
- A. Modern rewrite, same HTML script-data parsing. Fast, but breaks silently like every scraper.
- **B. A + self-healing layer — chosen by Sagar.**
- C. Move to Google's internal batchexecute RPC. Cleaner data, undocumented, slow to reverse-engineer; deferred.

## Design (B)
Layers:
1. **Transport**: `fetch` wrapper with retry + jittered backoff, concurrency/rate limit, per-request timeout, user-supplied `fetch`/proxy/headers, optional pluggable cache (in-memory default, off by default).
2. **Extractor**: pulls embedded script-data blocks (`AF_initDataCallback`/ds:N) from the HTML into JSON. Pure function.
3. **Parsers**: one small function per field, each reading by index path, each with a fixture-backed unit test. Paths live in one mapping file per method so a Google change is a one-line fix.
4. **Validation**: result of each method checked against a schema (required vs optional fields). Missing required field → `ParseError` naming the method, field and path (not a silent `undefined`). Option `strict: false` returns partial data plus `warnings[]`.
5. **API**: `app`, `list`, `search`, `developer`, `suggest`, `reviews`, `similar`, `permissions`, `categories`, plus `reviews.iterate()` / `search.iterate()` async iterators.
6. **CLI**: thin wrapper over API, JSON output.

Self-healing:
- Fixtures: saved real HTML responses per method/locale in `test/fixtures/`; default `npm test` is offline.
- Canary: GitHub Actions daily job runs live smoke tests on ~10 stable apps (e.g. Google Translate, WhatsApp). Failure auto-opens a GitHub issue with the failing field/path and diff vs last fixture.
- Fixture refresh script (`npm run fixtures:refresh`) to re-record after a fix.

Tooling (my calls): tsup build, vitest, eslint+prettier, changesets + npm provenance publish via GitHub Actions, MIT license, semver strictly.

Repo/package: new repo under github.com/Winplaybox, working name `gplay-kit` (npm name free as of 2026-12-05; my call, easy to change).

## Compatibility
Option names and result field names kept close to google-play-scraper (`appId`, `lang`, `country`, `score`, `installs`…) so migration is a find-replace; breaking differences documented in MIGRATING.md.

## Left to the builder
Exact schema shapes, file layout, CLI flags, which apps are canary apps, README/docs site, benchmark vs old lib.

## Open / my calls to check
- Package name `gplay-kit`.
- Node 18+ floor.
- Cache off by default.
- Strict mode default = true (throws on missing required fields).
- batchexecute (C) deferred to a later minor for reviews/search.
