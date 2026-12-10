import { useCallback, useEffect, useRef, useState } from 'react';

import {
  loadHifzProgress,
  saveHifzProgress,
  type HifzProgressMap,
} from '../services/hifz/hifzStorage';
import { dayNumber, nextProgress, type Rating } from '../services/hifz/schedule';

export interface UseHifzProgressResult {
  progress: HifzProgressMap;
  /** False until saved progress has been read. */
  isReady: boolean;
  /** Records a rating for an ayah and schedules its next review. */
  rate: (verseId: string, rating: Rating) => void;
}

export function useHifzProgress(): UseHifzProgressResult {
  const [progress, setProgress] = useState<HifzProgressMap>({});
  const [isReady, setIsReady] = useState(false);

  // The latest map, readable from `rate` without making it change identity on
  // every rating.
  const latest = useRef<HifzProgressMap>({});

  useEffect(() => {
    let cancelled = false;

    loadHifzProgress()
      .then((stored) => {
        if (cancelled) return;
        latest.current = stored;
        setProgress(stored);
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
  }, []);

  return { progress, isReady, rate };
}
