/**
 * Review schedule for memorised ayahs.
 *
 * A fixed ladder, deliberately simple: an ayah moves up a rung when it is
 * remembered, stays on its rung when the reader is unsure, and drops to the
 * first rung — due again today — when it was not. Pure functions only, so the rules can be
 * checked without a phone.
 *
 * Days are whole local calendar days, counted from the Unix epoch. Working in
 * day numbers rather than timestamps keeps "due tomorrow" meaning tomorrow
 * across time zones and daylight saving.
 */

/** Days until the next review, by rung. */
export const LADDER_DAYS = [1, 3, 7, 14, 30] as const;

/** The top rung. An ayah that reaches it counts as learned. */
export const MASTERED_STAGE = LADDER_DAYS.length - 1;

export type Rating = 'forgot' | 'unsure' | 'know';

export interface AyahProgress {
  /** Index into LADDER_DAYS of the interval last scheduled. */
  stage: number;
  /** Day number on which the next review is due. */
  dueDay: number;
  /** Day number of the last rating, so one ayah is not offered twice in a day. */
  lastRatedDay: number;
  /** Day it was first learned (absent for ayahs learned before this was kept). */
  firstDay?: number;
}

const MS_PER_DAY = 86_400_000;

/** The local calendar day of `date` as a whole number. */
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY);
}

/**
 * The progress an ayah has after being rated.
 *
 * `prev` is undefined the first time an ayah is learned: it starts on the first
 * rung whatever the rating, because one sitting proves nothing yet.
 */
export function nextProgress(
  prev: AyahProgress | undefined,
  rating: Rating,
  today: number,
): AyahProgress {
  const lastStage = LADDER_DAYS.length - 1;

  let stage = 0;
  // Remembered only after "again" today: it earns tomorrow, not a longer gap.
  const againToday = prev && prev.lastRatedDay === today && prev.dueDay === today;
  if (prev && !againToday) {
    if (rating === 'know') stage = Math.min(prev.stage + 1, lastStage);
    else if (rating === 'unsure') stage = prev.stage;
  }

  // "Again" keeps it for today: it comes back in this session and stays due
  // until it is remembered.
  const firstDay = prev ? prev.firstDay : today;
  const learned = firstDay === undefined ? {} : { firstDay };
  if (rating === 'forgot') return { stage: 0, dueDay: today, lastRatedDay: today, ...learned };
  return { stage, dueDay: today + (LADDER_DAYS[stage] ?? 1), lastRatedDay: today, ...learned };
}

/** Due for review today. Remembered items are scheduled ahead, so they are not offered twice. */
export function isDue(progress: AyahProgress, today: number): boolean {
  return progress.dueDay <= today;
}

/** Days until the review a progress entry schedules. */
export function intervalDays(progress: AyahProgress): number {
  return LADDER_DAYS[progress.stage] ?? 1;
}

/**
 * Consecutive days with at least one rating, ending today — or yesterday, so a
 * streak is not shown as broken before today's session has happened.
 */
export function streakDays(activeDays: readonly number[], today: number): number {
  const days = new Set(activeDays);
  let day = days.has(today) ? today : today - 1;
  let count = 0;
  while (days.has(day)) {
    count += 1;
    day -= 1;
  }
  return count;
}
