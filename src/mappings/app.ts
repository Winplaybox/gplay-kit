import type { Mapping } from '../mapping';
import type { AppDetails } from '../types';
import { htmlToText } from '../text';

type Raw = Omit<AppDetails, 'appId' | 'url' | 'warnings'>;

const A = ['ds:5', 1, 2] as const;
const at = (...rest: (string | number)[]) => [...A, ...rest];
const PRICE = at(57, 0, 0, 0, 0, 1, 0);

const asString = (v: unknown) => {
  if (typeof v !== 'string') throw new Error('not a string');
  return v;
};
const asNumber = (v: unknown) => {
  if (typeof v !== 'number') throw new Error('not a number');
  return v;
};

export const appMapping: Mapping<Raw> & { appId: { path: (string | number)[]; required: true } } = {
  appId: { path: at(77, 0), required: true },
  title: { path: at(0, 0), required: true, map: asString },
  summary: { path: at(73, 0, 1), map: asString },
  descriptionHTML: { path: at(72, 0, 1), map: asString },
  description: { path: at(72, 0, 1), map: (v) => htmlToText(asString(v)) },
  installs: { path: at(13, 0), map: asString },
  minInstalls: { path: at(13, 1), map: asNumber },
  maxInstalls: { path: at(13, 2), map: asNumber },
  score: { path: at(51, 0, 1), map: asNumber },
  scoreText: { path: at(51, 0, 0), map: asString },
  ratings: { path: at(51, 2, 1), map: asNumber },
  reviews: { path: at(51, 3, 1), map: asNumber },
  histogram: {
    path: at(51, 1),
    map: (v) => {
      const a = v as [unknown, ...[string, number][]];
      return { 1: a[1]![1], 2: a[2]![1], 3: a[3]![1], 4: a[4]![1], 5: a[5]![1] };
    },
  },
  price: { path: [...PRICE, 0], map: (v) => asNumber(v) / 1_000_000 },
  free: { path: [...PRICE, 0], map: (v) => asNumber(v) === 0 },
  currency: { path: [...PRICE, 1], map: asString },
  priceText: { path: [...PRICE, 2], map: (v) => asString(v) || 'Free' },
  developer: { path: at(68, 0), required: true, map: asString },
  developerId: { path: at(68, 2), map: asString },
  developerEmail: { path: at(69, 1, 0), map: asString },
  developerWebsite: { path: at(69, 0, 5, 2), map: asString },
  developerAddress: { path: at(69, 4, 2, 0), map: asString },
  privacyPolicy: { path: at(99, 0, 5, 2), map: asString },
  genre: { path: at(79, 0, 0, 0), map: asString },
  genreId: { path: at(79, 0, 0, 2), required: true, map: asString },
  icon: { path: at(95, 0, 3, 2), required: true, map: asString },
  headerImage: { path: at(96, 0, 3, 2), map: asString },
  screenshots: {
    path: at(78, 0),
    map: (v) => (v as unknown[][]).map((s) => asString((s[3] as unknown[])[2])),
  },
  contentRating: { path: at(9, 0), map: asString },
  contentRatingDescription: { path: at(9, 6, 1), map: asString },
  recentChanges: { path: at(144, 1, 1), map: asString },
  updated: { path: at(145, 0, 1, 0), map: (v) => asNumber(v) * 1000 },
};
