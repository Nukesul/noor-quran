/**
 * A slip of the finger in a search: "тирпение" is looked for as "терпение". A
 * word is changed only when the texts do not have it, and only to one they do. What was changed is always shown.
 *
 * Pure and import-free, so tests can load it directly.
 */

/** Every word of normalized texts, with how often it is met. */
export function wordsOf(texts: Iterable<string>): Map<string, number> {
  const words = new Map<string, number>();
  for (const text of texts) {
    for (const word of text.split(/[\s|]+/)) {
      if (word) words.set(word, (words.get(word) ?? 0) + 1);
    }
  }
  return words;
}

/** How many slips apart two words are — a letter missed, added, changed, or two swapped. */
export function slips(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let older: number[] = [];
  let old = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(row[j - 1] + 1, old[j] + 1, old[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, older[j - 2] + 1);
      }
      row.push(value);
    }
    if (Math.min(...row) > limit) return limit + 1;
    older = old;
    old = row;
  }
  return old[b.length];
}

/** Shorter words have too many neighbours to guess between. */
const SHORTEST = 5;
const LONG = 8;

function correctWord(
  word: string,
  known: ReadonlyMap<string, number>,
  stem: (word: string) => string,
): string {
  if (word.length < SHORTEST || !/^\p{L}+$/u.test(word) || /[\u0600-\u06ff]/.test(word))
    return word;
  if (known.has(word)) return word;
  const start = stem(word);
  let begun = false;
  for (const other of known.keys()) {
    if (other.startsWith(start)) {
      begun = true;
      break;
    }
  }
  // Something begins like it: then only a long word one slip away (милостиня).
  if (begun && word.length < LONG) return word;
  const limit = word.length >= LONG && !begun ? 2 : 1;
  let best = word;
  let distance = limit + 1;
  let times = 0;
  for (const [other, count] of known) {
    if (other[0] !== word[0] || other.length < SHORTEST - 1) continue;
    const apart = slips(word, other, limit);
    if (apart < distance || (apart === distance && apart <= limit && count > times)) {
      best = other;
      distance = apart;
      times = count;
    }
  }
  return best;
}

/** The query with its slips mended; the same string when there are none. */
export function mend(
  query: string,
  known: ReadonlyMap<string, number>,
  /** How the search itself shortens a word. */
  stem: (word: string) => string,
): string {
  return query
    .split(/\s+/)
    .map((raw) => {
      const word = raw.toLowerCase().replace(/ё/g, 'е');
      const mended = correctWord(word, known, stem);
      return mended === word ? raw : mended;
    })
    .join(' ');
}
