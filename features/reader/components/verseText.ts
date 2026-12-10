import { SURAH_INDEX } from '../../../constants/surahIndex';
import type { Verse } from '../../../types/quran';

/** Arabic and translation exactly as shown, with the reference people expect. */
export function verseShareText(
  verse: Verse,
  surahName: (surah: (typeof SURAH_INDEX)[number]) => string,
): string {
  const surah = SURAH_INDEX[verse.surahNumber - 1];
  const name = surah ? surahName(surah) : '';
  return `${verse.arabic}\n\n${verse.translation}\n\n— ${name} ${verse.surahNumber}:${verse.numberInSurah}`;
}
