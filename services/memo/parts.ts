/**
 * Splitting a text into parts to learn one at a time.
 *
 * Text is only cut at spaces and never changed: joining every part with single
 * spaces gives back the words in their order. Arabic prefers to break after a
 * pause mark (waqf) or Arabic punctuation; other scripts after a sentence end
 * or a comma. Either way no part grows past a hard limit, and a tiny last part
 * is folded into the one before it.
 */

/** Arabic letters. */
const ARABIC = /[ء-يٱ-ۓ]/;
/** Quranic pause marks and Arabic punctuation that end a phrase. */
const ARABIC_BREAK = /[ۖ-ۜ،؛؟۔.!]$/;
const LATIN_STRONG_BREAK = /[.!?;:»"]$/;
const LATIN_SOFT_BREAK = /[,—–-]$/;

/**
 * Whether most of the letters are Arabic. Only letters are counted: a fully
 * vowelled ayah has about as many marks as letters, and with the marks counted
 * nearly a third of the Quran passed for a foreign text.
 */
export function isArabicText(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  return letters.filter((letter) => ARABIC.test(letter)).length > letters.length / 2;
}

/**
 * What was copied, as the fields of an own text. A dua is often sent with its
 * meaning under it: the lines in Arabic are to be learned, the others explain
 * them. A text in one language stays as it is.
 */
export function pasted(copied: string): { text: string; translation: string } {
  const lines = copied
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const arabic = lines.filter(isArabicText);
  const others = lines.filter((line) => !isArabicText(line));
  return arabic.length > 0 && others.length > 0
    ? { text: arabic.join('\n'), translation: others.join('\n') }
    : { text: copied.trim(), translation: '' };
}

const NAME_WORDS = 4;

/**
 * A name for a text left without one: its first words. Those of the meaning, if
 * the text is Arabic and has one, so that the person knows it in the list.
 */
export function nameOf(text: string, translation: string): string {
  const said = (isArabicText(text) && translation.trim()) || text.trim();
  const words = said.split(/\s+/);
  if (words.length <= NAME_WORDS) return words.join(' ');
  return `${words
    .slice(0, NAME_WORDS)
    .join(' ')
    .replace(/[^\p{L}\p{M}\p{N}]+$/u, '')}…`;
}

/** Words, keeping a standalone pause mark with the word before it. */
export function tokenize(text: string): string[] {
  const words: string[] = [];
  for (const token of text.split(/\s+/)) {
    if (!token) continue;
    if (words.length > 0 && !/[\p{L}\p{N}]/u.test(token)) {
      words[words.length - 1] = `${words[words.length - 1]} ${token}`;
    } else {
      words.push(token);
    }
  }
  return words;
}

/** Parts of a text as lists of words. A short text is a single part. */
export function splitIntoParts(text: string): string[][] {
  const words = tokenize(text);
  const arabic = isArabicText(text);
  const [minPart, maxPart] = arabic ? [3, 7] : [5, 12];

  if (words.length <= maxPart) return words.length ? [words] : [];

  const parts: string[][] = [];
  let current: string[] = [];

  for (const word of words) {
    current.push(word);
    const strong = arabic ? ARABIC_BREAK.test(word) : LATIN_STRONG_BREAK.test(word);
    // Never leave a short connecting word ("и,", "a,") hanging at the end.
    const soft =
      !arabic && LATIN_SOFT_BREAK.test(word) && word.replace(/[^\p{L}]/gu, '').length > 2;

    if (
      current.length >= maxPart ||
      (strong && current.length >= minPart) ||
      (soft && current.length >= minPart + 2)
    ) {
      parts.push(current);
      current = [];
    }
  }
  if (current.length) parts.push(current);

  // A one- or two-word tail is not worth its own round.
  if (parts.length > 1 && parts[parts.length - 1].length < 3) {
    const tail = parts.pop() as string[];
    parts[parts.length - 1] = [...parts[parts.length - 1], ...tail];
  }
  return parts;
}

/** A part, and which of the source segments (ayahs) it comes from. */
export interface SegmentPart {
  words: string[];
  segments: number[];
}

/**
 * Parts that respect segment boundaries — ayah boundaries for the Quran.
 *
 * A part never mixes the end of one ayah with the start of the next unless
 * both are whole: short neighbouring ayahs are grouped (up to the usual part
 * size), and a long ayah is split within itself.
 */
export function partsFromSegments(segments: readonly string[]): SegmentPart[] {
  const arabic = segments.some((segment) => isArabicText(segment));
  const limit = arabic ? 7 : 12;
  const parts: SegmentPart[] = [];
  let group: SegmentPart | null = null;

  segments.forEach((segment, index) => {
    const words = tokenize(segment);
    if (words.length > limit) {
      if (group) parts.push(group);
      group = null;
      for (const piece of splitIntoParts(segment)) parts.push({ words: piece, segments: [index] });
      return;
    }
    if (group && group.words.length + words.length <= limit) {
      group.words.push(...words);
      group.segments.push(index);
    } else {
      if (group) parts.push(group);
      group = { words: [...words], segments: [index] };
    }
  });
  if (group) parts.push(group);
  return parts;
}
