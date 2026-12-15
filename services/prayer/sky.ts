/**
 * The sky of the moment, from the real prayer times: its phase (for colour)
 * and where the sun — or, at night, the moon — stands on its arc (0 at the
 * eastern horizon, 1 at the western).
 *
 * Self-contained (type-only imports) so node:test can load it directly.
 */
import type { DayTime } from './prayerTimes';

export type SkyPhase = 'night' | 'dawn' | 'morning' | 'noon' | 'golden' | 'sunset' | 'dusk';

export interface Sky {
  phase: SkyPhase;
  body: 'sun' | 'moon';
  /** 0…1 along the arc. */
  progress: number;
}

const SUNSET_GLOW_MS = 20 * 60_000;
const DAY_MS = 24 * 3_600_000;

export function skyPhase(times: Record<DayTime, Date>, now: Date): Sky {
  const t = now.getTime();
  const at = (name: DayTime) => times[name].getTime();
  const clamp = (x: number) => Math.min(1, Math.max(0, x));

  if (t >= at('sunrise') && t < at('maghrib')) {
    const progress = clamp((t - at('sunrise')) / (at('maghrib') - at('sunrise')));
    const phase: SkyPhase =
      t < at('dhuhr')
        ? 'morning'
        : t < at('asr')
          ? 'noon'
          : t < at('maghrib') - SUNSET_GLOW_MS
            ? 'golden'
            : 'sunset';
    return { phase, body: 'sun', progress };
  }
  if (t >= at('fajr') && t < at('sunrise')) return { phase: 'dawn', body: 'sun', progress: 0 };
  if (t >= at('maghrib') && t < at('isha')) return { phase: 'dusk', body: 'moon', progress: 0 };

  // Night: from Isha to the next Fajr (or from yesterday's Isha to today's Fajr).
  const start = t >= at('isha') ? at('isha') : at('isha') - DAY_MS;
  const end = t >= at('isha') ? at('fajr') + DAY_MS : at('fajr');
  return { phase: 'night', body: 'moon', progress: clamp((t - start) / (end - start)) };
}
