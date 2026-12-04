import { describe, it, expect } from 'vitest';
import { app, search, suggest, reviews, list, developer, similar, permissions, categories } from '../../src/index';

// Hits the real Play Store. Run with `npm run test:live`.
const opts = { retries: 4, rateLimit: { requests: 1, perMs: 1500 } };
const ID = 'com.google.android.apps.translate';

describe('live Google Play', () => {
  it('app', async () => expect((await app({ appId: ID, ...opts })).title).toBe('Google Translate'), 60_000);
  it('search', async () => expect((await search({ term: 'panda', ...opts })).length).toBeGreaterThan(3), 60_000);
  it('suggest', async () => expect((await suggest({ term: 'panda', ...opts })).length).toBeGreaterThan(1), 60_000);
  it('reviews', async () => expect((await reviews({ appId: ID, num: 5, ...opts })).data).toHaveLength(5), 60_000);
  it('list', async () => expect((await list({ category: 'GAME', ...opts })).length).toBeGreaterThan(5), 60_000);
  it('developer', async () => expect((await developer({ devId: '5700313618786177705', ...opts })).length).toBeGreaterThan(3), 60_000);
  it('similar', async () => expect((await similar({ appId: ID, ...opts })).length).toBeGreaterThan(0), 60_000);
  it('permissions', async () => expect((await permissions({ appId: ID, ...opts })).length).toBeGreaterThan(0), 60_000);
  it('categories', async () => expect(await categories(opts)).toContain('TOOLS'), 60_000);
});
