/**
 * The moon's phase for drawing it as it is tonight: how much of it is lit and
 * whether it is growing. A mean synodic month from a known new moon: the real
 * moon runs up to about a day ahead or behind (its orbit is not a circle),
 * a few percent of the lit part — not visible in a small picture.
 *
 * Self-contained so node:test can load it directly.
 */

const SYNODIC_DAYS = 29.530588853;
/** A new moon: 6 January 2000, 18:14 UTC. */
const NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14);
const DAY_MS = 86_400_000;

export interface MoonPhase {
  /** 0 at new moon, 0.5 at full, towards 1 again. */
  phase: number;
  /** Lit part of the disc, 0…1. */
  lit: number;
  /** Growing (lit on the right, as seen from the north) until full. */
  waxing: boolean;
}

export function moonPhase(date: Date): MoonPhase {
  const days = (date.getTime() - NEW_MOON_MS) / DAY_MS;
  const age = ((days % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS;
  const phase = age / SYNODIC_DAYS;
  return { phase, lit: (1 - Math.cos(2 * Math.PI * phase)) / 2, waxing: phase < 0.5 };
}

/**
 * SVG path of the lit part of a moon of radius r at (cx, cy): one half of the
 * rim and the terminator, an ellipse whose width follows the phase.
 */
export function litPath(cx: number, cy: number, r: number, moon: MoonPhase): string {
  const rx = r * Math.abs(Math.cos(2 * Math.PI * moon.phase));
  const top = `${cx} ${cy - r}`;
  const bottom = `${cx} ${cy + r}`;
  const crescent = moon.lit < 0.5;
  if (moon.waxing) {
    // Right half of the rim, then back up along the terminator.
    return `M${top} A${r} ${r} 0 0 1 ${bottom} A${rx} ${r} 0 0 ${crescent ? 0 : 1} ${top} Z`;
  }
  return `M${top} A${r} ${r} 0 0 0 ${bottom} A${rx} ${r} 0 0 ${crescent ? 1 : 0} ${top} Z`;
}
