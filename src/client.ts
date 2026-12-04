import { createTransport, type TransportOptions } from './transport';
import { appWith, type AppOptions } from './methods/app';
import { searchWith, type SearchOptions } from './methods/search';
import { listWith, type ListOptions } from './methods/list';
import { developerWith, type DeveloperOptions } from './methods/developer';
import { similarWith, type SimilarOptions } from './methods/similar';
import { permissionsWith, type PermissionsOptions } from './methods/permissions';
import { categoriesWith } from './methods/categories';
import { suggestWith, type SuggestOptions } from './methods/suggest';
import { reviewsWith, type ReviewsOptions } from './methods/reviews';
import { iterate } from './iterate';
import type { BaseOptions } from './methods/shared';

export type ClientOptions = TransportOptions & { lang?: string; country?: string; strict?: boolean };

/**
 * One transport (rate limit, cache, proxy, retries) shared by every call.
 * Per-call `lang`/`country`/`strict` override the client defaults.
 */
export function createClient(opts: ClientOptions = {}) {
  const t = createTransport(opts);
  const d: BaseOptions = { lang: opts.lang, country: opts.country, strict: opts.strict };
  const withD = <T extends BaseOptions>(o: T): T => ({ ...d, ...stripUndefined(o) });
  const reviews = (o: ReviewsOptions) => reviewsWith(t, withD(o));
  reviews.iterate = (o: ReviewsOptions & { limit?: number }) =>
    iterate((token) => reviewsWith(t, withD({ ...o, nextPaginationToken: token ?? o.nextPaginationToken })), { limit: o.limit });
  return {
    app: (o: AppOptions) => appWith(t, withD(o)),
    search: (o: SearchOptions) => searchWith(t, withD(o)),
    list: (o: ListOptions = {}) => listWith(t, withD(o)),
    developer: (o: DeveloperOptions) => developerWith(t, withD(o)),
    similar: (o: SimilarOptions) => similarWith(t, withD(o)),
    permissions: (o: PermissionsOptions) => permissionsWith(t, withD(o)),
    categories: (o: BaseOptions = {}) => categoriesWith(t, withD(o)),
    suggest: (o: SuggestOptions) => suggestWith(t, withD(o)),
    reviews,
  };
}

function stripUndefined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v !== undefined)) as T;
}

export type Client = ReturnType<typeof createClient>;
