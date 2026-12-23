import { useNow, usePrayerState } from './prayerStore';
import { dayTimes, type DayTime } from './prayerTimes';
import { skyPhase, type Sky } from './sky';

/** Without a city: rough clock times, just to paint a believable sky. */
export function clockTimes(now: Date): Record<DayTime, Date> {
  const at = (h: number, m = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  return {
    fajr: at(5),
    sunrise: at(6, 30),
    dhuhr: at(12),
    asr: at(15),
    maghrib: at(17, 30),
    isha: at(19),
  };
}

/** The sky of this moment from the prayer times (or a believable one without a city). */
export function useSkyNow(): { sky: Sky; now: Date } {
  const state = usePrayerState();
  const now = useNow();
  const place = state?.place ?? null;
  const times = place && state ? dayTimes(place, now, state.settings) : clockTimes(now);
  return { sky: skyPhase(times, now), now };
}

export type Light = 'day' | 'evening' | 'night';

/** The app's three lights: day from sunrise, evening from Asr, night from Maghrib to sunrise. */
export function lightOf(sky: Sky): Light {
  if (sky.phase === 'golden' || sky.phase === 'sunset') return 'evening';
  return sky.phase === 'morning' || sky.phase === 'noon' ? 'day' : 'night';
}
