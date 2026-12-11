/**
 * Finding example words for the course in the source text.
 *
 * Self-contained (type-only imports) so node:test can load it directly.
 */
import type { MarkId, RuleId } from './content';

export interface CourseAyah {
  surah: number;
  ayah: number;
  text: string;
  words: string[];
  timings: [number, number][] | null;
  spans: { rule: string; start: number; end: number }[];
}

export interface CourseData {
  basmala: { text: string; words: string[]; timings: [number, number][] | null };
  ayahs: CourseAyah[];
}

export interface WordRef {
  surah: number;
  ayah: number;
  /** Word index in the ayah. */
  index: number;
  word: string;
}

const MARK_CHARS: Record<MarkId, string> = {
  fatha: 'َ',
  kasra: 'ِ',
  damma: 'ُ',
  sukun: 'ْ',
  shadda: 'ّ',
  fathatan: 'ً',
  kasratan: 'ٍ',
  dammatan: 'ٌ',
  smallAlif: 'ٰ',
  maddah: 'ٓ',
};

/** Every way alif is written in the text, read as alif. */
const ALIF_FORMS = new Set(['ا', 'أ', 'إ', 'آ', 'ٱ']);

/** The letters of a word, without marks; alif forms become ا. */
export function baseLetters(word: string): string[] {
  const letters: string[] = [];
  for (const char of word) {
    if (/\p{M}/u.test(char) || !/\p{L}/u.test(char)) continue;
    letters.push(ALIF_FORMS.has(char) ? 'ا' : char);
  }
  return letters;
}

function eachWord(data: CourseData): WordRef[] {
  return data.ayahs.flatMap((ayah) =>
    ayah.words.map((word, index) => ({ surah: ayah.surah, ayah: ayah.ayah, index, word })),
  );
}

/** Distinct words (by spelling) — the same word twice is no extra example. */
function distinct(refs: WordRef[]): WordRef[] {
  const seen = new Set<string>();
  return refs.filter((ref) => (seen.has(ref.word) ? false : (seen.add(ref.word), true)));
}

export function wordsWithLetter(data: CourseData, letter: string, options: { first?: boolean } = {}): WordRef[] {
  return distinct(
    eachWord(data).filter((ref) => {
      const letters = baseLetters(ref.word);
      return options.first ? letters[0] === letter : letters.includes(letter);
    }),
  );
}

export function wordsWithMark(data: CourseData, mark: MarkId): WordRef[] {
  const char = MARK_CHARS[mark];
  return distinct(eachWord(data).filter((ref) => ref.word.includes(char)));
}

/** Start and end (in the ayah text) of each word. */
export function wordRanges(words: readonly string[]): [number, number][] {
  const ranges: [number, number][] = [];
  let at = 0;
  for (const word of words) {
    ranges.push([at, at + word.length]);
    at += word.length + 1;
  }
  return ranges;
}

/** Words of an ayah that a span touches. */
export function wordsOfSpan(ayah: CourseAyah, span: { start: number; end: number }): number[] {
  return wordRanges(ayah.words)
    .map(([start, end], index) => (span.start < end && span.end > start ? index : -1))
    .filter((index) => index >= 0);
}

/** Words where a rule starts — the place to tap. */
export function wordsWithRule(data: CourseData, rule: RuleId): WordRef[] {
  const refs: WordRef[] = [];
  for (const ayah of data.ayahs) {
    for (const span of ayah.spans) {
      if (span.rule !== rule) continue;
      const index = wordsOfSpan(ayah, span)[0];
      if (index !== undefined) refs.push({ surah: ayah.surah, ayah: ayah.ayah, index, word: ayah.words[index] });
    }
  }
  return distinct(refs);
}

export function markChar(mark: MarkId): string {
  return MARK_CHARS[mark];
}
