/**
 * How translated text is presented — never what it says.
 *
 * Every function here returns the same characters it was given, cut into
 * pieces, so a screen can style the pieces differently. Joining the pieces
 * gives back the input exactly.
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

/** Words that mark the start of a hadith as the chain of who told whom. */
const NARRATION =
  /(рассказал|рассказыва|сообщил|сообщает|сообщают|передал|переда[её]т|передают|передаётся|передается|сообщается|со слов|narrated|reported|told us)/i;

/** Above this, the chain is folded away by default; below, it is a short lead-in. */
export const LONG_CHAIN = 90;

/**
 * Splits a hadith translation into the chain of narrators and the report.
 *
 * The report starts at the first opening quotation mark, provided what comes
 * before it reads as narration. Otherwise the whole text is the report.
 */
export function splitNarration(text: string): { chain: string; body: string } {
  const index = text.search(/[«“"]/);
  if (index <= 0) return { chain: '', body: text };
  const chain = text.slice(0, index);
  if (!NARRATION.test(chain) || index > text.length * 0.8) return { chain: '', body: text };
  return { chain: chain.trimEnd(), body: text.slice(index) };
}
