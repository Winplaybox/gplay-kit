import type { Mapping } from '../mapping';
import type { AppDetails } from '../types';
import { htmlToText } from '../text';

type Raw = Omit<AppDetails, 'appId' | 'url' | 'warnings'>;

const A = [1, 2] as const;
const at = (...rest: (string | number)[]) => [...A, ...rest];
const SERVICE = 'Ws7gDc';
const PRICE = at(57, 0, 0, 0, 0, 1, 0);

const asString = (v: unknown) => {
  if (typeof v !== 'string') throw new Error('not a string');
  return v;
};
const asNumber = (v: unknown) => {
  if (typeof v !== 'number') throw new Error('not a number');
  return v;
};

export const appMapping: Mapping<Raw & { appId: string }> = {
  appId: { service: SERVICE, path: at(77, 0), required: true },
  title: { service: SERVICE, path: at(0, 0), required: true, map: asString },
  summary: { service: SERVICE, path: at(73, 0, 1), map: asString },
  descriptionHTML: { service: SERVICE, path: at(72, 0, 1), map: asString },
  description: { service: SERVICE, path: at(72, 0, 1), map: (v) => htmlToText(asString(v)) },
  installs: { service: SERVICE, path: at(13, 0), map: asString },
  minInstalls: { service: SERVICE, path: at(13, 1), map: asNumber },
  maxInstalls: { service: SERVICE, path: at(13, 2), map: asNumber },
  score: { service: SERVICE, path: at(51, 0, 1), map: asNumber },
  scoreText: { service: SERVICE, path: at(51, 0, 0), map: asString },
  ratings: { service: SERVICE, path: at(51, 2, 1), map: asNumber },
  reviews: { service: SERVICE, path: at(51, 3, 1), map: asNumber },
  histogram: {
    service: SERVICE,
    path: at(51, 1),
    map: (v) => {
      const a = v as [unknown, ...[string, number][]];
      return { 1: a[1]![1], 2: a[2]![1], 3: a[3]![1], 4: a[4]![1], 5: a[5]![1] };
    },
  },
  price: { service: SERVICE, path: [...PRICE, 0], map: (v) => asNumber(v) / 1_000_000 },
  free: { service: SERVICE, path: [...PRICE, 0], map: (v) => asNumber(v) === 0 },
  currency: { service: SERVICE, path: [...PRICE, 1], map: asString },
  priceText: { service: SERVICE, path: [...PRICE, 2], map: (v) => asString(v) || 'Free' },
  developer: { service: SERVICE, path: at(68, 0), required: true, map: asString },
  developerId: { service: SERVICE, path: at(68, 2), map: asString },
  developerEmail: { service: SERVICE, path: at(69, 1, 0), map: asString },
  developerWebsite: { service: SERVICE, path: at(69, 0, 5, 2), map: asString },
  developerAddress: { service: SERVICE, path: at(69, 4, 2, 0), map: asString },
  privacyPolicy: { service: SERVICE, path: at(99, 0, 5, 2), map: asString },
  genre: { service: SERVICE, path: at(79, 0, 0, 0), map: asString },
  genreId: { service: SERVICE, path: at(79, 0, 0, 2), required: true, map: asString },
  icon: { service: SERVICE, path: at(95, 0, 3, 2), required: true, map: asString },
  headerImage: { service: SERVICE, path: at(96, 0, 3, 2), map: asString },
  screenshots: {
    service: SERVICE,
    path: at(78, 0),
    map: (v) => (v as unknown[][]).map((s) => asString((s[3] as unknown[])[2])),
  },
  contentRating: { service: SERVICE, path: at(9, 0), map: asString },
  contentRatingDescription: { service: SERVICE, path: at(9, 6, 1), map: asString },
  recentChanges: { service: SERVICE, path: at(144, 1, 1), map: asString },
  updated: { service: SERVICE, path: at(145, 0, 1, 0), map: (v) => asNumber(v) * 1000 },
};
