/**
 * The bundled Quran, made ready for finding: both bundled translations and the
 * Arabic of every ayah, normalized. Built once, on the phone; nothing here is
 * ever shown — an answer shows the ayah itself, from the same bundle.
 */
import { SURAH_INDEX } from '../../constants/surahIndex';
import { bundledSurahText } from '../../data/quran';
import { SEARCH_TOPICS } from '../../constants/searchTopics';
import { inPieces } from '../search/inPieces';
import {
  hasArabic,
  matches,
  normalize,
  normalizeAyah,
  stemTerm,
  toTerm,
  type Term,
} from '../search/normalize';
import { ayahText } from '../quran/textRules';
import { mend } from '../search/typos';
import { looser, nearest } from './nearest';
import { plainKyrgyz, type Terms } from './stems';
import { TOPIC_WORDS_KY } from './understand';

interface Entry {
  surah: number;
  ayah: number;
  /** With plain letters: see `plainKyrgyz`. */
  ky: string;
  ru: string;
  /** In the spelling people type: see `normalizeAyah`. Empty until Arabic words are looked for. */
  ar: string;
}

let index: Entry[] | null = null;
/** Every word of both translations as it is written there, with how often it is met. */
const words = new Map<string, number>();
/** The same words by their plain letters: "коншу" leads to "коңшу". */
const spelled = new Map<string, string>();
let building: Promise<Entry[]> | null = null;
let addingArabic: Promise<void> | null = null;

/**
 * Makes both translations ready to be looked in, a little at a time, and keeps
 * them for as long as the app is open.
 */
export function prepareQuran(): Promise<Entry[]> {
  building ??= (async () => {
    const out: Entry[] = [];
    for (const { number: surah } of SURAH_INDEX) {
      const text = bundledSurahText(surah);
      for (let i = 0; i < (text?.u.length ?? 0); i++)
        out.push({ surah, ayah: i + 1, ky: text!.h[i] ?? '', ru: text!.k[i] ?? '', ar: '' });
    }
    await inPieces(out, (entry) => {
      const ky = split(entry.ky);
      entry.ru = split(entry.ru);
      entry.ky = plainKyrgyz(ky);
      learn(ky);
      learn(entry.ru);
    });
    for (const [word, times] of words) {
      const plain = plainKyrgyz(word);
      if (plain === word) continue;
      const other = spelled.get(plain);
      if (!other || times > (words.get(other) ?? 0)) spelled.set(plain, word);
    }
    index = out;
    return out;
  })();
  return building;
}

/** The Arabic takes longer than both translations, and few look for it: it is made ready when asked. */
function prepareArabic(): Promise<void> {
  addingArabic ??= prepareQuran().then((entries) =>
    inPieces(entries, (entry) => {
      const { showsBismillahHeader } = SURAH_INDEX[entry.surah - 1];
      const text = bundledSurahText(entry.surah)!.u[entry.ayah - 1];
      entry.ar = normalizeAyah(ayahText(text, entry.ayah, showsBismillahHeader));
    }),
  );
  return addingArabic;
}

/** What these words are looked for in, made ready. */
export async function prepareFor(words: string): Promise<void> {
  await (hasArabic(words) ? prepareArabic() : prepareQuran());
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

function learn(text: string) {
  for (const word of text.split(/[ |]+/)) if (word) words.set(word, (words.get(word) ?? 0) + 1);
}

/** Whether either translation has this word, or one that begins with it. */
export function isInQuran(word: string): boolean {
  if (words.has(word) || spelled.has(word)) return true;
  const start = ` ${plainKyrgyz(word)}`;
  return (index ?? []).some((entry) => entry.ru.includes(start) || entry.ky.includes(start));
}

/** The question with slips of the finger mended. `prepareQuran` must have finished. */
export function mendQuestion(question: string): string {
  if (!index) return question;
  return mend(
    question,
    words,
    (word) => toTerm(word)?.value ?? word,
    (word) => spelled.get(word),
  );
}

/** From this length on a text is a story: letters. */
const STORY = 600;

/**
 * How well one text answers. With `all`, every word must be there. Otherwise
 * they are a topic's words, its own name first: that one weighs the most. A
 * short text about the thing goes before a long story that mentions it, even
 * many times over.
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
  const brief = Math.min(1, STORY / text.length);
  return (
    (score + Math.min(times * brief, 4) * 3) * Math.sqrt(brief) +
    60 / Math.sqrt(40 + text.length / 7)
  );
}

/**
 * Ayahs with these words. `all`: every word must be there; otherwise any of a
 * topic's words will do. The Kyrgyz and Russian words are looked for each in
 * its own translation, so a question in either language finds the ayah.
 * `prepareFor` them must have finished.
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

/** The ayahs nearest to a question none of them answers whole. `prepareFor` it must have finished. */
export function findNearest(terms: Terms): Found[] {
  const entries = index ?? [];
  if (terms.ru.length < 2) return [];
  const loose = terms.ru.map((term) =>
    term.mode === 'prefix' ? { ...term, value: looser(term.value) } : term,
  );
  const rows = entries.map((entry) => ({
    surah: entry.surah,
    has: loose.map(
      (term, i) =>
        matches(entry.ru, term) || matches(entry.ky, terms.ky[i]) || matches(entry.ar, terms.ar[i]),
    ),
    length: entry.ru.length,
  }));
  return nearest(rows).map((at) => ({ surah: entries[at].surah, ayah: entries[at].ayah }));
}

/** The words a topic is looked up by in each of the translations. */
export function topicTerms(topicId: string): { ky: Term[]; ru: Term[]; en: Term[] } {
  const topic = SEARCH_TOPICS.find((item) => item.id === topicId);
  const terms = (words: string[] = []) =>
    words.map(stemTerm).filter((term): term is Term => term !== null);
  return {
    ky: terms((TOPIC_WORDS_KY[topicId] ?? []).map(plainKyrgyz)),
    ru: terms(topic?.wordsRu),
    en: terms(topic?.wordsEn),
  };
}
