import type { HadithEntry, QuranEntry } from './corpus';
import { matches, normalize, type Term } from './normalize';

/**
 * 'all': every word must be there — a typed search.
 * 'any': any of them, more matches ranked higher — a topic.
 */
export type MatchMode = 'all' | 'any';

function score(search: string, terms: Term[], mode: MatchMode): number {
  let hits = 0;
  for (const term of terms) {
    if (matches(search, term)) hits += 1;
    else if (mode === 'all') return 0;
  }
  return hits;
}

function rank<T extends { search: string }>(
  entries: readonly T[],
  terms: Term[],
  mode: MatchMode,
  limit: number,
): { total: number; items: T[] } {
  if (terms.length === 0) return { total: 0, items: [] };
  const scored: { entry: T; score: number; index: number }[] = [];
  entries.forEach((entry, index) => {
    const value = score(entry.search, terms, mode);
    if (value > 0) scored.push({ entry, score: value, index });
  });
  // More matched words first; otherwise keep the book's own order.
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return { total: scored.length, items: scored.slice(0, limit).map((item) => item.entry) };
}

export function searchQuran(
  entries: readonly QuranEntry[],
  terms: Term[],
  mode: MatchMode,
  limit = 60,
) {
  return rank(entries, terms, mode, limit);
}

export function searchHadith(
  entries: readonly HadithEntry[],
  terms: Term[],
  mode: MatchMode,
  limit = 60,
) {
  return rank(entries, terms, mode, limit);
}

/**
 * Splits text into pieces, marking the words a term matches, for highlighting.
 * `plain` makes a word what the terms were matched against.
 */
export function highlight(
  text: string,
  terms: Term[],
  plain: (word: string) => string = normalize,
): { text: string; hit: boolean }[] {
  return text.split(/(\s+)/).map((piece) => {
    if (!piece.trim()) return { text: piece, hit: false };
    const word = plain(piece);
    return { text: piece, hit: terms.some((term) => matches(word, term)) };
  });
}
