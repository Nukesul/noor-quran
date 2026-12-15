import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { DAY_PRAYERS, DEFAULT_ASSIGNMENT, MOVABLE, type Assignment } from './dayPlan';

/** Which prayer each learning task follows. Kept on the phone. */
const KEY = 'noorquran.dayplan.v1';

let current: Assignment | null = null;
const listeners = new Set<(value: Assignment) => void>();

function sanitize(raw: Partial<Assignment> | null): Assignment {
  const result = { ...DEFAULT_ASSIGNMENT };
  for (const task of MOVABLE) {
    const prayer = raw?.[task];
    if (prayer && DAY_PRAYERS.includes(prayer)) result[task] = prayer;
  }
  return result;
}

let loading: Promise<Assignment> | null = null;
export function loadAssignment(): Promise<Assignment> {
  if (current) return Promise.resolve(current);
  loading ??= AsyncStorage.getItem(KEY)
    .then((value) => sanitize(value ? (JSON.parse(value) as Partial<Assignment>) : null))
    .catch(() => DEFAULT_ASSIGNMENT)
    .then((value) => {
      current ??= value;
      listeners.forEach((listener) => listener(current!));
      return current;
    });
  return loading;
}

export function setAssignment(next: Assignment) {
  current = next;
  listeners.forEach((listener) => listener(next));
  void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
}

export function useAssignment(): Assignment {
  const [value, setValue] = useState<Assignment>(current ?? DEFAULT_ASSIGNMENT);
  useEffect(() => {
    listeners.add(setValue);
    if (current) setValue(current);
    else void loadAssignment();
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
