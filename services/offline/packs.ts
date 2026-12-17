/**
 * What can be kept on the phone for learning without internet: the Fatiha
 * and the surahs the reading course uses (An-Naba to An-Nas) — short, and
 * the ones a beginner memorizes first.
 */

export const OFFLINE_SURAHS: readonly number[] = [
  1,
  ...Array.from({ length: 114 - 78 + 1 }, (_, i) => 78 + i),
];

/** Roughly what the pack takes, for the button (Alafasy 128 kbps, 571 ayahs). */
export const OFFLINE_SIZE_MB = 60;

export function packAyahs(
  surahs: readonly number[],
  versesCount: (surah: number) => number,
): { surah: number; ayah: number }[] {
  return surahs.flatMap((surah) =>
    Array.from({ length: versesCount(surah) }, (_, i) => ({ surah, ayah: i + 1 })),
  );
}

export function audioFileName(surah: number, ayah: number): string {
  const pad = (n: number) => String(n).padStart(3, '0');
  return `${pad(surah)}${pad(ayah)}.mp3`;
}
