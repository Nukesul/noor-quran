/** Counts per dhikr: today's (reset each day) and all-time. */
export interface DhikrCount {
  today: number;
  day: number;
  total: number;
}

export type TasbihCounts = Record<string, DhikrCount>;

/** Beads on the ring: one round of the tasbih. */
export const ROUND = 33;

export function countToday(counts: TasbihCounts, id: string, day: number): number {
  const entry = counts[id];
  return entry && entry.day === day ? entry.today : 0;
}

export function increment(counts: TasbihCounts, id: string, day: number): TasbihCounts {
  const entry = counts[id];
  const today = entry && entry.day === day ? entry.today : 0;
  return { ...counts, [id]: { today: today + 1, day, total: (entry?.total ?? 0) + 1 } };
}

/** Back to a given count today (reset, or undoing a reset). The total is not touched. */
export function setToday(
  counts: TasbihCounts,
  id: string,
  day: number,
  today: number,
): TasbihCounts {
  const entry = counts[id];
  return { ...counts, [id]: { today, day, total: entry?.total ?? 0 } };
}

/** What a count deserves: a stronger tick at each full round, and at the target. */
export function milestone(count: number, target: number | null): 'target' | 'round' | 'none' {
  if (target !== null && count === target) return 'target';
  if (count > 0 && count % ROUND === 0) return 'round';
  return 'none';
}

/** The index one step along a list of `length`, wrapping round at either end. */
export function wrapIndex(index: number, step: number, length: number): number {
  return (((index + step) % length) + length) % length;
}
