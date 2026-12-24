/** The order surahs are learned in: al-Fatiha, then from the short ones at the end. */
export const HIFZ_SURAHS: readonly number[] = [
  1,
  ...Array.from({ length: 113 }, (_, i) => 114 - i),
];
