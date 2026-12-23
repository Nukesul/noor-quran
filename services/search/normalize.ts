/**
 * Text normalization for search. Used on both the query and the text, so the
 * two meet in the middle; nothing normalized here is ever shown.
 */

/** Arabic diacritics, Quranic marks and tatweel. */
const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

export function normalizeArabic(text: string): string {
  return text
    .replace(ARABIC_MARKS, '')
    .replace(/[آأإٱ]/g, 'ا') // آ أ إ ٱ → ا
    .replace(/ى/g, 'ي') // ى → ي
    .replace(/ة/g, 'ه') // ة → ه
    .replace(/ؤ/g, 'و') // ؤ → و
    .replace(/ئ/g, 'ي'); // ئ → ي
}

/** Lower case, ё → е, Arabic folded, punctuation to spaces, spaces collapsed. */
export function normalize(text: string): string {
  return ` ${normalizeArabic(text)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `;
}

const ARABIC = /[ء-ي]/;

/**
 * A query word as something to match.
 *
 * - "=слово": that exact word only.
 * - Arabic: anywhere inside a word, since Arabic glues on prefixes (و، ف، ب، ال).
 * - Other words: the start of a word; long words are cut to a stem first, so
 *   "терпение" also finds "терпения" and "терпеливых".
 */
export interface Term {
  value: string;
  mode: 'exact' | 'prefix' | 'contains';
}

export function toTerm(raw: string): Term | null {
  const exact = raw.startsWith('=');
  const word = normalize(exact ? raw.slice(1) : raw).trim();
  if (!word) return null;
  if (exact) return { value: word, mode: 'exact' };
  if (ARABIC.test(word)) return { value: word, mode: 'contains' };
  // Russian words change their endings a lot (терпение, терпеливых, терпят),
  // so a long word keeps only about its first 60%.
  const stem = word.length >= 6 ? word.slice(0, Math.max(4, Math.round(word.length * 0.62))) : word;
  return { value: stem, mode: 'prefix' };
}

/**
 * A topic's word, which is written as the stem already: cut once more,
 * "родител" would become "роди" and find "родился".
 */
export function stemTerm(raw: string): Term | null {
  const term = toTerm(raw);
  if (!term || term.mode !== 'prefix') return term;
  return { value: normalize(raw).trim(), mode: 'prefix' };
}

/** Terms from what was typed; single letters are ignored as noise. */
export function parseQuery(query: string): Term[] {
  return query
    .split(/\s+/)
    .filter((word) => word.replace(/^=/, '').length >= 2)
    .map(toTerm)
    .filter((term): term is Term => term !== null);
}

/** Whether normalized text (with its padding spaces) contains the term. */
export function matches(normalizedText: string, term: Term): boolean {
  switch (term.mode) {
    case 'exact':
      return normalizedText.includes(` ${term.value} `);
    case 'prefix':
      return normalizedText.includes(` ${term.value}`);
    case 'contains':
      return normalizedText.includes(term.value);
  }
}
