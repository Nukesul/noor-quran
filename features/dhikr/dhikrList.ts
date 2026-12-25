import { PROPHET_DUAS, TASBIH, type ProphetDua, type TasbihDhikr } from '../../constants/tasbih';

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

/** The prophet's name in the language of the app. */
export function prophetName({ dua }: Extract<DhikrEntry, { kind: 'prophet' }>, language: string) {
  return language === 'en' ? dua.prophetEn : language === 'ky' ? dua.prophetKy : dua.prophetRu;
}

export function targetOf(entry: DhikrEntry): number | null {
  return entry.kind === 'tasbih' ? entry.dhikr.target : null;
}
