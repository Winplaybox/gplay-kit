import { describe, it, expect } from 'vitest';
import { ParseError, NotFoundError, HttpError, GplayError } from '../src/errors';

describe('errors', () => {
  it('ParseError names method and field', () => {
    const e = new ParseError('app', 'title', ['ds:5', 0]);
    expect(e.message).toContain('app');
    expect(e.message).toContain('title');
    expect(e.path).toEqual(['ds:5', 0]);
  });
  it('NotFoundError is a GplayError', () => {
    expect(new NotFoundError('u') instanceof GplayError).toBe(true);
  });
  it('HttpError carries status', () => {
    expect(new HttpError(503, 'u').status).toBe(503);
  });
});
