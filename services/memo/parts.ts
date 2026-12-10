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

export function isArabicText(text: string): boolean {
  const letters = text.replace(/\s/g, '');
  if (!letters) return false;
  const arabic = [...letters].filter((char) => ARABIC.test(char)).length;
  return arabic / letters.length > 0.5;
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

export type ChainStep = { kind: 'learn'; part: number } | { kind: 'join'; upTo: number };

/**
 * The classic way to learn a long text: learn a part, then recite everything
 * so far joined together, then the next part.
 *
 *   learn 1 · learn 2 · join 1–2 · learn 3 · join 1–3 · …
 *
 * The last join is the whole text. A one-part text is a single learn step.
 */
export function chainSteps(partCount: number): ChainStep[] {
  const steps: ChainStep[] = [];
  for (let part = 0; part < partCount; part++) {
    steps.push({ kind: 'learn', part });
    if (part >= 1) steps.push({ kind: 'join', upTo: part });
  }
  return steps;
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
