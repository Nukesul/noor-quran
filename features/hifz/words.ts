/**
 * Word handling for the Recall step.
 *
 * The Arabic is only ever split for display; no character is changed. Joining
 * the pieces back with the spaces they were split on gives the original text.
 */

/** Arabic letters. A token with none of these is a pause or recitation mark. */
const ARABIC_LETTER = /[ء-يٱ-ۓ]/;

/**
 * Splits an ayah into words.
 *
 * Some editions write waqf signs as their own space-separated token. Hiding one
 * of those alone would hide nothing readable, so a mark-only token stays
 * attached to the word before it.
 */
export function splitWords(arabic: string): string[] {
  const words: string[] = [];

  for (const token of arabic.split(' ')) {
    if (token === '') continue;

    const previous = words.length - 1;
    if (previous >= 0 && !ARABIC_LETTER.test(token)) {
      words[previous] = `${words[previous]} ${token}`;
    } else {
      words.push(token);
    }
  }

  return words;
}

/**
 * Which words are hidden in Recall.
 *
 * The first word stays as a cue — starting is where most people stall — and the
 * rest are hidden. A one-word ayah has nothing to spare, so it is hidden whole;
 * otherwise there would be nothing to recall.
 */
export function wordsToHide(wordCount: number): number[] {
  if (wordCount <= 1) return wordCount === 1 ? [0] : [];

  return Array.from({ length: wordCount - 1 }, (_, index) => index + 1);
}
