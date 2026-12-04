import type { Mapping } from '../mapping';
import type { AppSummary } from '../types';
import { htmlToText } from '../text';

type Raw = Omit<AppSummary, 'url'>;
const str = (v: unknown) => {
  if (typeof v !== 'string') throw new Error('not a string');
  return v;
};
const num = (v: unknown) => {
  if (typeof v !== 'number') throw new Error('not a number');
  return v;
};

/** Paths are relative to one app "container" stored under data key `i`. */
export const summaryMapping: Mapping<Raw> = {
  appId: { path: ['i', 0, 0], required: true, map: str },
  title: { path: ['i', 3], required: true, map: str },
  icon: { path: ['i', 1, 3, 2], required: true, map: str },
  summary: { path: ['i', 13, 1], map: (v) => htmlToText(str(v)) },
  developer: { path: ['i', 14], map: str },
  score: { path: ['i', 4, 1], map: num },
  scoreText: { path: ['i', 4, 0], map: str },
  installs: { path: ['i', 15], map: str },
  price: { path: ['i', 8, 1, 0, 0], map: (v) => num(v) / 1_000_000 },
  free: { path: ['i', 8, 1, 0, 0], map: (v) => num(v) === 0 },
  currency: { path: ['i', 8, 1, 0, 1], map: str },
  priceText: { path: ['i', 8, 1, 0, 2], map: (v) => str(v) || 'Free' },
};
