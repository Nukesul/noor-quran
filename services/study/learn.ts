/**
 * Learning by heart the way it is done with a teacher: hear it and repeat
 * aloud, close the words little by little, then recite with nothing in sight.
 * What is closed at each level and what the reciter plays are decided here.
 */

/**
 * What is done with an item, one thing at a time. With a recording: hear it,
 * repeat after the reciter, say it with words closed, say it by heart. Without
 * one, reading aloud stands in for the first two.
 */
export type LearnStep = 'listen' | 'repeat' | 'read' | 'hide' | 'recite';

export interface PathStep {
  /** Which part of the item: the parts in order, then the whole. */
  round: number;
  step: LearnStep;
}

/** Every step of an item in order. A long one is learned part by part, then said whole. */
export function pathOf(rounds: number, sound: boolean): PathStep[] {
  const meet: LearnStep[] = sound ? ['listen', 'repeat'] : ['read'];
  if (rounds <= 1) {
    return [...meet, 'hide', 'recite'].map((step) => ({ round: 0, step: step as LearnStep }));
  }
  const path: PathStep[] = [];
  for (let round = 0; round < rounds - 1; round++) {
    for (const step of [...meet, 'hide'] as LearnStep[]) path.push({ round, step });
  }
  for (const step of [meet[0], 'hide', 'recite'] as LearnStep[]) {
    path.push({ round: rounds - 1, step });
  }
  return path;
}

/**
 * Where an item begins. A new one: at the start. One just answered "learn it
 * more": past the first meeting. A review: by heart, that is what a review is.
 */
export function startOf(path: readonly PathStep[], kind: 'new' | 'again' | 'review'): number {
  if (kind === 'review') return path.length - 1;
  if (kind === 'new') return 0;
  const whole = path[path.length - 1].round;
  const at = path.findIndex(({ round, step }) => round === whole && step !== 'listen');
  return Math.max(0, at);
}

/** All in sight; every other word closed; only the first letters left. */
export const HIDE_LEVELS = ['all', 'half', 'letters'] as const;
export type HideLevel = (typeof HIDE_LEVELS)[number];

/** How many times it is said after the reciter, with a pause after each for your own voice. */
export const REPEATS = 3;

export function isClosed(level: HideLevel, index: number): boolean {
  if (level === 'all') return false;
  return level === 'letters' || index % 2 === 1;
}

/** A stretch of one ayah's recording; without times it is the whole ayah. */
export interface Clip {
  ayah: number;
  fromMs?: number;
  toMs?: number;
}

/**
 * What to play for some words in a row. A whole ayah plays from start to end; a
 * part of it by the times of its words, or whole when they are not known.
 */
export function clipsOf(
  words: readonly { segment: number; index: number }[],
  sizes: readonly number[],
  timings: readonly (readonly (readonly [number, number])[] | null)[],
): Clip[] {
  const spans: { segment: number; from: number; to: number }[] = [];
  for (const { segment, index } of words) {
    const last = spans[spans.length - 1];
    if (last && last.segment === segment) last.to = index;
    else spans.push({ segment, from: index, to: index });
  }
  return spans.map(({ segment, from, to }) => {
    const times = timings[segment];
    if (!times || (from === 0 && to === sizes[segment] - 1)) return { ayah: segment };
    return { ayah: segment, fromMs: times[from][0], toMs: times[to][1] };
  });
}

/** The pause to repeat in: a little longer than what was just heard. */
export function pauseAfter(heardMs: number): number {
  return Math.min(25_000, Math.max(1_500, heardMs * 1.2));
}

/** What the words asked for say about the memory; the reader has the last word. */
export function ratingFromHints(hints: number): 'know' | 'unsure' | 'forgot' {
  if (hints === 0) return 'know';
  return hints <= 2 ? 'unsure' : 'forgot';
}
