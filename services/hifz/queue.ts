import type { HifzProgressMap } from './hifzStorage';
import { isDue } from './schedule';

/** How many never-learned ayahs one session adds after the reviews. */
export const NEW_PER_SESSION = 3;

/** Canonical ayah id, e.g. "113:1". */
export function verseId(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}

/** Ayahs of the surah that have been learned and are due today, oldest first. */
export function dueIds(
  progress: HifzProgressMap,
  surahNumber: number,
  versesCount: number,
  today: number,
): string[] {
  const due: string[] = [];

  for (let ayah = 1; ayah <= versesCount; ayah++) {
    const id = verseId(surahNumber, ayah);
    const entry = progress[id];
    if (entry && isDue(entry, today)) due.push(id);
  }

  // Overdue first; ties keep surah order, which Array.prototype.sort guarantees.
  return due.sort((a, b) => (progress[a]?.dueDay ?? 0) - (progress[b]?.dueDay ?? 0));
}

/** Ayahs of the surah never learned, in reading order. */
export function newIds(
  progress: HifzProgressMap,
  surahNumber: number,
  versesCount: number,
): string[] {
  const fresh: string[] = [];

  for (let ayah = 1; ayah <= versesCount; ayah++) {
    const id = verseId(surahNumber, ayah);
    if (!progress[id]) fresh.push(id);
  }

  return fresh;
}

/** Reviews first — they are what the schedule protects — then a few new ayahs. */
export function buildQueue(
  progress: HifzProgressMap,
  surahNumber: number,
  versesCount: number,
  today: number,
): string[] {
  return [
    ...dueIds(progress, surahNumber, versesCount, today),
    ...newIds(progress, surahNumber, versesCount).slice(0, NEW_PER_SESSION),
  ];
}
