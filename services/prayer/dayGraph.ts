/**
 * Geometry of the day's graph on Today, kept apart from drawing so it can be
 * tested. The sun's height over the day, noon on top, the horizon through
 * sunrise and Maghrib.
 *
 * Time does not run evenly along it: the five prayers (and sunrise) stand at
 * fixed places, each with room for its name and clock time, and time runs
 * evenly between two neighbours. So the short winter stretch from Asr to
 * Maghrib is as easy to read as a long one.
 */
import type { DayTime } from './prayerTimes';

/** Where each time stands, as a share of the width. */
export const PLACE: Record<DayTime, number> = {
  fajr: 0.1,
  sunrise: 0.255,
  dhuhr: 0.415,
  asr: 0.573,
  maghrib: 0.728,
  isha: 0.883,
};
const ORDER: readonly DayTime[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** Over the noon stands the hand's label: it never lies on the line. */
export const TOP = 50;
export const HORIZON = 116;
/** How deep the night runs under the horizon. */
const DEPTH = 16;

export interface Graph {
  width: number;
  /** Instants, each with its place: half the night before Fajr … half the night after Isha. */
  at: number[];
  x: number[];
}

/** `nightBefore` and `nightAfter` are the lengths, in ms, of the nights on both sides of the day. */
export function graphOf(
  width: number,
  times: Record<DayTime, Date>,
  nightBefore: number,
  nightAfter: number,
): Graph {
  const at = ORDER.map((name) => times[name].getTime());
  return {
    width,
    at: [at[0] - nightBefore / 2, ...at, at[5] + nightAfter / 2],
    x: [0.03, ...ORDER.map((name) => PLACE[name]), 0.97].map((share) => share * width),
  };
}

/** Where an instant of this day stands. */
export function xOf(graph: Graph, instant: number): number {
  const { at, x } = graph;
  if (instant <= at[0]) return x[0];
  for (let i = 1; i < at.length; i++) {
    if (instant <= at[i]) {
      return x[i - 1] + ((x[i] - x[i - 1]) * (instant - at[i - 1])) / (at[i] - at[i - 1]);
    }
  }
  return x[x.length - 1];
}

/** The instant under a finger. */
export function instantAt(graph: Graph, px: number): number {
  const { at, x } = graph;
  if (px <= x[0]) return at[0];
  for (let i = 1; i < x.length; i++) {
    if (px <= x[i]) {
      return at[i - 1] + ((at[i] - at[i - 1]) * (px - x[i - 1])) / (x[i] - x[i - 1]);
    }
  }
  return at[at.length - 1];
}

/** The height of the line at a place. Also runs on the UI thread, under the sun and the finger. */
export function yOf(width: number, px: number): number {
  'worklet';
  const rise = 0.255 * width;
  const noon = 0.415 * width;
  const set = 0.728 * width;
  const high = HORIZON - TOP;
  if (px >= rise && px <= set) {
    const share = px < noon ? (noon - px) / (noon - rise) : (px - noon) / (set - noon);
    return HORIZON - high * Math.cos((Math.PI / 2) * share);
  }
  // Under the horizon the line leaves with the same slope and flattens out.
  const slope = (high * Math.PI) / 2 / (px < rise ? noon - rise : set - noon);
  const away = px < rise ? rise - px : px - set;
  return HORIZON + DEPTH * (1 - Math.exp((-slope * away) / DEPTH));
}

/** The line from one place to another, as an SVG path. */
export function lineOf(width: number, from: number, to: number): string {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 3));
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const px = from + ((to - from) * i) / steps;
    d += `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${yOf(width, px).toFixed(1)}`;
  }
  return d;
}

/** The last of the day's times to have begun by an instant; before Fajr it is still last night's Isha. */
export function partAt(times: Record<DayTime, Date>, instant: number): DayTime {
  let found: DayTime = 'isha';
  for (const name of ORDER) if (times[name].getTime() <= instant) found = name;
  return found;
}
