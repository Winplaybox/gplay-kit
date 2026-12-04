import { ParseError } from './errors';

const MAX_DEPTH = 200;

interface Parsed {
  value: unknown;
  end: number;
}

function fail(pos: number): never {
  throw new ParseError('extract', 'literal', [pos]);
}

const isWs = (c: string | undefined) => c === ' ' || c === '\n' || c === '\r' || c === '\t' || c === ' ' || c === '﻿';

function skipWs(s: string, i: number): number {
  while (i < s.length && isWs(s[i])) i++;
  return i;
}

function parseString(s: string, start: number): Parsed {
  const quote = s[start];
  let i = start + 1;
  let out = '';
  while (i < s.length) {
    const c = s[i] as string;
    if (c === quote) return { value: out, end: i + 1 };
    if (c === '\\') {
      const n = s[i + 1];
      i += 2;
      switch (n) {
        case 'n': out += '\n'; break;
        case 'r': out += '\r'; break;
        case 't': out += '\t'; break;
        case 'b': out += '\b'; break;
        case 'f': out += '\f'; break;
        case 'v': out += '\v'; break;
        case '0': out += '\0'; break;
        case 'x': {
          const h = s.slice(i, i + 2);
          if (!/^[0-9a-fA-F]{2}$/.test(h)) fail(i);
          out += String.fromCharCode(parseInt(h, 16));
          i += 2;
          break;
        }
        case 'u': {
          if (s[i] === '{') {
            const close = s.indexOf('}', i);
            const h = s.slice(i + 1, close);
            if (close < 0 || !/^[0-9a-fA-F]{1,6}$/.test(h)) fail(i);
            out += String.fromCodePoint(parseInt(h, 16));
            i = close + 1;
          } else {
            const h = s.slice(i, i + 4);
            if (!/^[0-9a-fA-F]{4}$/.test(h)) fail(i);
            out += String.fromCharCode(parseInt(h, 16));
            i += 4;
          }
          break;
        }
        case '\n': break; // line continuation
        case undefined: fail(i);
        default: out += n;
      }
      continue;
    }
    out += c;
    i++;
  }
  return fail(start);
}

function setKey(obj: Record<string, unknown>, key: string, value: unknown) {
  if (key === '__proto__') Object.defineProperty(obj, key, { value, enumerable: true, writable: true, configurable: true });
  else obj[key] = value;
}

function parseValue(s: string, start: number, depth: number): Parsed {
  if (depth > MAX_DEPTH) fail(start);
  const i = skipWs(s, start);
  const c = s[i];
  if (c === '[') {
    const arr: unknown[] = [];
    let j = skipWs(s, i + 1);
    while (s[j] !== ']') {
      if (s[j] === ',') { // hole -> null
        arr.push(null);
        j = skipWs(s, j + 1);
        continue;
      }
      const v = parseValue(s, j, depth + 1);
      arr.push(v.value);
      j = skipWs(s, v.end);
      if (s[j] === ',') j = skipWs(s, j + 1);
      else if (s[j] !== ']') fail(j);
    }
    return { value: arr, end: j + 1 };
  }
  if (c === '{') {
    const obj: Record<string, unknown> = {};
    let j = skipWs(s, i + 1);
    while (s[j] !== '}') {
      let key: string;
      if (s[j] === '"' || s[j] === "'") {
        const k = parseString(s, j);
        key = k.value as string;
        j = k.end;
      } else {
        const m = /^[A-Za-z_$][\w$]*|^\d+/.exec(s.slice(j, j + 128));
        if (!m) fail(j);
        key = m[0];
        j += key.length;
      }
      j = skipWs(s, j);
      if (s[j] !== ':') fail(j);
      const v = parseValue(s, j + 1, depth + 1);
      setKey(obj, key, v.value);
      j = skipWs(s, v.end);
      if (s[j] === ',') j = skipWs(s, j + 1);
      else if (s[j] !== '}') fail(j);
    }
    return { value: obj, end: j + 1 };
  }
  if (c === '"' || c === "'") return parseString(s, i);
  const num = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(s.slice(i, i + 64));
  if (num) return { value: Number(num[0]), end: i + num[0].length };
  for (const [word, value] of [['true', true], ['false', false], ['null', null], ['undefined', null]] as const) {
    if (s.startsWith(word, i) && !/[\w$]/.test(s[i + word.length] ?? '')) return { value, end: i + word.length };
  }
  return fail(i);
}

/** Safe parser for JS object/array literals (no code is ever executed). */
export function parseLiteral(src: string): unknown {
  const r = parseValue(src, 0, 0);
  if (skipWs(src, r.end) !== src.length) fail(r.end);
  return r.value;
}

export interface ExtractResult {
  data: Record<string, unknown>;
  serviceRequests: Record<string, { id: string }>;
}

export function extractScriptData(html: string): ExtractResult {
  const data: Record<string, unknown> = {};
  const serviceRequests: Record<string, { id: string }> = {};

  const marker = 'AF_initDataCallback(';
  for (let at = html.indexOf(marker); at >= 0; at = html.indexOf(marker, at + marker.length)) {
    try {
      const { value } = parseValue(html, at + marker.length, 0);
      const o = value as { key?: unknown; data?: unknown };
      if (o && typeof o.key === 'string') data[o.key] = o.data;
    } catch {
      // a block we cannot read is skipped; the mapping layer reports the missing field precisely
    }
  }

  const sr = html.indexOf('AF_dataServiceRequests');
  if (sr >= 0) {
    const eq = html.indexOf('=', sr);
    if (eq >= 0) {
      try {
        const { value } = parseValue(html, eq + 1, 0);
        for (const [k, v] of Object.entries(value as Record<string, { id?: unknown }>)) {
          if (v && typeof v.id === 'string') serviceRequests[k] = { id: v.id };
        }
      } catch {
        /* ignore */
      }
    }
  }
  return { data, serviceRequests };
}
