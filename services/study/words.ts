/**
 * Words of an ayah as the eye and the ear meet them.
 *
 * The Uthmani text puts pause marks (ۚ ۖ ۗ …) and the sajdah sign as separate
 * tokens after a space. They are not words: they stay attached to the word
 * before them, so word N on screen is word N in the recitation timings.
 */

import { joinedSlice } from '../quran/joining';

/** Only marks and Quranic annotation signs: nothing to read aloud. */
function isMarkOnly(token: string): boolean {
  return /^[\p{M}ۖ-ۭ۞۩࣓-ࣿ]+$/u.test(token);
}

export function quranWords(text: string): string[] {
  const words: string[] = [];
  for (const token of text.split(/\s+/)) {
    if (!token) continue;
    if (isMarkOnly(token)) {
      if (words.length > 0) words[words.length - 1] += ` ${token}`;
      continue;
    }
    words.push(token);
  }
  return words;
}

/**
 * Start and end (ms) of each word, from quran-align segments
 * [word_start, word_end, start_ms, end_ms, …] — or null when the segments do
 * not cover exactly these words, so a mismatch never lights the wrong word.
 */
export function alignedTimings(
  words: readonly string[],
  segments: readonly number[],
): [number, number][] | null {
  if (segments.length === 0 || segments.length % 4 !== 0) return null;
  const result: ([number, number] | undefined)[] = new Array(words.length);
  for (let i = 0; i < segments.length; i += 4) {
    const [from, to, start, end] = segments.slice(i, i + 4);
    if (from < 0 || to > words.length || to <= from) return null;
    for (let w = from; w < to; w++) result[w] = [start, end];
  }
  const last = segments[segments.length - 3];
  if (last !== words.length || result.some((item) => item === undefined)) return null;
  return result as [number, number][];
}

/**
 * The first letter of a word with its own marks, in the form it has there: the
 * cue for reciting from memory.
 */
export function firstLetterCue(word: string): string {
  // With the article (ٱل / ال) the first letter would be the same alif for
  // half the words; the cue goes on to the first letter of the word itself.
  const cue = /^[ٱا]\p{M}*ل\p{M}*\P{M}\p{M}*/u.exec(word) ?? /^\P{M}\p{M}*/u.exec(word);
  return joinedSlice(word, 0, cue ? cue[0].length : 1);
}

/**
 * As much help in Cyrillic or Latin: past the article, to the first vowel.
 * "л-ааламиин" → "л-а", " лиллаахи" → " ли".
 */
export function firstSyllableCue(piece: string): string {
  const cue = /^\P{L}*(?:\p{L}{1,3}-)?[^\s\-аоуыэяюиеaeiou]*[аоуыэяюиеaeiou]?/iu.exec(piece);
  return cue ? cue[0] : piece;
}

/** Tanzil's line split into words, only when it has as many words as the Arabic. */
export function wordTranslits(line: string, count: number): string[] | null {
  const parts = line.split(/\s+/).filter(Boolean);
  return parts.length === count ? parts : null;
}
