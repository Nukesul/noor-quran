import { Coordinates, Qibla } from 'adhan';

import type { Place } from './prayerTimes';

/** Degrees clockwise from true north to the Kaaba, by the great circle (adhan). */
export function qiblaBearing(place: Place): number {
  return Qibla(new Coordinates(place.latitude, place.longitude));
}

/** Any angle into 0…360. */
export function normalizeDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

/**
 * How far to turn, -180…180: positive is to the right. Zero when the top of
 * the phone points at the qibla.
 */
export function turnToQibla(heading: number, bearing: number): number {
  const delta = normalizeDegrees(bearing - heading);
  return delta > 180 ? delta - 360 : delta;
}

/** Close enough to stop turning: the arrow's own width, and a compass's honest error. */
export const FACING_TOLERANCE = 5;

/**
 * The phone's compass reading. Android gives -1 for true north without a
 * location, and its true north can come out below zero (west declination).
 */
export function headingOf(reading: { trueHeading: number; magHeading: number }): number {
  const usable = reading.trueHeading !== -1 && Number.isFinite(reading.trueHeading);
  return normalizeDegrees(usable ? reading.trueHeading : reading.magHeading);
}

/** Bends a stream of headings into one continuous angle, so 359 → 1 turns 2°, not back 358°. */
export function unwrapDegrees(previous: number, next: number): number {
  const step = turnToQibla(normalizeDegrees(previous), next);
  return previous + step;
}
