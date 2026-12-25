/**
 * Geometry of the day's graph on Today, kept apart from drawing so it can be
 * tested. The sun's height over the day, noon on top, the horizon through
 * sunrise and Maghrib.
 *
 * Time does not run evenly along it: the five prayers (and sunrise) stand at
 * fixed places, each with room for its name, and so do the three times not to
 * pray: ten minutes to scale would be a pixel or two under the point of the
 * noon. Between two neighbours time runs evenly, so whatever stands on the
 * line — the sun, a red stretch, a prayer — is before or after the others
 * exactly as it is in the day.
 */
import type { DayTime, ForbiddenKind, Span } from './prayerTimes';

/** Where each time stands, as a share of the width. */
export const PLACE: Record<DayTime, number> = {
  fajr: 0.1,
  sunrise: 0.205,
  dhuhr: 0.39,
  asr: 0.56,
  maghrib: 0.73,
  isha: 0.9,
};
/** How much of the width each time not to pray takes. */
export const RED = 0.056;
const RISE = PLACE.sunrise;
const NOON = PLACE.dhuhr;
const SET = PLACE.maghrib;
const ORDER: readonly DayTime[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** Over the noon there is room for the sun and the time above it. */
export const TOP = 54;
export const HORIZON = 118;
/** How deep the night runs under the horizon. */
const DEPTH = 9;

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
  forbidden: readonly (Span & { kind: ForbiddenKind })[],
  nightBefore: number,
  nightAfter: number,
): Graph {
  const red = (kind: ForbiddenKind) => forbidden.find((span) => span.kind === kind)!;
  const knots: [number, number][] = [
    [times.fajr.getTime() - nightBefore / 2, 0.03],
    [times.fajr.getTime(), PLACE.fajr],
    [times.sunrise.getTime(), RISE],
    [red('sunrise').end.getTime(), RISE + RED],
    [red('zenith').start.getTime(), NOON - RED],
    [times.dhuhr.getTime(), NOON],
    [times.asr.getTime(), PLACE.asr],
    [red('sunset').start.getTime(), SET - RED],
    [times.maghrib.getTime(), SET],
    [times.isha.getTime(), PLACE.isha],
    [times.isha.getTime() + nightAfter / 2, 0.97],
  ];
  // Far north in winter one may run into the next: the line never goes back.
  for (let i = 1; i < knots.length; i++) knots[i][0] = Math.max(knots[i][0], knots[i - 1][0]);
  return { width, at: knots.map(([at]) => at), x: knots.map(([, share]) => share * width) };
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
  const rise = RISE * width;
  const noon = NOON * width;
  const set = SET * width;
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

/**
 * How far to the side the label of the sun stands: away from the line where it
 * climbs or falls, so that the time over the sun never lies on it; straight
 * above it at noon and at night. `reach` is the furthest it goes.
 */
export function asideOf(width: number, px: number, reach: number): number {
  'worklet';
  // The slope over the label's own breadth, not at one point: near a crest the line turns fast.
  const steep = (yOf(width, px - 14) - yOf(width, px + 14)) / 14;
  return Math.max(-reach, Math.min(reach, -steep * reach * 0.8));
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
