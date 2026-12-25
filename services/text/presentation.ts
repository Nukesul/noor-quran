/**
 * How translated text is presented — never what it says.
 *
 * The functions here return the same characters they were given, cut into
 * pieces, so a screen can style the pieces differently. Joining the pieces
 * gives back the input exactly. Only `withoutNumbers` leaves something out,
 * and `spaced` puts a lost space back.
 */

export type SegmentKind = 'plain' | 'note' | 'translit';

export interface Segment {
  text: string;
  kind: SegmentKind;
}

/**
 * Translator additions in (round) or [square] brackets become notes, and a
 * transliteration written between slashes (/А‘узу би-Лляхи/) becomes
 * translit. Nested or unclosed brackets stay plain.
 */
export function annotate(text: string): Segment[] {
  const segments: Segment[] = [];
  const pattern = /(\([^()]{1,200}\)|\[[^[\]]{1,200}\]|\/[^/\n«»“”]{3,400}\/)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) segments.push({ text: text.slice(last, start), kind: 'plain' });
    segments.push({ text: match[0], kind: match[0].startsWith('/') ? 'translit' : 'note' });
    last = start + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), kind: 'plain' });
  return segments;
}

/** The numbers of the translator's footnotes, left out where the footnotes are not shown. */
export const withoutNumbers = (text: string): string =>
  text.includes('[') ? text.replace(/\s?\[\d+\]/g, '') : text;

/** A sentence that ends right where the next begins: «…в начале дня.(Передатчик», «сказал:«О…». */
const RUN_TOGETHER = /([\p{Ll}»”)ﷺ][.!?…,:;]+[»”)]*)(?=[«(]|“[\p{L}(]|‘?\p{Lu})/gu;
const COMMA = /(\p{Ll}),(?=\p{Ll})/gu;

/** The space the source has lost between sentences, put back. */
export const spaced = (text: string): string =>
  text.replace(RUN_TOGETHER, '$1 ').replace(COMMA, '$1, ');
