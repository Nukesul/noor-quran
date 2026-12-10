import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Today's adhkar counts, per list and dhikr ("morning:ikhlas" → 2).
 *
 * Kept for the current day only: a new day starts from zero, so the counters
 * always mean "today". Morning and evening share entries but not counts.
 */
export interface AdhkarDay {
  day: number;
  counts: Record<string, number>;
}

const STORAGE_KEY = 'noorquran.adhkar.v1';

export function countKey(category: string, dhikrId: string): string {
  return `${category}:${dhikrId}`;
}

export async function loadAdhkarDay(today: number): Promise<AdhkarDay> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdhkarDay;
      if (parsed && parsed.day === today && parsed.counts && typeof parsed.counts === 'object') {
        return parsed;
      }
    }
  } catch {
    // Unreadable is the same as a fresh day.
  }
  return { day: today, counts: {} };
}

export async function saveAdhkarDay(value: AdhkarDay): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Counts are a convenience; losing one tap is not worth an error.
  }
}
