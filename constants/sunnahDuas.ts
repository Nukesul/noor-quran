import type { HadithCollection } from './hadithCollections';

/**
 * Supplications from the Sunnah, offered next to the Quran ones in
 * memorization. Each is a hadith by its number in the hadith-api editions,
 * checked against the Russian and Arabic text: the words are learned from the
 * hadith itself, as published.
 */
export interface SunnahDua {
  collection: HadithCollection['id'];
  book: number;
  number: number;
  themeRu: string;
  themeKy: string;
  themeEn: string;
}

export const SUNNAH_DUAS: readonly SunnahDua[] = [
  // Al-Hasan ibn Ali: "the Messenger of Allah ﷺ taught me words to say in witr".
  {
    collection: 'abudawud',
    book: 8,
    number: 1425,
    themeRu: 'Дуа кунут в витре',
    themeKy: 'Витр намазындагы кунут дубасы',
    themeEn: 'Qunut in witr',
  },
];
