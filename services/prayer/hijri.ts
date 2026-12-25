/**
 * The Hijri calendar, as Umm al-Qura of Mecca works it out ahead of time. It is
 * kept here as a table: not every phone knows this calendar, and a wrong date of
 * a feast is worse than none. Countries go by the moon they see, so a feast may
 * fall a day off; whoever shows these dates says so.
 *
 * Pure and import-free, so tests can load it directly.
 */

/** Twelve months of a year in three hex digits, the first month in the highest bit: 1 is 30 days, 0 is 29. */
const YEARS = (
  'baa 5b5 2b6 a56 e4d b25 b52 b6a 5ad 2ae 92f 497 64b 6a5 6ac ad6 55d ' +
  '49d a4d d16 d95 5aa 5b5 2da 95b 4ad 595 6ca 6e4 aea 4f5 2b6 956 aaa'
)
  .split(' ')
  .map((bits) => parseInt(bits, 16));

const FIRST_YEAR = 1447;
/** 1 Muharram 1447 is 26 June 2025. */
const FIRST_DAY = Date.UTC(2025, 5, 26) / 86400000;

export interface HijriDate {
  year: number;
  /** 1 is Muharram, 9 is Ramadan. */
  month: number;
  day: number;
}

const length = (bits: number, month: number) => ((bits >> (12 - month)) & 1 ? 30 : 29);

/** The day of a date on the wall calendar of the phone, counted without its hours. */
const dayOf = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;

/** `null` before 1447 and after 1480: beyond the table nothing is said. */
export function hijriOf(date: Date): HijriDate | null {
  let left = dayOf(date) - FIRST_DAY;
  if (left < 0) return null;
  for (let i = 0; i < YEARS.length; i++) {
    for (let month = 1; month <= 12; month++) {
      const days = length(YEARS[i], month);
      if (left < days) return { year: FIRST_YEAR + i, month, day: left + 1 };
      left -= days;
    }
  }
  return null;
}

/** Noon of that day on the phone's clock: safely inside it. */
export function dateOf({ year, month, day }: HijriDate): Date | null {
  const at = year - FIRST_YEAR;
  if (at < 0 || at >= YEARS.length) return null;
  let days = FIRST_DAY + day - 1;
  for (let i = 0; i < at; i++) for (let m = 1; m <= 12; m++) days += length(YEARS[i], m);
  for (let m = 1; m < month; m++) days += length(YEARS[at], m);
  const date = new Date(days * 86400000);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12);
}

/** The days people ask about, by their place in the Hijri year. */
export const FEASTS = {
  newYear: { month: 1, day: 1 },
  ashura: { month: 1, day: 10 },
  ramadan: { month: 9, day: 1 },
  fitr: { month: 10, day: 1 },
  arafah: { month: 12, day: 9 },
  adha: { month: 12, day: 10 },
} as const;
export type Feast = keyof typeof FEASTS;

export interface Coming {
  at: Date;
  hijri: HijriDate;
  /** Days from today; 0 is today. */
  inDays: number;
}

/** The next such day, today included. */
export function nextFeast(feast: Feast, now: Date): Coming | null {
  const today = hijriOf(now);
  if (!today) return null;
  for (const year of [today.year, today.year + 1]) {
    const hijri = { year, ...FEASTS[feast] };
    const at = dateOf(hijri);
    if (!at) return null;
    const inDays = dayOf(at) - dayOf(now);
    if (inDays >= 0) return { at, hijri, inDays };
  }
  return null;
}

/** Which day of Ramadan it is, or `null` outside it. */
export function ramadanDay(now: Date): number | null {
  const today = hijriOf(now);
  return today?.month === 9 ? today.day : null;
}
