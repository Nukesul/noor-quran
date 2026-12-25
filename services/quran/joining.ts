/**
 * Cutting an Arabic word without breaking it.
 *
 * Android shapes every piece of a text that has a style of its own separately,
 * even when only the colour differs. At a cut the letters fell back to the forms
 * they have alone: جَنَّةٍ with a coloured ج was drawn as ج and نَّةٍ, which is not how
 * the word is written. A joiner (U+200D, unseen) on both sides of the cut gives
 * each letter the form it has inside the word.
 */
const JOINER = '\u200d';

const ALIFS = 'اأإآٱ';
/** These join only the letter before them. */
const JOINED_BEHIND = new Set(`${ALIFS}دذرزوؤة`);
/** These join nothing: hamza, and the small waw and yeh written after a word. */
const APART = new Set('ء\u06e5\u06e6');

const isMark = (char: string | undefined) => char !== undefined && /\p{M}/u.test(char);
const joinsBehind = (char: string | undefined) =>
  char !== undefined && /\p{L}/u.test(char) && !APART.has(char);
const joinsAhead = (char: string | undefined) => joinsBehind(char) && !JOINED_BEHIND.has(char!);

/** The letter that stands before a place in the text, past its marks. */
function letterBefore(text: string, at: number): number {
  let index = at - 1;
  while (index > 0 && isMark(text[index])) index--;
  return index;
}

/** Do the letters on both sides of this place join? */
function joinsAt(text: string, at: number): boolean {
  if (at <= 0 || at >= text.length) return false;
  let next = at;
  while (isMark(text[next])) next++;
  return joinsAhead(text[letterBefore(text, at)]) && joinsBehind(text[next]);
}

/** لا is one sign: half of it cannot be drawn. */
function splitsLamAlif(text: string, at: number): boolean {
  return (
    at > 0 && at < text.length && ALIFS.includes(text[at]) && text[letterBefore(text, at)] === 'ل'
  );
}

/** A part of the text, in the form its letters have there. */
export function joinedSlice(text: string, start: number, end: number): string {
  return (
    (joinsAt(text, start) ? JOINER : '') +
    text.slice(start, end) +
    (joinsAt(text, end) ? JOINER : '')
  );
}

export interface ColorRange {
  start: number;
  end: number;
  color: string;
}

/** Whole letters with all their marks, and never half of لا. */
function wholeLetters(text: string, range: ColorRange): ColorRange {
  let { start, end } = range;
  while (start > 0 && isMark(text[start])) start--;
  while (isMark(text[end])) end++;
  if (splitsLamAlif(text, start)) start = letterBefore(text, start);
  if (splitsLamAlif(text, end)) {
    end++;
    while (isMark(text[end])) end++;
  }
  return { ...range, start, end };
}

/** The text in pieces of one colour each; where ranges overlap, the first one wins. */
export function colorPieces(
  text: string,
  ranges: readonly ColorRange[],
): { text: string; color?: string }[] {
  const pieces: { text: string; color?: string }[] = [];
  let at = 0;
  const cutTo = (end: number, color?: string) => {
    if (end <= at) return;
    pieces.push({ text: joinedSlice(text, at, end), color });
    at = end;
  };
  const whole = ranges.map((range) => wholeLetters(text, range));
  for (const range of whole.sort((a, b) => a.start - b.start)) {
    cutTo(range.start);
    cutTo(range.end, range.color);
  }
  cutTo(text.length);
  return pieces;
}
