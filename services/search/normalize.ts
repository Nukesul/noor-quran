/**
 * Text normalization for search. Used on both the query and the text, so the
 * two meet in the middle; nothing normalized here is ever shown.
 */

/** Arabic diacritics, Quranic marks and tatweel. */
const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

export function normalizeArabic(text: string): string {
  // Thousands of hadiths are in Russian or English: nothing here is about them.
  if (!/[\u0600-\u06ff]/.test(text)) return text;
  return text
    .replace(ARABIC_MARKS, '')
    .replace(/[آأإٱ]/g, 'ا') // آ أ إ ٱ → ا
    .replace(/ى/g, 'ي') // ى → ي
    .replace(/ة/g, 'ه') // ة → ه
    .replace(/ؤ/g, 'و') // ؤ → و
    .replace(/ئ/g, 'ي'); // ئ → ي
}

/**
 * Neither a letter nor a digit of the scripts written here: Latin, Cyrillic,
 * Arabic. `\p{L}` has those of all the world, and is three times slower on a
 * phone; there are twenty thousand texts to go through.
 */
const BETWEEN =
  /[^a-z0-9\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u02c1\u0400-\u0481\u048a-\u052f\u0620-\u064a\u0660-\u0669\u0671-\u06d3\u06d5\u06f0-\u06f9\u1e00-\u1eff\ufdf0-\ufdfc]+/g;

/** Lower case, ё → е, Arabic folded, punctuation to spaces, spaces collapsed. */
export function normalize(text: string): string {
  return ` ${normalizeArabic(text).toLowerCase().replace(/ё/g, 'е').replace(BETWEEN, ' ').trim()} `;
}

const DAMMA = '\u064f';
const KASRA = '\u0650';
const SUKUN = '\u0652';
/** How the Quran writes a hamza on the line. */
const ON_LINE = '\u0640\u0654';

/** A hamza the Quran writes on the line itself; elsewhere the vowels around it choose its letter. */
function onItsSeat(_: string, letter: string, marks: string, own: string, alif: string): string {
  const yeh = letter === '\u064a' || letter === '\u0649';
  const high = own.includes(KASRA) || (marks.includes(KASRA) && !alif);
  if (yeh || high) return `${letter}${marks}\u064a${alif}`; // شيئا, سيئات, الصابئين
  if (own.includes(DAMMA) || (own.includes(SUKUN) && marks.includes(DAMMA)))
    return `${letter}${marks}\u0648${alif}`; // مسؤولا
  return `${letter}${marks}\u0627`; // يسألونك, بآياتنا
}

/**
 * The Quran keeps its own old spelling. Where it differs in letters from the
 * one people type, it is brought to theirs: ٱلصَّلَوٰة to الصلاة, ٱلْقُرْءَان to القرآن,
 * يَسْـَٔلُونَك to يسألونك.
 */
export function everydayArabic(text: string): string {
  const letters = text
    .replace(/\u0648\u0670/g, '\u0627') // و with a small alif
    .replace(/\u0649\u0670(?=\p{M}*\p{L})/gu, '\u0627') // ى with one, inside a word
    .replace(/\u0649\u0670/g, '\u0649') // and at its end
    .replace(/\u06e7|\u06e6(?=\p{M}*\p{L})/gu, '\u064a') // the small ي
    .replace(/\u0621\u064e?\u0627/g, '\u0627') // ء before an alif
    .replace(/(\u0671\u0644)(?=\u0651?\u064e?\u0651?\u064a\u0652?\u0644)/g, '$1\u0644'); // ٱلَّيْل has one ل less
  // The slowest of the rules, and few ayahs have anything for it.
  return letters.includes(ON_LINE)
    ? letters.replace(/(\p{L})(\p{M}*)\u0640\u0654(\p{M}*)(\u0627?)/gu, onItsSeat)
    : letters;
}

/** "To" joins the article (للملائكة): apart from it, the word is met as it is typed, الملائكة. */
const apart = (word: string): string =>
  word.replace(/^([\u0648\u0641]?)\u0644\u0644(.+)$/, (_, and: string, rest: string) =>
    rest === '\u0647' ? `${and}\u0644\u0627\u0644\u0644\u0647` : `${and}\u0644\u0627\u0644${rest}`,
  );

/**
 * An ayah for finding by Arabic words. The small alif and the small و are
 * written out in some words and left out in others (ٱلْكِتَٰب is الكتاب, ٱلرَّحْمَٰن is
 * الرحمن), so a word that has one stands here in both spellings.
 */
export function normalizeAyah(text: string): string {
  const everyday = everydayArabic(text);
  const bare = normalize(everyday).trim().split(' ');
  const full = normalize(
    everyday.replace(/\u0670/g, '\u0627').replace(/\u06e5(?=\p{M}*\p{L})/gu, '\u0648'),
  )
    .trim()
    .split(' ');
  const words = [...full, ...bare.filter((word, i) => word !== full[i])];
  const others = words.map(apart).filter((word, i) => word !== words[i]);
  return ` ${[...words, ...others].join(' ')} `;
}

const ARABIC = /[ء-ي]/;

export const hasArabic = (text: string): boolean => ARABIC.test(text);

/**
 * A query word as something to match.
 *
 * - "=слово": that exact word only.
 * - Arabic: anywhere inside a word, since Arabic glues on prefixes (و، ف، ب، ال).
 * - Other words: the start of a word; long words are cut to a stem first, so
 *   "терпение" also finds "терпения" and "терпеливых".
 * - "near": the start of a word with at most `tail` letters after it, for short
 *   words that begin many others: "ад" is also "ада", but not "адам".
 */
export interface Term {
  value: string;
  mode: 'exact' | 'prefix' | 'contains' | 'near';
  tail?: number;
}

export function toTerm(raw: string): Term | null {
  const exact = raw.startsWith('=');
  const word = normalize(exact ? raw.slice(1) : raw).trim();
  if (!word) return null;
  if (exact) return { value: word, mode: 'exact' };
  if (hasArabic(word)) return { value: word, mode: 'contains' };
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
    case 'near': {
      const start = ` ${term.value}`;
      for (let at = normalizedText.indexOf(start); at >= 0;) {
        const end = normalizedText.indexOf(' ', at + 1);
        if (end - at - start.length <= (term.tail ?? 0)) return true;
        at = normalizedText.indexOf(start, at + 1);
      }
      return false;
    }
  }
}
