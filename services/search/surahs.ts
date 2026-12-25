/**
 * Finding a surah by what people type: its number, its name in Cyrillic or
 * Latin letters (with or without the article, with any hyphens), or its
 * Arabic name. Works on the bundled surah list, so it needs no download.
 *
 * Pure and import-free, so tests can load it directly.
 */

export interface SurahNames {
  number: number;
  /** Every name to match: Cyrillic, Latin, Arabic, meaning. */
  names: string[];
}

// The article at the start of a name, in either alphabet:
// Аль-, Ан-, Ат-, Аш-…  /  Al-, An-, At-, Ash-, Adh-…
const ARTICLE = /^(аль|а[нтсшзрдл]|al|a[ntsrdzl]h?)[\s-]+/;
const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Lower case, no article, letters only: "Аль-Фатиха" → "фатиха". */
export function foldName(text: string): string {
  const arabic = text
    .replace(ARABIC_MARKS, '')
    .replace(/[آأإٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
  return (
    arabic
      .toLowerCase()
      .replace(/ё/g, 'е')
      .trim()
      .replace(ARTICLE, '')
      .replace(/^ال/, '')
      // Left out as often as not: «мулк» is Аль-Мульк.
      .replace(/[ьъ]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '')
  );
}

/**
 * A name as it sounds: everyone writes the Arabic ones their own way — "Ясин"
 * and "Йа Син", "Ихлас" and "Ихляс", "Каусар" and "Кавсар", "Yaseen".
 */
function soundOf(folded: string): string {
  return folded
    .replace(/^я/, 'йа')
    .replace(/([аеиоуыэ])я/g, '$1йа')
    .replace(/я/g, 'а')
    .replace(/ю/g, 'у')
    .replace(/ы/g, 'и')
    .replace(/э/g, 'е')
    .replace(/о/g, 'а')
    .replace(/ү/g, 'у')
    .replace(/ө/g, 'а')
    .replace(/ау/g, 'ав')
    .replace(/дж/g, 'ж')
    .replace(/кх|къ/g, 'к')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/q/g, 'k')
    .replace(/h$/, '')
    .replace(/(.)\1+/g, '$1');
}

/**
 * Surahs matching the query, best first: the number itself, then names that
 * start with what was typed, then names that contain it (3+ letters).
 */
export function findSurahs(query: string, surahs: readonly SurahNames[], limit = 6): number[] {
  const raw = query.trim();
  if (/^\d{1,3}$/.test(raw)) {
    const number = Number(raw);
    return number >= 1 && number <= 114 ? [number] : [];
  }
  const folded = foldName(raw);
  if (folded.length < 2) return [];

  const starts: number[] = [];
  const contains: number[] = [];
  for (const surah of surahs) {
    const names = surah.names.map(foldName);
    if (names.some((name) => name.startsWith(folded))) starts.push(surah.number);
    else if (folded.length >= 3 && names.some((name) => name.includes(folded)))
      contains.push(surah.number);
  }
  const exact = [...starts, ...contains];
  if (exact.length > 0 || folded.length < 3) return exact.slice(0, limit);

  const sound = soundOf(folded);
  const sounds = surahs.map(({ number, names }) => ({
    number,
    names: names.map((name) => soundOf(foldName(name))),
  }));
  const alike = (test: (name: string) => boolean) =>
    sounds.filter(({ names }) => names.some(test)).map(({ number }) => number);
  const same = alike((name) => name === sound);
  if (same.length > 0) return same.slice(0, limit);
  return alike((name) => name.length > 0 && name.startsWith(sound)).slice(0, limit);
}
