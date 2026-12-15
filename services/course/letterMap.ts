import type { Lesson } from './content';
import type { Progress } from './engine';

export type LetterState = 'known' | 'next' | 'new';

export interface LetterCell {
  char: string;
  state: LetterState;
  /** Missed in a lesson and not answered right since. */
  weak: boolean;
}

/** The 28 letters as the learner stands with them: known, in the next lesson, or not yet met. */
export function letterMap(
  progress: Progress,
  lessons: readonly Lesson[],
  letters: readonly string[],
): LetterCell[] {
  const known = new Set<string>();
  for (const lesson of lessons) {
    if (lesson.kind === 'letters' && progress.done.includes(lesson.id))
      lesson.letters.forEach((letter) => known.add(letter));
  }
  const next = lessons.find((lesson) => !progress.done.includes(lesson.id));
  const upcoming = new Set(next?.kind === 'letters' ? next.letters : []);
  const weak = new Set(
    progress.weak.filter((key) => key.startsWith('letter:')).map((key) => key.slice(7)),
  );
  return letters.map((char) => ({
    char,
    state: known.has(char) ? 'known' : upcoming.has(char) ? 'next' : 'new',
    weak: weak.has(char),
  }));
}

/** Finished lessons of each unit, for the unit headings. */
export function unitProgress(
  progress: Progress,
  lessons: readonly Lesson[],
  unitCount: number,
): { done: number; total: number }[] {
  const units = Array.from({ length: unitCount }, () => ({ done: 0, total: 0 }));
  for (const lesson of lessons) {
    const unit = units[lesson.unit];
    if (!unit) continue;
    unit.total += 1;
    if (progress.done.includes(lesson.id)) unit.done += 1;
  }
  return units;
}
