/**
 * Geometry of the prayer dial in hours of the day (0–24), kept apart from
 * drawing so it can be tested.
 */

type Name = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
type Hours = Record<Name | 'sunrise', number>;

export interface DialWindow {
  prayer: Name;
  /** Start and end in hours; `to` may be smaller than `from` across midnight. */
  from: number;
  to: number;
  /** The middle of the window, where its label goes. */
  mid: number;
}

const span = (from: number, to: number) => (to - from + 24) % 24;

/** Each prayer from its time to the end of its time; Isha runs to the next Fajr. */
export function dialWindows(hours: Hours): DialWindow[] {
  const ends: Record<Name, number> = {
    fajr: hours.sunrise,
    dhuhr: hours.asr,
    asr: hours.maghrib,
    maghrib: hours.isha,
    isha: hours.fajr,
  };
  return (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((prayer) => {
    const from = hours[prayer];
    const to = ends[prayer];
    return { prayer, from, to, mid: (from + span(from, to) / 2) % 24 };
  });
}

/**
 * Label positions (hours, in day order) moved apart where two would touch:
 * a close pair is pushed out evenly around its middle, the others stay.
 */
export function spreadLabels(positions: number[], minGap: number): number[] {
  const out = [...positions];
  for (let i = 0; i < out.length - 1; i++) {
    const gap = out[i + 1] - out[i];
    if (gap < minGap) {
      const middle = (out[i] + out[i + 1]) / 2;
      out[i] = middle - minGap / 2;
      out[i + 1] = middle + minGap / 2;
    }
  }
  return out;
}

/** The hour of the day (0–24) at a point on the dial, noon at the top. */
export function hourAtPoint(dx: number, dy: number): number {
  // Also runs on the UI thread, under the finger (Reanimated worklet).
  'worklet';
  const angle = Math.atan2(dy, dx);
  const hours = ((angle - Math.PI / 2) / (2 * Math.PI)) * 24;
  return ((hours % 24) + 24) % 24;
}

/**
 * Which part of the day an hour falls in: the last time to have begun before
 * it (after Isha and before Fajr it is still Isha's part).
 */
export function partOfDay(hours: Hours, hour: number): Name | 'sunrise' {
  const order = (['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const)
    .map((name) => ({ name, at: hours[name] }))
    .sort((a, b) => a.at - b.at);
  let found = order[order.length - 1].name;
  for (const item of order) if (item.at <= hour) found = item.name;
  return found;
}
