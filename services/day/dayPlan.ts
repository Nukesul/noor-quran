/**
 * The day around the five prayers: after each prayer, a few short things to
 * do — adhkar at their sunnah times, and learning spread through the day.
 * "Now" is always one task with one button. Nothing expires or resets.
 *
 * Self-contained (type-only imports) so node:test can load it directly.
 */

export type Prayer = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const DAY_PRAYERS: readonly Prayer[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export type TaskId =
  | 'adhkarMorning'
  | 'hifzNew'
  | 'course'
  | 'adhkarEvening'
  | 'reviewRecent'
  | 'adhkarSleep'
  | 'reviewOld';

/** Adhkar keep their sunnah time; learning can move to any prayer. */
export const FIXED: Readonly<Record<'adhkarMorning' | 'adhkarEvening' | 'adhkarSleep', Prayer>> = {
  adhkarMorning: 'fajr',
  adhkarEvening: 'asr',
  adhkarSleep: 'isha',
};
export type MovableTask = 'hifzNew' | 'course' | 'reviewRecent' | 'reviewOld';
export const MOVABLE: readonly MovableTask[] = ['hifzNew', 'course', 'reviewRecent', 'reviewOld'];
export type Assignment = Record<MovableTask, Prayer>;

/** New ayahs after Fajr (fresh mind), reading after Dhuhr, recent after Maghrib, old after Isha. */
export const DEFAULT_ASSIGNMENT: Assignment = {
  hifzNew: 'fajr',
  course: 'dhuhr',
  reviewRecent: 'maghrib',
  reviewOld: 'isha',
};

/** Order inside one prayer's slot: adhkar first, then new, review, reading. */
const ORDER: readonly TaskId[] = [
  'adhkarMorning',
  'adhkarEvening',
  'adhkarSleep',
  'hifzNew',
  'reviewRecent',
  'reviewOld',
  'course',
];

/** done; todo; empty — nothing to do today (no reviews due). */
export type TaskStatus = 'done' | 'todo' | 'empty';

export interface PlanTask {
  id: TaskId;
  prayer: Prayer;
  /** missed: adhkar whose time has passed today; upcoming: its prayer has not come yet. */
  state: 'done' | 'todo' | 'empty' | 'missed' | 'upcoming';
}

export interface DayPlan {
  current: Prayer;
  slots: { prayer: Prayer; at: Date; tasks: PlanTask[] }[];
  /** The one thing to do now, or null when the day is done. `early`: its prayer has not come yet. */
  now: (PlanTask & { early: boolean }) | null;
  allDone: boolean;
}

/** Until when adhkar of a prayer may be said: morning until Dhuhr, evening until Isha, sleep until Fajr. */
const ADHKAR_UNTIL: Partial<Record<TaskId, Prayer | 'nextFajr'>> = {
  adhkarMorning: 'dhuhr',
  adhkarEvening: 'isha',
  adhkarSleep: 'nextFajr',
};

export function buildDayPlan(
  times: Record<Prayer, Date>,
  now: Date,
  statuses: Readonly<Record<string, TaskStatus>>,
  assignment: Assignment,
): DayPlan {
  const t = now.getTime();
  // Before Fajr the night still belongs to Isha.
  let current: Prayer = 'isha';
  for (const prayer of DAY_PRAYERS) if (times[prayer].getTime() <= t) current = prayer;
  const beforeFajr = t < times.fajr.getTime();
  const reached = (prayer: Prayer) =>
    beforeFajr ? prayer === 'isha' : times[prayer].getTime() <= t;

  const prayerOf = (id: TaskId): Prayer =>
    id in FIXED ? FIXED[id as keyof typeof FIXED] : assignment[id as MovableTask];

  const stateOf = (id: TaskId): PlanTask['state'] => {
    const status = statuses[id] ?? 'todo';
    if (status !== 'todo') return status;
    const prayer = prayerOf(id);
    if (!reached(prayer)) return 'upcoming';
    const until = ADHKAR_UNTIL[id];
    if (until && until !== 'nextFajr' && !beforeFajr && times[until].getTime() <= t)
      return 'missed';
    return 'todo';
  };

  const slots = DAY_PRAYERS.map((prayer) => ({
    prayer,
    at: times[prayer],
    tasks: ORDER.filter((id) => prayerOf(id) === prayer).map((id) => ({
      id,
      prayer,
      state: stateOf(id),
    })),
  }));

  // Now: what is due in this or an earlier slot, newest slot first; else the next upcoming learning task.
  const order = DAY_PRAYERS.indexOf(current);
  const byRecency = [...slots.slice(0, order + 1)].reverse();
  const due = byRecency.flatMap((slot) => slot.tasks).find((task) => task.state === 'todo');
  const ahead = slots
    .slice(order + 1)
    .flatMap((slot) => slot.tasks)
    .find((task) => task.state === 'upcoming' && !(task.id in ADHKAR_UNTIL));
  const nowTask = due ? { ...due, early: false } : ahead ? { ...ahead, early: true } : null;
  const allDone = slots.every((slot) =>
    slot.tasks.every((task) => task.state === 'done' || task.state === 'empty'),
  );
  return { current, slots, now: nowTask, allDone };
}

// ——— Memorization status ——————————————————————————————————————————————

interface Entry {
  stage: number;
  dueDay: number;
  lastRatedDay: number;
  firstDay?: number;
}

/** Ayahs with intervals of 1 and 3 days are "recent"; longer ones are "old". */
export const RECENT_MAX_STAGE = 1;

export function hifzStatus(
  progress: Readonly<Record<string, Entry>>,
  today: number,
): Record<'hifzNew' | 'reviewRecent' | 'reviewOld', TaskStatus> {
  const entries = Object.values(progress);
  const due = entries.filter((entry) => entry.dueDay <= today && entry.lastRatedDay !== today);
  const recent = due.filter((entry) => entry.stage <= RECENT_MAX_STAGE).length;
  const old = due.length - recent;
  const anyRecent = entries.some((entry) => entry.stage <= RECENT_MAX_STAGE);
  const anyOld = entries.some((entry) => entry.stage > RECENT_MAX_STAGE);
  return {
    hifzNew: entries.some((entry) => entry.firstDay === today) ? 'done' : 'todo',
    reviewRecent: recent > 0 ? 'todo' : anyRecent ? 'done' : 'empty',
    reviewOld: old > 0 ? 'todo' : anyOld ? 'done' : 'empty',
  };
}

/** Where new ayahs come from: the surah begun and unfinished, else the first not begun. */
export function currentSurahForNew(
  progress: Readonly<Record<string, unknown>>,
  surahs: readonly { number: number; versesCount: number }[],
): { surah: number; versesCount: number } | null {
  const learned = (surah: number, count: number) =>
    Array.from({ length: count }, (_, i) => `${surah}:${i + 1}`).filter((id) => id in progress)
      .length;
  const begun = surahs.find((item) => {
    const n = learned(item.number, item.versesCount);
    return n > 0 && n < item.versesCount;
  });
  const next = begun ?? surahs.find((item) => learned(item.number, item.versesCount) === 0);
  return next ? { surah: next.number, versesCount: next.versesCount } : null;
}
