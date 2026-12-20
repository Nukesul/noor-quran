import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { loadReadingAnswer } from '../onboarding/onboardingStore';

/** What a dhikr shows first: its meaning (with how to say it), or the Arabic. */
export type AdhkarOrder = 'meaning' | 'arabic';

const KEY = 'noorquran.adhkar.order.v1';
let cached: AdhkarOrder | null = null;
const listeners = new Set<(value: AdhkarOrder) => void>();

/**
 * Meaning first unless the person reads Arabic: someone who cannot read it
 * should meet what the words say and how to say them, not a wall of script.
 * Their own choice, once made, is kept.
 */
export function useAdhkarOrder(): [AdhkarOrder, (value: AdhkarOrder) => void] {
  const [order, setOrder] = useState<AdhkarOrder>(cached ?? 'meaning');
  useEffect(() => {
    listeners.add(setOrder);
    if (cached === null) {
      void (async () => {
        let value: AdhkarOrder = 'meaning';
        try {
          const saved = await AsyncStorage.getItem(KEY);
          if (saved === 'meaning' || saved === 'arabic') value = saved;
          else if ((await loadReadingAnswer()) === 'reader') value = 'arabic';
        } catch {
          // Meaning first.
        }
        cached = value;
        listeners.forEach((listener) => listener(value));
      })();
    }
    return () => {
      listeners.delete(setOrder);
    };
  }, []);
  const choose = (value: AdhkarOrder) => {
    cached = value;
    listeners.forEach((listener) => listener(value));
    void AsyncStorage.setItem(KEY, value).catch(() => undefined);
  };
  return [order, choose];
}
