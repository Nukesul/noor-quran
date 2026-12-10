import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AyahProgress } from './schedule';

/** Progress per ayah, keyed by the canonical "surah:ayah" id, e.g. "113:1". */
export type HifzProgressMap = Record<string, AyahProgress>;

const STORAGE_KEY = 'noorquran.hifz.v1';

function isProgress(value: unknown): value is AyahProgress {
  if (typeof value !== 'object' || value === null) return false;
  const progress = value as Partial<AyahProgress>;
  return (
    Number.isInteger(progress.stage) &&
    Number.isInteger(progress.dueDay) &&
    Number.isInteger(progress.lastRatedDay) &&
    (progress.stage as number) >= 0
  );
}

/**
 * Reads saved progress. Never rejects: unreadable, corrupt or missing storage
 * all mean "nothing learned yet", which is always a safe place to start from.
 * Entries that fail validation are dropped one by one rather than losing the
 * rest.
 */
export async function loadHifzProgress(): Promise<HifzProgressMap> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === null) return {};

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};

    const result: HifzProgressMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (isProgress(value)) result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

/** Never rejects: losing one review is a smaller failure than a crash mid-session. */
export async function saveHifzProgress(progress: HifzProgressMap): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Intentionally ignored.
  }
}

const DAYS_KEY = 'noorquran.hifz.days.v1';

/** Enough history for any streak worth showing, without growing forever. */
const MAX_DAYS = 400;

/** Day numbers on which something was rated, oldest first. Never rejects. */
export async function loadActiveDays(): Promise<number[]> {
  try {
    const raw = await AsyncStorage.getItem(DAYS_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((day): day is number => Number.isInteger(day));
  } catch {
    return [];
  }
}

export async function saveActiveDays(days: readonly number[]): Promise<void> {
  try {
    await AsyncStorage.setItem(DAYS_KEY, JSON.stringify(days.slice(-MAX_DAYS)));
  } catch {
    // Intentionally ignored: a lost streak day is not worth a crash.
  }
}
