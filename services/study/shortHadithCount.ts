/** Hadiths up to this many Arabic words can be learned; longer ones are read. */
export const SHORT_HADITH_WORDS = 40;

/** Words separated by spaces; a mark like "،" alone is not a word. */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}]/u.test(word)).length;
}
