import { describe, it, expect } from 'vitest';
import { extractScriptData, parseLiteral } from '../src/extract';
import { ParseError } from '../src/errors';

const block = (key: string, data: string) =>
  `<script nonce="x">AF_initDataCallback({key: '${key}', hash: '1', data:${data}, sideChannel: {}});</script>`;

describe('extractScriptData', () => {
  it('extracts multiple ds blocks', () => {
    const html = `<html>${block('ds:5', '[[1,"a"]]')}${block('ds:6', '[null,[2]]')}</html>`;
    const { data } = extractScriptData(html);
    expect(data['ds:5']).toEqual([[1, 'a']]);
    expect(data['ds:6']).toEqual([null, [2]]);
  });

  it('keeps </script, emoji and RTL text intact', () => {
    const txt = 'bad </script> 😀 مرحبا';
    const html = block('ds:1', JSON.stringify([txt]));
    expect(extractScriptData(html).data['ds:1']).toEqual([txt]);
  });

  it('parses AF_dataServiceRequests safely', () => {
    const html =
      `<script>; var AF_dataServiceRequests = {'ds:3' : {id:'UsvDTd',request:["a",1]}, 'ds:5' : {id:'xyz',request:[]}}; var AF_initDataChunkQueue = [];</script>`;
    const { serviceRequests } = extractScriptData(html);
    expect(serviceRequests['ds:3']?.id).toBe('UsvDTd');
    expect(serviceRequests['ds:5']?.id).toBe('xyz');
  });

  it('returns empty structures when nothing matches', () => {
    expect(extractScriptData('<html></html>')).toEqual({ data: {}, serviceRequests: {} });
  });
});

describe('parseLiteral', () => {
  it('handles quotes, bare keys, trailing commas', () => {
    expect(parseLiteral("{'ds:3': {id:'abc', a:[1,2,],}}")).toEqual({ 'ds:3': { id: 'abc', a: [1, 2] } });
  });
  it('handles escapes and numbers', () => {
    expect(parseLiteral(`["a\\x27b\\u00e9\\n", -1.5e2, true, null]`)).toEqual(["a'bé\n", -150, true, null]);
  });
  it('refuses code and never executes it', () => {
    (globalThis as Record<string, unknown>).__pwned = false;
    expect(() => parseLiteral('process.exit()')).toThrow(ParseError);
    expect(() => parseLiteral('(globalThis.__pwned=true)')).toThrow(ParseError);
    expect((globalThis as Record<string, unknown>).__pwned).toBe(false);
  });
  it('does not pollute prototypes', () => {
    parseLiteral('{"__proto__": {"polluted": 1}}');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it('rejects absurd nesting depth', () => {
    expect(() => parseLiteral('['.repeat(5000) + ']'.repeat(5000))).toThrow(ParseError);
  });
});
