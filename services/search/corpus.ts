import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import type { HadithCollection } from '../../constants/hadithCollections';
import { isNote } from '../hadith/narration';
import { withoutNumbers } from '../text/presentation';
import { inPieces } from './inPieces';
import { normalize } from './normalize';

/**
 * Whole texts kept on the phone for search: the Quran (Arabic and one
 * translation) and, per collection, the hadith in the reading language.
 *
 * Source: the open quran-api and hadith-api datasets (github.com/fawazahmed0),
 * the same family as the hadith reader. Downloaded once, stored as files; on
 * the web, where there are no app files, kept in memory for the visit.
 *
 * Search results show the text from these files. Opening a result goes to the
 * Reader or the hadith book, which show their own sources.
 */

export type CorpusLanguage = 'ru' | 'en' | 'ky';

const QURAN_TRANSLATION_FILE: Record<CorpusLanguage, string> = {
  ru: 'rus-elmirkuliev',
  en: 'eng-ummmuhammad',
  ky: 'kir-shamsaldinhakim',
};

const QURAN_HOSTS = [
  (name: string) => `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/${name}.min.json`,
  (name: string) =>
    `https://raw.githubusercontent.com/fawazahmed0/quran-api/1/editions/${name}.min.json`,
];
const HADITH_HOSTS = [
  (name: string) =>
    `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${name}.min.json`,
  (name: string) =>
    `https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/${name}.min.json`,
];

export interface QuranEntry {
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
  /** Normalized Arabic and translation, for matching only. */
  search: string;
}

export interface HadithEntry {
  collection: HadithCollection['id'];
  number: number;
  book: number;
  text: string;
  search: string;
  /** Only a word on another hadith: these come last. */
  note: boolean;
}

const memory = new Map<string, string>();
const isWeb = Platform.OS === 'web';

function fileFor(name: string): File {
  const directory = new Directory(Paths.document, 'search');
  if (!directory.exists) directory.create({ idempotent: true, intermediates: true });
  return new File(directory, `${name}.json`);
}

async function readStored(name: string): Promise<string | null> {
  if (isWeb) return memory.get(name) ?? null;
  try {
    const file = fileFor(name);
    return file.exists ? await file.text() : null;
  } catch {
    return null;
  }
}

async function download(
  name: string,
  hosts: ReadonlyArray<(name: string) => string>,
): Promise<string> {
  let lastError: unknown = null;
  for (const host of hosts) {
    try {
      const response = await fetch(host(name));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      JSON.parse(text); // Store only what parses.
      if (isWeb) memory.set(name, text);
      else fileFor(name).write(text);
      return text;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Download failed');
}

function quranFiles(language: CorpusLanguage): string[] {
  return ['ara-quransimple', QURAN_TRANSLATION_FILE[language]];
}

function hadithFile(collection: HadithCollection['id'], language: CorpusLanguage): string {
  return `${language === 'en' ? 'eng' : 'rus'}-${collection}`;
}

type QuranFile = { quran: { chapter: number; verse: number; text: string }[] };
type HadithFile = {
  hadiths: { hadithnumber: number; text: string; reference?: { book: number } }[];
};

/** Loads (downloading when needed, if allowed) the Quran search corpus. */
export async function loadQuranCorpus(
  language: CorpusLanguage,
  allowDownload: boolean,
): Promise<QuranEntry[] | null> {
  const [arabicName, translationName] = quranFiles(language);
  let arabicRaw = await readStored(arabicName);
  let translationRaw = await readStored(translationName);
  if ((!arabicRaw || !translationRaw) && !allowDownload) return null;
  arabicRaw ??= await download(arabicName, QURAN_HOSTS);
  translationRaw ??= await download(translationName, QURAN_HOSTS);

  const arabic = (JSON.parse(arabicRaw) as QuranFile).quran;
  const translation = (JSON.parse(translationRaw) as QuranFile).quran;
  const byKey = new Map(translation.map((row) => [`${row.chapter}:${row.verse}`, row.text]));

  return arabic.map((row) => {
    const text = byKey.get(`${row.chapter}:${row.verse}`) ?? '';
    return {
      surah: row.chapter,
      ayah: row.verse,
      arabic: row.text,
      translation: text,
      search: `${normalize(row.text)}${normalize(text)}`,
    };
  });
}

/** Loads (downloading when needed, if allowed) one collection for search. */
export async function loadHadithCorpus(
  collection: HadithCollection['id'],
  language: CorpusLanguage,
  allowDownload: boolean,
): Promise<HadithEntry[] | null> {
  const name = hadithFile(collection, language);
  let raw = await readStored(name);
  if (!raw && !allowDownload) return null;
  raw ??= await download(name, HADITH_HOSTS);

  const entries: HadithEntry[] = [];
  const notes: HadithEntry[] = [];
  await inPieces((JSON.parse(raw) as HadithFile).hadiths, (item) => {
    if (!item.text?.trim() || !item.reference?.book) return;
    const text = withoutNumbers(item.text.replace(/\\n/g, '\n')).trim();
    const note = isNote(text);
    (note ? notes : entries).push({
      collection,
      number: item.hadithnumber,
      book: item.reference.book,
      text,
      search: normalize(text),
      note,
    });
  });
  return [...entries, ...notes];
}
