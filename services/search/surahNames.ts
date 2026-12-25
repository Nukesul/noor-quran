import { SURAH_INDEX } from '../../constants/surahIndex';
import { surahName as nameIn } from '../../locales/surahName';
import type { SurahNames } from './surahs';

/** What people call a surah besides its name: by its first words, or by its other name. */
const ALSO: Record<number, string[]> = {
  1: ['Алхам', 'Элхам', 'Alham'],
  9: ['Бараат', 'Bara’ah'],
  17: ['Бани Исраиль'],
  40: ['Мумин', 'Гафир'],
  41: ['Ха Мим Саджда'],
  67: ['Табарак', 'Tabarak'],
  76: ['Дахр'],
  78: ['Амма', 'Amma'],
  94: ['Инширах', 'Алам нашрах', 'Inshirah'],
  98: ['Лам якун'],
  106: ['Курейш'],
  111: ['Таббат', 'Лахаб', 'Lahab'],
  112: ['Кулху', 'Кул хуаллаху ахад', 'Qul huwa'],
};

/** Every name a surah goes by, for finding it by name without any download. */
export const SURAH_NAMES: SurahNames[] = SURAH_INDEX.map((surah) => ({
  number: surah.number,
  names: [
    nameIn('ru', surah),
    nameIn('ky', surah),
    surah.transliteration,
    surah.arabicName,
    surah.translatedName,
    ...(ALSO[surah.number] ?? []),
  ],
}));
