import AsyncStorage from '@react-native-async-storage/async-storage';

import type { TasbihCounts } from './tasbihLogic';

/** The chosen dhikr and every count, kept on the phone. */
export interface TasbihState {
  selected: string;
  counts: TasbihCounts;
}

const STORAGE_KEY = 'noorquran.tasbih.v1';

export async function loadTasbih(fallback: string): Promise<TasbihState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TasbihState;
      if (parsed && typeof parsed.selected === 'string' && parsed.counts) return parsed;
    }
  } catch {
    // Unreadable counts start fresh.
  }
  return { selected: fallback, counts: {} };
}

export async function saveTasbih(state: TasbihState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // A lost count is not worth an error on screen.
  }
}
