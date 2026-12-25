import { SURAH_INDEX } from '../../../constants/surahIndex';
import { withoutNumbers } from '../../../services/text/presentation';
import type { Verse } from '../../../types/quran';

/**
 * Arabic and translation as shown, with the reference people expect. The notes
 * are not sent along, so neither are their numbers.
 */
export function verseShareText(
  verse: Verse,
  surahName: (surah: (typeof SURAH_INDEX)[number]) => string,
): string {
  const surah = SURAH_INDEX[verse.surahNumber - 1];
  const name = surah ? surahName(surah) : '';
  return `${verse.arabic}\n\n${withoutNumbers(verse.translation)}\n\n— ${name} ${verse.surahNumber}:${verse.numberInSurah}`;
}
