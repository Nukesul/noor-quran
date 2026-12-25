/**
 * The places an answer stands on, read from its own words: (2:255) is an ayah,
 * (Бухари, 8) a hadith. What is said and what is opened cannot part ways.
 *
 * Pure and import-free, so tests can load it directly.
 */
export interface AyahRef {
  surah: number;
  ayah: number;
}
export interface HadithRef {
  collection: 'bukhari' | 'muslim' | 'abudawud';
  /** The book it stands in: where the reader opens. */
  book: number;
  number: number;
}

/** The books of the hadiths the answers name, by number. A test keeps the list whole. */
const BOOKS: Record<HadithRef['collection'], Record<number, number>> = {
  bukhari: {
    1: 1,
    3: 1,
    8: 2,
    12: 2,
    50: 2,
    80: 3,
    142: 4,
    242: 4,
    247: 4,
    248: 5,
    335: 7,
    349: 8,
    386: 8,
    401: 8,
    440: 8,
    510: 8,
    527: 9,
    579: 9,
    597: 9,
    611: 10,
    614: 10,
    636: 10,
    727: 10,
    756: 10,
    780: 10,
    812: 10,
    843: 10,
    900: 11,
    934: 11,
    952: 13,
    953: 13,
    963: 13,
    968: 13,
    1032: 15,
    1081: 18,
    1107: 18,
    1117: 18,
    1145: 19,
    1162: 19,
    1278: 23,
    1294: 23,
    1303: 23,
    1315: 23,
    1333: 23,
    1338: 23,
    1388: 23,
    1397: 24,
    1423: 24,
    1503: 24,
    1717: 25,
    1852: 28,
    1862: 28,
    1907: 30,
    1923: 30,
    1926: 30,
    1927: 30,
    1933: 30,
    1938: 30,
    1950: 30,
    1951: 30,
    1957: 30,
    1960: 30,
    1975: 30,
    1985: 30,
    1990: 30,
    2009: 31,
    2017: 32,
    2026: 33,
    2072: 34,
    2101: 34,
    2226: 34,
    2236: 34,
    2237: 34,
    2322: 41,
    2363: 42,
    2387: 43,
    2427: 45,
    2528: 49,
    2559: 49,
    2645: 52,
    2697: 53,
    2736: 54,
    2937: 56,
    3276: 59,
    3318: 59,
    3364: 60,
    3370: 60,
    3448: 60,
    3449: 60,
    3559: 61,
    3851: 63,
    4987: 66,
    5013: 66,
    5017: 66,
    5027: 66,
    5065: 67,
    5136: 67,
    5204: 67,
    5209: 67,
    5233: 67,
    5273: 68,
    5364: 69,
    5376: 70,
    5458: 70,
    5472: 71,
    5475: 72,
    5504: 72,
    5519: 72,
    5520: 72,
    5527: 72,
    5530: 72,
    5558: 73,
    5565: 73,
    5615: 74,
    5678: 76,
    5740: 76,
    5743: 76,
    5754: 76,
    5757: 76,
    5864: 77,
    5885: 77,
    5889: 77,
    5892: 77,
    5899: 77,
    5931: 77,
    5933: 77,
    5934: 77,
    5937: 77,
    5950: 77,
    5997: 78,
    6005: 78,
    6014: 78,
    6018: 78,
    6104: 78,
    6190: 78,
    6203: 78,
    6224: 78,
    6231: 79,
    6306: 80,
    6312: 80,
    6464: 81,
    6502: 81,
    6954: 90,
    6985: 91,
    7131: 92,
  },
  muslim: {
    340: 1,
    553: 2,
    599: 2,
    639: 2,
    1388: 5,
    1652: 6,
    1694: 6,
    1883: 6,
    1929: 6,
    2245: 11,
    2260: 11,
    6774: 46,
    7285: 54,
    7495: 55,
  },
  abudawud: {
    311: 1,
    337: 1,
    832: 2,
    864: 2,
    921: 2,
    1052: 2,
    1079: 2,
    1536: 8,
    2149: 12,
    2355: 14,
    2356: 14,
    2364: 14,
    2365: 14,
    2425: 14,
    2433: 14,
    2436: 14,
    2606: 15,
    2808: 16,
    2838: 16,
    3207: 21,
    3237: 21,
    3333: 23,
    3674: 27,
    3680: 27,
    3774: 28,
    3899: 29,
    4938: 43,
    5040: 43,
    5082: 43,
  },
};

export function hadithRef(collection: HadithRef['collection'], number: number): HadithRef | null {
  const book = BOOKS[collection][number];
  return book === undefined ? null : { collection, book, number };
}

const PLACE =
  /\((?:(\d{1,3}):(\d{1,3})|(Бухари|Bukhari|Муслим|Muslim|Абу Дауд|Abu Dawud), (\d+))\)/;
const COLLECTION: Record<string, HadithRef['collection']> = {
  Бухари: 'bukhari',
  Bukhari: 'bukhari',
  Муслим: 'muslim',
  Muslim: 'muslim',
  'Абу Дауд': 'abudawud',
  'Abu Dawud': 'abudawud',
};

export interface Token {
  /** A word with its punctuation; a place in brackets is one word. */
  text: string;
  ayah?: AyahRef;
  hadith?: HadithRef;
}

/** The words of an answer, in order, with the places among them. */
export function tokensOf(text: string): Token[] {
  // The gaps inside "(Абу Дауд, 8)" are not between words.
  return text.split(/ (?!\d+\)|(?:Дауд|Dawud), \d+\))/).map((word) => {
    const place = PLACE.exec(word);
    if (!place) return { text: word };
    if (place[1]) return { text: word, ayah: { surah: Number(place[1]), ayah: Number(place[2]) } };
    const hadith = hadithRef(COLLECTION[place[3]], Number(place[4]));
    return hadith ? { text: word, hadith } : { text: word };
  });
}

/** Every ayah an answer names, each once. */
export function ayahsIn(text: string): AyahRef[] {
  const all = tokensOf(text).flatMap(({ ayah }) => (ayah ? [ayah] : []));
  return all.filter(
    (one, at) =>
      all.findIndex((other) => other.surah === one.surah && other.ayah === one.ayah) === at,
  );
}

/** Every hadith an answer names. */
export const hadithsIn = (text: string): HadithRef[] =>
  tokensOf(text).flatMap(({ hadith }) => (hadith ? [hadith] : []));
