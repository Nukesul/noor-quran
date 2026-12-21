/*
 * Placeholder until the "Quran text" workflow writes the generated version
 * (scripts/quran-text/fetch.mjs). Until then no surah text is bundled here and
 * the app reads it online, as before.
 */
import type { BundledSurahText } from './types';

export const BUNDLED_QURAN_TEXT = false;

export function bundledSurahText(_surahNumber: number): BundledSurahText | null {
  return null;
}
