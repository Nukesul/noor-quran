/**
 * The bundled Quran, made ready for finding: both bundled translations and the
 * Arabic of every ayah, normalized. Built once, on the phone; nothing here is
 * ever shown — an answer shows the ayah itself, from the same bundle.
 */
import { SURAH_INDEX } from '../../constants/surahIndex';
import { bundledSurahText } from '../../data/quran';
import { SEARCH_TOPICS } from '../../constants/searchTopics';
import { matches, normalize, stemTerm, toTerm, type Term } from '../search/normalize';
import { mend, wordsOf } from '../search/typos';
import { looser, nearest } from './nearest';
import { TOPIC_WORDS_KY } from './understand';

interface Entry {
  surah: number;
  ayah: number;
  ky: string;
  ru: string;
  ar: string;
}

let index: Entry[] | null = null;
let words: Map<string, number> | null = null;
let building: Promise<Entry[]> | null = null;

/**
 * Builds the index a few surahs at a time, so a finger or the keyboard is never
 * kept waiting, and keeps it for as long as the app is open.
 */
export function prepareQuran(): Promise<Entry[]> {
  building ??= (async () => {
    const out: Entry[] = [];
    for (const { number } of SURAH_INDEX) {
      const text = bundledSurahText(number);
      if (!text) continue;
      for (let i = 0; i < text.u.length; i++) {
        out.push({
          surah: number,
          ayah: i + 1,
          ky: split(text.h[i] ?? ''),
          ru: split(text.k[i] ?? ''),
          ar: normalize(text.u[i]),
        });
        if (out.length % 120 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    index = out;
    return out;
  })();
  return building;
}

export interface Found {
  surah: number;
  ayah: number;
}

/** The translator's own words stand in brackets: they are kept after a bar, and weigh less. */
function split(text: string): string {
  const inside: string[] = [];
  const outside = text.replace(/\(([^)]*)\)/g, (_, words: string) => {
    inside.push(words);
    return '';
  });
  return `${normalize(outside)}|${normalize(inside.join(' '))}`;
}

/** The question with slips of the finger mended. `prepareQuran` must have finished. */
export function mendQuestion(question: string): string {
  if (!index) return question;
  words ??= wordsOf(index.flatMap((entry) => [entry.ky, entry.ru]));
  return mend(question, words, (word) => toTerm(word)?.value ?? word);
}

/**
 * How well one text answers. With `all`, every word must be there. Otherwise
 * they are a topic's words, its own name first: that one weighs the most. A
 * short text about the thing goes before a long one that mentions it.
 */
export function worth(text: string, terms: Term[], all: boolean): number {
  const bar = text.indexOf('|');
  const main = bar < 0 ? text : text.slice(0, bar);
  let score = 0;
  let times = 0;
  for (let i = 0; i < terms.length; i++) {
    const term = terms[i];
    if (!matches(text, term)) {
      if (all) return 0;
      continue;
    }
    const own = matches(main, term);
    score += (all || i === 0 ? 10 : 4) * (own ? 1 : 0.5);
    const needle = term.mode === 'contains' ? term.value : ` ${term.value}`;
    times += main.split(needle).length - 1;
  }
  if (score === 0) return 0;
  return score + Math.min(times, 4) * 3 + 60 / Math.sqrt(40 + text.length / 7);
}

/**
 * Ayahs with these words. `all`: every word must be there; otherwise any of a
 * topic's words will do. The Kyrgyz and Russian words are looked for each in
 * its own translation, so a question in either language finds the ayah.
 * `prepareQuran` must have finished.
 */
export function findAyahs(terms: { ky: Term[]; ru: Term[]; ar?: Term[] }, all: boolean): Found[] {
  const scored: { found: Found; score: number }[] = [];
  for (const entry of index ?? []) {
    const score = Math.max(
      terms.ky.length ? worth(entry.ky, terms.ky, all) : 0,
      terms.ru.length ? worth(entry.ru, terms.ru, all) : 0,
      terms.ar?.length ? worth(entry.ar, terms.ar, all) : 0,
    );
    if (score > 0) scored.push({ found: { surah: entry.surah, ayah: entry.ayah }, score });
  }
  // The sort is stable: equal ones keep the order of the Quran.
  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.found);
}

/** The ayahs nearest to a question none of them answers whole. `prepareQuran` must have finished. */
export function findNearest(terms: Term[]): Found[] {
  const entries = index ?? [];
  if (terms.length < 2) return [];
  const loose = terms.map((term) => ({ ...term, value: looser(term.value) }));
  const rows = entries.map((entry) => ({
    surah: entry.surah,
    has: loose.map((term) => [entry.ky, entry.ru, entry.ar].some((text) => matches(text, term))),
    length: entry.ru.length,
  }));
  return nearest(rows).map((at) => ({ surah: entries[at].surah, ayah: entries[at].ayah }));
}

/**
 * A few things people ask "may I?" about that the Quran names itself: the
 * ayahs that speak of them, by number. Nothing is concluded from them here.
 */
const SUBJECTS: [RegExp, Found[]][] = [
  [
    /^(пайыз|процент|кредит|ипотек|риба|сүткор|сүткөр|лихв|usury|interest|riba)/,
    [
      { surah: 2, ayah: 275 },
      { surah: 2, ayah: 276 },
      { surah: 2, ayah: 278 },
      { surah: 3, ayah: 130 },
    ],
  ],
  [
    /^(арак|алкогол|вино|пиво|пива|сыра$|спиртн|alcohol|wine|beer)/,
    [
      { surah: 5, ayah: 90 },
      { surah: 5, ayah: 91 },
      { surah: 2, ayah: 219 },
    ],
  ],
  [
    /^(кумар|азарт|казино|ставк|gambl|casino)/,
    [
      { surah: 5, ayah: 90 },
      { surah: 5, ayah: 91 },
      { surah: 2, ayah: 219 },
    ],
  ],
  [
    /^(чочко|доңуз|свин|pork|pig)/,
    [
      { surah: 2, ayah: 173 },
      { surah: 5, ayah: 3 },
    ],
  ],
];

export function ayahsOnSubject(words: string): Found[] {
  const list = words.split(' ');
  return SUBJECTS.find(([test]) => list.some((word) => test.test(word)))?.[1] ?? [];
}

/** The words a topic is looked up by in each of the translations. */
export function topicTerms(topicId: string): { ky: Term[]; ru: Term[]; en: Term[] } {
  const topic = SEARCH_TOPICS.find((item) => item.id === topicId);
  const terms = (words: string[] = []) =>
    words.map(stemTerm).filter((term): term is Term => term !== null);
  return {
    ky: terms(TOPIC_WORDS_KY[topicId]),
    ru: terms(topic?.wordsRu),
    en: terms(topic?.wordsEn),
  };
}
