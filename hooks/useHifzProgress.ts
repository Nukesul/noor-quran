import { useCallback, useEffect, useRef, useState } from 'react';

import {
  loadActiveDays,
  loadHifzProgress,
  saveActiveDays,
  saveHifzProgress,
  type HifzProgressMap,
} from '../services/hifz/hifzStorage';
import { dayNumber, nextProgress, type AyahProgress, type Rating } from '../services/hifz/schedule';
import { restoreEntry } from '../services/hifz/undo';

export interface UseHifzProgressResult {
  progress: HifzProgressMap;
  /** Day numbers with at least one rating, for the streak. */
  activeDays: number[];
  /** False until saved progress has been read. */
  isReady: boolean;
  /** Records a rating for an ayah and schedules its next review. */
  rate: (verseId: string, rating: Rating) => void;
  /** Takes a rating back: the ayah returns to `previous` (or to unlearned). */
  undo: (verseId: string, previous: AyahProgress | undefined) => void;
}

export function useHifzProgress(): UseHifzProgressResult {
  const [progress, setProgress] = useState<HifzProgressMap>({});
  const [isReady, setIsReady] = useState(false);
  const [activeDays, setActiveDays] = useState<number[]>([]);
  const latestDays = useRef<number[]>([]);

  // The latest map, readable from `rate` without making it change identity on
  // every rating.
  const latest = useRef<HifzProgressMap>({});

  useEffect(() => {
    let cancelled = false;

    Promise.all([loadHifzProgress(), loadActiveDays()])
      .then(([stored, days]) => {
        if (cancelled) return;
        latest.current = stored;
        latestDays.current = days;
        setProgress(stored);
        setActiveDays(days);
      })
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const rate = useCallback((verseId: string, rating: Rating) => {
    const today = dayNumber(new Date());
    const next = {
      ...latest.current,
      [verseId]: nextProgress(latest.current[verseId], rating, today),
    };

    latest.current = next;
    setProgress(next);
    void saveHifzProgress(next);

    if (!latestDays.current.includes(today)) {
      const days = [...latestDays.current, today];
      latestDays.current = days;
      setActiveDays(days);
      void saveActiveDays(days);
    }
  }, []);

  const undo = useCallback((verseId: string, previous: AyahProgress | undefined) => {
    const next = restoreEntry(latest.current, verseId, previous);
    latest.current = next;
    setProgress(next);
    void saveHifzProgress(next);
  }, []);

  return { progress, activeDays, isReady, rate, undo };
}
