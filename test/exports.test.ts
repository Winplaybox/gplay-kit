import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const METHODS = ['app', 'search', 'list', 'developer', 'suggest', 'reviews', 'similar', 'permissions', 'categories'];
const dist = join(__dirname, '..', 'dist');

describe('built package (run `npm run build` first)', () => {
  it('dist exists', () => expect(existsSync(join(dist, 'index.js'))).toBe(true));
  it('ESM exposes all methods', async () => {
    const m = await import(join(dist, 'index.js'));
    for (const k of METHODS) expect(typeof m[k]).toBe('function');
    expect(typeof m.createClient).toBe('function');
  });
  it('CJS exposes all methods', () => {
    const m = createRequire(import.meta.url)(join(dist, 'index.cjs'));
    for (const k of METHODS) expect(typeof m[k]).toBe('function');
  });
});
