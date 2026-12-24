/**
 * Learning by heart the way it is done with a teacher: hear it and repeat
 * aloud, close the words little by little, then recite with nothing in sight.
 * What is closed at each level and what the reciter plays are decided here.
 */

/** All in sight; every other word closed; only the first letters left. */
export const HIDE_LEVELS = ['all', 'half', 'letters'] as const;
export type HideLevel = (typeof HIDE_LEVELS)[number];

/** How many times the reciter says it, with a pause after each for your own voice. */
export const REPEATS = [1, 3, 5, 10] as const;
export const DEFAULT_REPEATS = 3;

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
