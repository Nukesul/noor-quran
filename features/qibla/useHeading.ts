import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { headingOf } from '../../services/prayer/qibla';

export type HeadingState =
  | { status: 'waiting' }
  | { status: 'live'; heading: number; accuracy: number }
  /** No compass: the web, a phone without the sensor, or one that never answers. */
  | { status: 'none' }
  /** Android does not start the compass without location access. */
  | { status: 'denied' };

/** How long to wait for a first reading before saying there is no compass. */
const FIRST_READING_MS = 4000;

/** The phone's compass, while the screen is open. */
export function useHeading(): HeadingState {
  const [state, setState] = useState<HeadingState>(
    Platform.OS === 'web' ? { status: 'none' } : { status: 'waiting' },
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;
    let heard = false;
    const timer = setTimeout(() => {
      if (!cancelled && !heard) setState({ status: 'none' });
    }, FIRST_READING_MS);

    (async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (!permission.granted) {
          clearTimeout(timer);
          setState({ status: 'denied' });
          return;
        }
        subscription = await Location.watchHeadingAsync(
          (reading) => {
            heard = true;
            setState({ status: 'live', heading: headingOf(reading), accuracy: reading.accuracy });
          },
          () => {
            if (!heard) setState({ status: 'none' });
          },
        );
        if (cancelled) subscription.remove();
      } catch {
        if (!cancelled) setState({ status: 'none' });
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      subscription?.remove();
    };
  }, []);

  return state;
}
