import { ParseError, type Path } from './errors';
import type { ExtractResult } from './extract';

export type { Path };

export interface FieldSpec<V = unknown> {
  /** Path into the extracted data. First element is the `ds:N` key unless `service` is set. */
  path: Path;
  required?: boolean;
  /** Resolve the root `ds:N` key via the service-request id (stable across Google reshuffles). */
  service?: string;
  map?: (value: unknown, ctx: ExtractResult) => V;
}

export type Mapping<T> = { [K in keyof T]-?: FieldSpec<T[K]> };

export function walk(root: unknown, path: Path): unknown {
  let cur: unknown = root;
  for (const key of path) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string | number, unknown>)[key];
  }
  return cur;
}

function resolve(spec: FieldSpec, ex: ExtractResult): { value: unknown; fullPath: Path } {
  if (spec.service) {
    const root = Object.keys(ex.serviceRequests).find((k) => ex.serviceRequests[k]?.id === spec.service);
    const fullPath: Path = root ? [root, ...spec.path] : spec.path;
    return { value: root ? walk(ex.data, fullPath) : undefined, fullPath };
  }
  return { value: walk(ex.data, spec.path), fullPath: spec.path };
}

export function applyMapping<T>(
  method: string,
  spec: Mapping<T>,
  extracted: ExtractResult,
  opts: { strict: boolean },
): { value: T; warnings: string[] } {
  const out: Record<string, unknown> = {};
  const warnings: string[] = [];

  for (const field of Object.keys(spec) as (keyof T & string)[]) {
    const fs = spec[field] as FieldSpec;
    const { value, fullPath } = resolve(fs, extracted);
    let result: unknown = undefined;
    let failed = false;

    if (value === undefined || value === null) {
      failed = !!fs.required;
    } else if (fs.map) {
      try {
        result = fs.map(value, extracted);
      } catch {
        failed = true; // transform could not make sense of what Google sent
      }
    } else {
      result = value;
    }

    if (failed) {
      if (opts.strict) throw new ParseError(method, field, fullPath);
      warnings.push(`${method}.${field}: missing or unreadable at ${JSON.stringify(fullPath)}`);
      result = undefined;
    }
    out[field] = result;
  }
  return { value: out as T, warnings };
}

/** Find the `ds:N` root for a service-request id (robust against Google renumbering ds keys). */
export function serviceRoot(ex: ExtractResult, id: string): unknown {
  const key = Object.keys(ex.serviceRequests).find((k) => ex.serviceRequests[k]?.id === id);
  return key ? ex.data[key] : undefined;
}
