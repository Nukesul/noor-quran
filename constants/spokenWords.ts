/**
 * Words people say — in the prayer, in the adhkar, on the tasbih — with how they
 * are read and what they mean, in each language of the app.
 *
 * `arabic`, `translitRu` and `meaningRu` are verbatim slices of the hadith the
 * words come from, and `npm run verify:dhikr` checks that. The source has no
 * Kyrgyz edition, and its English one tells of most of these words rather than
 * giving them, so the Kyrgyz and English say the same in the app's own plain words.
 */
export interface SpokenWords {
  arabic: string;
  translitRu: string;
  translitEn: string;
  meaningRu: string;
  meaningKy: string;
  meaningEn: string;
}

/**
 * How the words are read, in letters the person knows: Kyrgyz readers read Cyrillic too.
 * The text itself is kept as its source has it (some begin with a small letter,
 * from the middle of a hadith), and is checked against it; on screen it stands
 * alone, so it begins with a capital.
 */
export const readingOf = (words: SpokenWords, language: string): string => {
  const text = language === 'en' ? words.translitEn : words.translitRu;
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const meaningOf = (words: SpokenWords, language: string): string =>
  language === 'en' ? words.meaningEn : language === 'ky' ? words.meaningKy : words.meaningRu;
