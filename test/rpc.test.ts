import { describe, it, expect } from 'vitest';
import { buildBatch, parseBatch } from '../src/rpc';
import { ParseError } from '../src/errors';

describe('batchexecute', () => {
  it('builds a form-encoded f.req', () => {
    const { url, body } = buildBatch('oCPfdb', [null, 'x'], { hl: 'hi', gl: 'in' });
    expect(url).toContain('rpcids=oCPfdb');
    expect(url).toContain('hl=hi');
    const f = decodeURIComponent(body.slice('f.req='.length, -1));
    expect(JSON.parse(f)).toEqual([[['oCPfdb', '[null,"x"]', null, 'generic']]]);
  });
  it('parses a typical response with length prefixes', () => {
    const inner = JSON.stringify([[['a', 1]], [null, 'tok']]);
    const text = `)]}'\n\n123\n${JSON.stringify([['wrb.fr', 'oCPfdb', inner, null, null, null, 'generic'], ['di', 12]])}\n25\n[["e",4,null,null,131]]`;
    expect(parseBatch(text, 'oCPfdb')).toEqual([[['a', 1]], [null, 'tok']]);
  });
  it('returns null when Google sends no payload', () => {
    const text = `)]}'\n\n10\n${JSON.stringify([['wrb.fr', 'oCPfdb', null, null, null, [3], 'generic']])}`;
    expect(parseBatch(text, 'oCPfdb')).toBeNull();
  });
  it('throws ParseError when the rpc is absent', () => {
    expect(() => parseBatch(`)]}'\n\n5\n[["e",4]]`, 'oCPfdb')).toThrow(ParseError);
  });
});
