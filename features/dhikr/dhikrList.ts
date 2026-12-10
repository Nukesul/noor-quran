import { PROPHET_DUAS, TASBIH, type ProphetDua, type TasbihDhikr } from '../../constants/tasbih';
import { wrapIndex } from '../../services/dhikr/tasbihLogic';

/** Everything the tasbih can count: the known phrases, then the prophets' supplications. */
export type DhikrEntry =
  | { key: string; kind: 'tasbih'; dhikr: TasbihDhikr }
  | { key: string; kind: 'prophet'; dua: ProphetDua };

export const ALL_DHIKR: readonly DhikrEntry[] = [
  ...TASBIH.map((dhikr) => ({ key: `t:${dhikr.id}`, kind: 'tasbih' as const, dhikr })),
  ...PROPHET_DUAS.map((dua) => ({ key: `p:${dua.id}`, kind: 'prophet' as const, dua })),
];

export const FIRST_DHIKR = ALL_DHIKR[0].key;

export function entryFor(key: string): DhikrEntry {
  return ALL_DHIKR.find((entry) => entry.key === key) ?? ALL_DHIKR[0];
}

/** The neighbour in the list, wrapping round — what a sideways swipe moves to. */
export function neighbour(key: string, step: 1 | -1): string {
  const index = Math.max(
    0,
    ALL_DHIKR.findIndex((entry) => entry.key === key),
  );
  return ALL_DHIKR[wrapIndex(index, step, ALL_DHIKR.length)].key;
}

export function targetOf(entry: DhikrEntry): number | null {
  return entry.kind === 'tasbih' ? entry.dhikr.target : null;
}
