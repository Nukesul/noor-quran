/**
 * Supplications from the Quran, for memorization.
 *
 * Only references: the Arabic and the translation come from the same Quran
 * source as the Reader, so nothing here can drift from the text. Where the
 * supplication is part of an ayah, the whole ayah is shown — the Quran is
 * never cut mid-ayah.
 *
 * Themes are short labels for the list, not translations.
 */
export interface QuranDua {
  surah: number;
  from: number;
  to: number;
  themeRu: string;
  themeEn: string;
}

export const QURAN_DUAS: readonly QuranDua[] = [
  { surah: 1, from: 1, to: 7, themeRu: 'Аль-Фатиха', themeEn: 'Al-Fatihah' },
  // Not a supplication, but recited after every prayer and before sleep: kept with the Fatiha.
  { surah: 2, from: 255, to: 255, themeRu: 'Аят аль-Курси', themeEn: 'Ayat al-Kursi' },
  { surah: 2, from: 127, to: 127, themeRu: 'О принятии дел', themeEn: 'For deeds to be accepted' },
  {
    surah: 2,
    from: 128,
    to: 128,
    themeRu: 'О покорности Аллаху',
    themeEn: 'For submission to Allah',
  },
  {
    surah: 2,
    from: 201,
    to: 201,
    themeRu: 'О благе в обоих мирах',
    themeEn: 'For good in both worlds',
  },
  {
    surah: 2,
    from: 250,
    to: 250,
    themeRu: 'О терпении и стойкости',
    themeEn: 'For patience and steadfastness',
  },
  {
    surah: 2,
    from: 286,
    to: 286,
    themeRu: 'О прощении и облегчении',
    themeEn: 'For pardon and ease',
  },
  { surah: 3, from: 8, to: 8, themeRu: 'О твёрдости сердца', themeEn: 'For a steadfast heart' },
  { surah: 3, from: 16, to: 16, themeRu: 'О прощении грехов', themeEn: 'For forgiveness of sins' },
  {
    surah: 3,
    from: 147,
    to: 147,
    themeRu: 'О прощении и твёрдости',
    themeEn: 'For forgiveness and firmness',
  },
  {
    surah: 3,
    from: 193,
    to: 193,
    themeRu: 'О кончине с праведными',
    themeEn: 'To die among the righteous',
  },
  { surah: 7, from: 23, to: 23, themeRu: 'Покаяние Адама', themeEn: 'The repentance of Adam' },
  {
    surah: 14,
    from: 40,
    to: 41,
    themeRu: 'О молитве и родителях',
    themeEn: 'For prayer and parents',
  },
  { surah: 17, from: 24, to: 24, themeRu: 'О родителях', themeEn: 'For parents' },
  {
    surah: 18,
    from: 10,
    to: 10,
    themeRu: 'О милости и верном пути',
    themeEn: 'For mercy and right guidance',
  },
  {
    surah: 20,
    from: 25,
    to: 28,
    themeRu: 'Дуа Мусы о лёгкости',
    themeEn: 'Musa’s prayer for ease',
  },
  { surah: 20, from: 114, to: 114, themeRu: 'О знании', themeEn: 'For knowledge' },
  { surah: 21, from: 87, to: 87, themeRu: 'Дуа Юнуса', themeEn: 'The prayer of Yunus' },
  { surah: 23, from: 97, to: 98, themeRu: 'Защита от шайтанов', themeEn: 'Refuge from the devils' },
  {
    surah: 23,
    from: 118,
    to: 118,
    themeRu: 'О прощении и милости',
    themeEn: 'For forgiveness and mercy',
  },
  {
    surah: 25,
    from: 74,
    to: 74,
    themeRu: 'О семье и потомстве',
    themeEn: 'For family and offspring',
  },
  { surah: 27, from: 19, to: 19, themeRu: 'О благодарности', themeEn: 'For gratitude' },
  { surah: 28, from: 24, to: 24, themeRu: 'Дуа Мусы в нужде', themeEn: 'Musa’s prayer in need' },
  {
    surah: 46,
    from: 15,
    to: 15,
    themeRu: 'О благодарности и потомстве',
    themeEn: 'For gratitude and offspring',
  },
  { surah: 59, from: 10, to: 10, themeRu: 'О братьях по вере', themeEn: 'For brothers in faith' },
  {
    surah: 66,
    from: 8,
    to: 8,
    themeRu: 'О свете и прощении',
    themeEn: 'For light and forgiveness',
  },
  {
    surah: 71,
    from: 28,
    to: 28,
    themeRu: 'Дуа Нуха о родителях',
    themeEn: 'Nuh’s prayer for parents',
  },
];

/** Progress key for a Quran supplication. */
export function duaProgressId(dua: QuranDua): string {
  return `dua:${dua.surah}:${dua.from}-${dua.to}`;
}
