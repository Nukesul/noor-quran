import { SURAH_INDEX } from '../../constants/surahIndex';
import { surahName as nameIn } from '../../locales';
import type { SurahNames } from './surahs';

/** Every name a surah goes by, for finding it by name without any download. */
export const SURAH_NAMES: SurahNames[] = SURAH_INDEX.map((surah) => ({
  number: surah.number,
  names: [
    nameIn('ru', surah),
    nameIn('ky', surah),
    surah.transliteration,
    surah.arabicName,
    surah.translatedName,
  ],
}));
