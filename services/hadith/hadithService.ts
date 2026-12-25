import AsyncStorage from '@react-native-async-storage/async-storage';

import type { HadithCollection } from '../../constants/hadithCollections';
import { spaced, withoutNumbers } from '../text/presentation';

/**
 * Hadith text, one book at a time, from the open hadith-api dataset
 * (github.com/fawazahmed0/hadith-api, public domain).
 *
 * PROTOTYPE: the dataset is public domain, but the translations it carries
 * have their own translators; redistribution rights for those should be
 * confirmed before a public release.
 *
 * The text is shown exactly as published, with three exceptions: the dataset's
 * escaped "\n" sequences become real line breaks; the numbers of the translators'
 * footnotes ("[1]") are left out, since the dataset does not have the footnotes
 * themselves; and so is the mark some hadiths begin with where the printed book
 * has no number for them ("(…)", "–").
 */

export interface Hadith {
  number: number;
  /** Number as printed in Arabic editions, which can differ (e.g. "8.01"). */
  arabicNumber: string;
  translation: string;
  arabic: string;
  /** Authenticity grades where the dataset has them (e.g. Abu Dawud). */
  grades: { name: string; grade: string }[];
}

export type HadithLanguage = 'rus' | 'eng';

const HOSTS = [
  (path: string) => `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/${path}`,
  (path: string) => `https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/${path}`,
];

const CACHE_PREFIX = 'noorquran.hadith.v1:';
const memory = new Map<string, Hadith[]>();

interface RawHadith {
  hadithnumber: number;
  arabicnumber: number | string;
  text: string;
  grades?: { name: string; grade: string }[];
}

async function fetchJson(path: string, signal?: AbortSignal): Promise<{ hadiths: RawHadith[] }> {
  let lastError: unknown = null;
  for (const host of HOSTS) {
    try {
      const response = await fetch(host(path), { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return (await response.json()) as { hadiths: RawHadith[] };
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Hadith source unavailable');
}

function clean(text: string): string {
  return text.replace(/\\n/g, '\n').trim();
}

/** Kept as it is shown; books stored by earlier versions still have the marks in them. */
function keep(key: string, hadiths: Hadith[]): Hadith[] {
  const readable = hadiths.map((hadith) => ({
    ...hadith,
    translation: spaced(withoutNumbers(hadith.translation)).replace(/^(?:\(…\)|[–—-])\s+/, ''),
  }));
  memory.set(key, readable);
  return readable;
}

/** A book of a collection, translation and Arabic side by side. Cached after the first load. */
export async function loadHadithBook(
  collection: HadithCollection['id'],
  book: number,
  language: HadithLanguage,
  signal?: AbortSignal,
): Promise<Hadith[]> {
  const key = `${CACHE_PREFIX}${language}-${collection}:${book}`;

  const inMemory = memory.get(key);
  if (inMemory) return inMemory;

  try {
    const stored = await AsyncStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored) as Hadith[];
      if (Array.isArray(parsed) && parsed.length > 0) return keep(key, parsed);
    }
  } catch {
    // A corrupt cache entry is a miss.
  }

  const [translated, arabic] = await Promise.all([
    fetchJson(`editions/${language}-${collection}/sections/${book}.json`, signal),
    fetchJson(`editions/ara-${collection}/sections/${book}.json`, signal),
  ]);

  const arabicByNumber = new Map(arabic.hadiths.map((item) => [item.hadithnumber, item.text]));

  const merged: Hadith[] = translated.hadiths
    .filter((item) => item.text && item.text.trim().length > 0)
    .map((item) => ({
      number: item.hadithnumber,
      arabicNumber: String(item.arabicnumber),
      translation: clean(item.text),
      arabic: clean(arabicByNumber.get(item.hadithnumber) ?? ''),
      grades: (item.grades ?? []).filter((grade) => grade.grade && grade.name),
    }));

  void AsyncStorage.setItem(key, JSON.stringify(merged)).catch(() => undefined);
  return keep(key, merged);
}

/**
 * The words of the hadith without its chain of narrators, for memorizing.
 *
 * In these editions the chain ends where the quoted speech begins, so the text
 * is cut at the first double quote — nothing is reworded, a prefix is dropped.
 * If there is no quote, or what follows is too short to be the saying, the
 * whole text is returned and the person can trim it themselves.
 */
export function hadithMatn(arabic: string): string {
  const start = arabic.search(/["\u201C\u00AB]/);
  if (start < 0) return arabic;
  const matn = arabic.slice(start).trim();
  return matn.split(/\s+/).length >= 4 ? matn : arabic;
}

/** One hadith by its number, through the same cached book load. */
export async function loadHadith(
  collection: HadithCollection['id'],
  book: number,
  number: number,
  language: HadithLanguage,
  signal?: AbortSignal,
): Promise<Hadith | null> {
  const hadiths = await loadHadithBook(collection, book, language, signal);
  return hadiths.find((hadith) => hadith.number === number) ?? null;
}
