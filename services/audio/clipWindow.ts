/**
 * Playing a piece of a continuous recitation without a click.
 *
 * Word timings mark where a word starts and ends inside flowing recitation, so
 * cutting exactly there starts mid-breath and sounds abrupt. A clip starts a
 * little earlier, ends a little later, and fades in and out over FADE_MS.
 *
 * Self-contained so node:test can load it directly.
 */

export const PAD_BEFORE_MS = 120;
export const PAD_AFTER_MS = 120;
export const FADE_MS = 140;

export interface ClipWindow {
  fromMs: number;
  /** Undefined: play to the end of the recording. */
  toMs: number | undefined;
}

export function clipWindow(startMs: number | undefined, endMs: number | undefined): ClipWindow {
  if (startMs === undefined) return { fromMs: 0, toMs: undefined };
  return {
    fromMs: Math.max(0, startMs - PAD_BEFORE_MS),
    toMs: endMs === undefined ? undefined : endMs + PAD_AFTER_MS,
  };
}

/** Volume (0–1) at a moment of the recording. */
export function fadeVolume(window: ClipWindow, atMs: number): number {
  const rise = (atMs - window.fromMs) / FADE_MS;
  const fall = window.toMs === undefined ? Infinity : (window.toMs - atMs) / FADE_MS;
  return Math.max(0, Math.min(1, rise, fall));
}
