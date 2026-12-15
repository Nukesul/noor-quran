import type { HifzProgressMap } from './hifzStorage';
import type { AyahProgress } from './schedule';

export type ArcState = 'new' | 'learning' | 'learned' | 'due';

export interface Arc {
  /** First and last ayah of the arc, inclusive. */
  from: number;
  to: number;
  state: ArcState;
}

/** The top rung of the review ladder (schedule.ts MASTERED_STAGE), kept here to stay import-free. */
export const LEARNED_STAGE = 4;

function ayahState(entry: AyahProgress | undefined, today: number): ArcState {
  if (!entry) return 'new';
  if (entry.dueDay <= today) return 'due';
  return entry.stage >= LEARNED_STAGE ? 'learned' : 'learning';
}

/**
 * The surah as a ring: one arc per ayah, or per group of ayahs when there are
 * more than `max`. A group shows the most urgent thing in it: anything due is
 * due; only a group learned through is learned; a group not begun is new.
 */
export function ringArcs(
  surah: number,
  total: number,
  progress: HifzProgressMap,
  today: number,
  max = 60,
): Arc[] {
  const size = Math.max(1, Math.ceil(total / max));
  const arcs: Arc[] = [];
  for (let from = 1; from <= total; from += size) {
    const to = Math.min(total, from + size - 1);
    const states = new Set<ArcState>();
    for (let ayah = from; ayah <= to; ayah++)
      states.add(ayahState(progress[`${surah}:${ayah}`], today));
    const state: ArcState = states.has('due')
      ? 'due'
      : states.size === 1
        ? [...states][0]
        : 'learning';
    arcs.push({ from, to, state });
  }
  return arcs;
}
