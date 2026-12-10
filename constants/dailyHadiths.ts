/**
 * The hadith of the day: short sayings from Sahih al-Bukhari, one a day in turn.
 *
 * Only references — [book, hadith number] in the hadith-api editions; the
 * words are loaded from there and shown as published. Chosen for being short,
 * complete on their own (no story needed to understand them) and about faith,
 * character and the next life. Sahih al-Bukhari only, so no grade questions.
 */
export const DAILY_HADITHS: readonly (readonly [book: number, number: number])[] = [
  [2, 9],
  [2, 10],
  [2, 13],
  [2, 33],
  [2, 37],
  [2, 55],
  [2, 56],
  [8, 444],
  [10, 611],
  [10, 781],
  [34, 2076],
  [76, 5678],
  [78, 5985],
  [78, 5991],
  [78, 6006],
  [78, 6012],
  [78, 6013],
  [78, 6014],
  [78, 6021],
  [78, 6035],
  [78, 6045],
  [78, 6098],
  [78, 6114],
  [78, 6133],
  [80, 6405],
  [81, 6412],
  [81, 6446],
  [81, 6474],
  [81, 6479],
  [81, 6487],
  [81, 6488],
  [81, 6490],
  [81, 6516],
  [81, 6563],
];

/** The same hadith all day, the next one tomorrow. */
export function dailyHadithFor(day: number): { book: number; number: number } {
  const index = ((day % DAILY_HADITHS.length) + DAILY_HADITHS.length) % DAILY_HADITHS.length;
  const [book, number] = DAILY_HADITHS[index];
  return { book, number };
}
