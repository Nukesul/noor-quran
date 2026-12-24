import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { DEFAULT_NEW_PER_SESSION, NEW_PER_SESSION_OPTIONS } from './queue';

/** Which surah is being learned and how many new ayahs at a time. Kept between visits. */
export interface HifzPlan {
  surah: number;
  newCount: number;
}

const KEY = 'noorquran.hifz.plan.v1';
const EMPTY: HifzPlan = { surah: 1, newCount: DEFAULT_NEW_PER_SESSION };

let current: HifzPlan | null = null;
const listeners = new Set<(plan: HifzPlan) => void>();

async function load(): Promise<HifzPlan> {
  if (current) return current;
  let raw: Partial<HifzPlan> | null = null;
  try {
    raw = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null') as Partial<HifzPlan> | null;
  } catch {
    // Unreadable: start from the beginning.
  }
  const surah = Number(raw?.surah);
  const newCount = Number(raw?.newCount);
  current ??= {
    surah: Number.isInteger(surah) && surah >= 1 && surah <= 114 ? surah : EMPTY.surah,
    newCount: (NEW_PER_SESSION_OPTIONS as readonly number[]).includes(newCount)
      ? newCount
      : EMPTY.newCount,
  };
  return current;
}

/** Null until it is read. */
export function useHifzPlan(): [HifzPlan | null, (change: Partial<HifzPlan>) => void] {
  const [plan, setPlan] = useState<HifzPlan | null>(current);
  useEffect(() => {
    listeners.add(setPlan);
    void load().then(setPlan);
    return () => {
      listeners.delete(setPlan);
    };
  }, []);
  const update = useCallback((change: Partial<HifzPlan>) => {
    current = { ...(current ?? EMPTY), ...change };
    for (const listener of listeners) listener(current);
    AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => undefined);
  }, []);
  return [plan, update];
}
