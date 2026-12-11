import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { finishLesson, type Progress } from '../../services/course/engine';

const KEY = 'noorquran.course.v1';
const EMPTY: Progress = { done: [], weak: [] };

let current: Progress | null = null;
const listeners = new Set<(progress: Progress) => void>();

function publish(progress: Progress) {
  current = progress;
  listeners.forEach((listener) => listener(progress));
}

let loading: Promise<void> | null = null;
function load() {
  loading ??= AsyncStorage.getItem(KEY)
    .then((value) => {
      const parsed = value ? (JSON.parse(value) as Progress) : EMPTY;
      publish({ done: parsed.done ?? [], weak: parsed.weak ?? [] });
    })
    .catch(() => publish(EMPTY));
  return loading;
}

/** Course progress, shared by every screen that shows it. Null until loaded. */
export function useCourseProgress(): Progress | null {
  const [progress, setProgress] = useState<Progress | null>(current);
  useEffect(() => {
    listeners.add(setProgress);
    if (current) setProgress(current);
    else void load();
    return () => {
      listeners.delete(setProgress);
    };
  }, []);
  return progress;
}

export function saveLessonResult(id: string, result: { wrong: string[]; right: string[] }) {
  const next = finishLesson(current ?? EMPTY, id, result);
  publish(next);
  void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
}
