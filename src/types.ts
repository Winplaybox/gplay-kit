export interface AppDetails {
  appId: string;
  url: string;
  title: string;
  summary?: string;
  description?: string;
  descriptionHTML?: string;
  installs?: string;
  minInstalls?: number;
  maxInstalls?: number;
  score?: number;
  scoreText?: string;
  ratings?: number;
  reviews?: number;
  histogram?: { 1: number; 2: number; 3: number; 4: number; 5: number };
  price?: number;
  free?: boolean;
  currency?: string;
  priceText?: string;
  developer: string;
  developerId?: string;
  developerEmail?: string;
  developerWebsite?: string;
  developerAddress?: string;
  privacyPolicy?: string;
  genre?: string;
  genreId: string;
  icon: string;
  headerImage?: string;
  screenshots?: string[];
  contentRating?: string;
  contentRatingDescription?: string;
  recentChanges?: string;
  /** Last update, epoch milliseconds. */
  updated?: number;
  /** Non-empty only with `strict: false` when some optional/required fields could not be read. */
  warnings?: string[];
}
