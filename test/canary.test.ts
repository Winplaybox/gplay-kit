import { describe, it, expect } from 'vitest';
import { formatFailure } from '../scripts/canary-format';
import { ParseError, NotFoundError } from '../src/errors';

describe('formatFailure', () => {
  it('includes method, field, path and app for ParseError', () => {
    const body = formatFailure('app', 'com.whatsapp', new ParseError('app', 'title', ['ds:5', 0]));
    expect(body).toContain('app');
    expect(body).toContain('com.whatsapp');
    expect(body).toContain('title');
    expect(body).toContain('["ds:5",0]');
  });
  it('handles non-parse errors', () => {
    const body = formatFailure('search', 'panda', new NotFoundError('https://x'));
    expect(body).toContain('NOT_FOUND');
  });
});
