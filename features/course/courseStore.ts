import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { finishLesson, type Progress } from '../../services/course/engine';
import { dayNumber } from '../../services/hifz/schedule';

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
  markLessonDay(dayNumber(new Date()));
}

// ——— The day a lesson was last finished, for the day plan ———
const DAY_KEY = 'noorquran.course.day.v1';
let lessonDay: number | null = null;
const dayListeners = new Set<(day: number | null) => void>();

function markLessonDay(day: number) {
  lessonDay = day;
  dayListeners.forEach((listener) => listener(day));
  void AsyncStorage.setItem(DAY_KEY, String(day)).catch(() => undefined);
}

let dayLoading: Promise<void> | null = null;
/** Day number on which a lesson was last finished; null if never. */
export function useLastLessonDay(): number | null {
  const [day, setDay] = useState<number | null>(lessonDay);
  useEffect(() => {
    dayListeners.add(setDay);
    dayLoading ??= AsyncStorage.getItem(DAY_KEY)
      .then((value) => {
        const parsed = value ? Number(value) : NaN;
        if (lessonDay === null && Number.isFinite(parsed)) lessonDay = parsed;
        dayListeners.forEach((listener) => listener(lessonDay));
      })
      .catch(() => undefined);
    setDay(lessonDay);
    return () => {
      dayListeners.delete(setDay);
    };
  }, []);
  return day;
}
