import type { AdhkarCategoryId } from '../../../constants/adhkar';

/** Russian, Kyrgyz, English. */
export type Three = readonly [ru: string, ky: string, en: string];
/** Which of the three is whose. */
export const AT = { ru: 0, ky: 1, en: 2 } as const;

/** A place in the app an answer can lead to. */
export type Room =
  | 'qibla'
  /** The phone's own map, asked for mosques nearby. */
  | 'map'
  | 'halal'
  | 'prayerSetup'
  | 'prayerGuide'
  | 'settings'
  | 'bookmarks'
  | 'hadith'
  | 'search'
  | 'course'
  | 'hifz'
  | 'learn'
  | 'quran'
  | 'tasbih'
  | `adhkar.${AdhkarCategoryId}`;

/**
 * One question with its answer. The places an answer stands on are named in it
 * and read from it — (2:255) an ayah, (Бухари, 8) a hadith — so what is said
 * and what is shown under it cannot part ways.
 */
export interface Fact {
  id: string;
  /** The question as a person would put it: a chip asks it in these words. */
  q: Three;
  /** Two or three sentences. */
  a: Three;
  /** Heard anywhere in the question, every one of them: see `hear` in fold.ts. */
  asked?: string | readonly string[];
  /** But not when this is heard too. */
  not?: string;
  /** Or the question is about this and nothing else. */
  whole?: string;
  /** Where the app itself shows it. */
  open?: Room;
  /** Someone must be called: who, depends on the country. See help.ts. */
  call?: 'life' | 'danger';
  /** What is asked next, by id. */
  next?: readonly string[];
}
