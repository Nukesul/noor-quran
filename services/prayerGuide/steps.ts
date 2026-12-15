/**
 * The order of a prayer in the Hanafi school, step by step, for any number
 * of rakats. Pure, so the rules can be tested without a phone.
 */
import type { Pose } from './poses';

/** What is said. Word ids are the hadith slices in constants/prayerGuide/words.ts. */
export type Say =
  | 'takbir'
  | 'sana'
  | 'taawwudh'
  | 'basmala'
  | 'fatiha'
  | 'amin'
  | 'surah'
  | 'ruku'
  | 'samia'
  | 'rabbana'
  | 'sujud'
  | 'tahiyyat'
  | 'shahada'
  | 'salawat'
  | 'dua'
  | 'qunut'
  | 'salam';

export type StepId =
  | 'niyyah'
  | 'takbir'
  | 'qiyam'
  | 'qunutTakbir'
  | 'qunut'
  | 'ruku'
  | 'qawma'
  | 'sajda'
  | 'jalsa'
  | 'sajda2'
  | 'qada'
  | 'qadaFinal'
  | 'salamRight'
  | 'salamLeft';

export type PrayerKind = 'fard' | 'sunnah' | 'witr';

export interface Step {
  id: StepId;
  rakat: number;
  pose: Pose;
  say: Say[];
  /** How many times the words are said (bow and prostration). */
  times?: number;
}

export function prayerSteps(rakats: number, kind: PrayerKind): Step[] {
  const steps: Step[] = [];
  const add = (rakat: number, id: StepId, pose: Pose, say: Say[] = [], times?: number) =>
    steps.push(times ? { id, rakat, pose, say, times } : { id, rakat, pose, say });

  for (let rakat = 1; rakat <= rakats; rakat++) {
    // In the fard, a surah after the Fatiha only in the first two rakats.
    const surah: Say[] = kind === 'fard' && rakat > 2 ? [] : ['surah'];
    if (rakat === 1) {
      add(rakat, 'niyyah', 'stand');
      add(rakat, 'takbir', 'takbir', ['takbir']);
      add(rakat, 'qiyam', 'fold', ['sana', 'taawwudh', 'basmala', 'fatiha', 'amin', ...surah]);
    } else {
      add(rakat, 'qiyam', 'fold', ['basmala', 'fatiha', 'amin', ...surah]);
    }
    if (kind === 'witr' && rakat === 3) {
      add(rakat, 'qunutTakbir', 'takbir', ['takbir']);
      add(rakat, 'qunut', 'fold', ['qunut']);
    }
    add(rakat, 'ruku', 'ruku', ['ruku'], 3);
    add(rakat, 'qawma', 'qawma', ['samia', 'rabbana']);
    add(rakat, 'sajda', 'sajda', ['sujud'], 3);
    add(rakat, 'jalsa', 'sit');
    add(rakat, 'sajda2', 'sajda', ['sujud'], 3);
    if (rakat === rakats) {
      add(rakat, 'qadaFinal', 'sit', ['tahiyyat', 'shahada', 'salawat', 'dua']);
      add(rakat, 'salamRight', 'salamRight', ['salam']);
      add(rakat, 'salamLeft', 'salamLeft', ['salam']);
    } else if (rakat === 2) {
      add(rakat, 'qada', 'sit', ['tahiyyat', 'shahada']);
    }
  }
  return steps;
}

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerPart {
  kind: PrayerKind;
  rakats: number;
  /** Sunnah the Prophet ﷺ kept to (muakkada) or prayed at times (optional); the witr is wajib. */
  weight: 'fard' | 'wajib' | 'muakkada' | 'optional';
}

/** The day's prayers in the Hanafi school, in order. */
export const PRAYER_PLANS: { prayer: PrayerName; parts: PrayerPart[] }[] = [
  {
    prayer: 'fajr',
    parts: [
      { kind: 'sunnah', rakats: 2, weight: 'muakkada' },
      { kind: 'fard', rakats: 2, weight: 'fard' },
    ],
  },
  {
    prayer: 'dhuhr',
    parts: [
      { kind: 'sunnah', rakats: 4, weight: 'muakkada' },
      { kind: 'fard', rakats: 4, weight: 'fard' },
      { kind: 'sunnah', rakats: 2, weight: 'muakkada' },
    ],
  },
  {
    prayer: 'asr',
    parts: [
      { kind: 'sunnah', rakats: 4, weight: 'optional' },
      { kind: 'fard', rakats: 4, weight: 'fard' },
    ],
  },
  {
    prayer: 'maghrib',
    parts: [
      { kind: 'fard', rakats: 3, weight: 'fard' },
      { kind: 'sunnah', rakats: 2, weight: 'muakkada' },
    ],
  },
  {
    prayer: 'isha',
    parts: [
      { kind: 'sunnah', rakats: 4, weight: 'optional' },
      { kind: 'fard', rakats: 4, weight: 'fard' },
      { kind: 'sunnah', rakats: 2, weight: 'muakkada' },
      { kind: 'witr', rakats: 3, weight: 'wajib' },
    ],
  },
];
