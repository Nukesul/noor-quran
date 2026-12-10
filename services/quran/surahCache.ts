import AsyncStorage from '@react-native-async-storage/async-storage';

import { SURAH_INDEX } from '../../constants/surahIndex';
import type { EditionPair, Surah, Verse } from '../../types/quran';

/**
 * On-device copy of every surah the reader has opened.
 *
 * Only Al-Fatihah ships inside the app, so without this each other surah needed
 * the network on every visit. Text that has been read once now opens offline.
 *
 * Quran text is stored exactly as the source adapter produced it — nothing is
 * normalised here, in line with Tanzil's verbatim-copy terms. Only the verses
 * are kept: surah metadata always comes from the bundled index, so a corrected
 * name or count in a later app version applies to cached surahs too.
 *
 * Storage is AsyncStorage, which needs no new dependency. Android caps it at
 * about 6 MB in total, so the number of cached surahs is bounded and the oldest
 * is dropped first. 114 surahs in one edition pair is roughly 1.5 MB, so the
 * bound only matters for someone who has read in several translations.
 */

const ENTRY_PREFIX = 'noorquran.surahCache.v1:';
const INDEX_KEY = 'noorquran.surahCache.v1.index';
const MAX_ENTRIES = 150;

/** Hits already loaded this session, so reopening a surah paints on frame one. */
const memory = new Map<string, Surah>();

function cacheKey(surahNumber: number, editions: EditionPair): string {
  return `${editions.arabic.id}|${editions.translation.id}|${surahNumber}`;
}

function isVerse(value: unknown, surahNumber: number, expectedAyah: number): value is Verse {
  if (typeof value !== 'object' || value === null) return false;
  const verse = value as Partial<Verse>;
  return (
    verse.id === `${surahNumber}:${expectedAyah}` &&
    verse.surahNumber === surahNumber &&
    verse.numberInSurah === expectedAyah &&
    typeof verse.arabic === 'string' &&
    typeof verse.translation === 'string' &&
    (verse.footnotes === undefined || typeof verse.footnotes === 'string')
  );
}

/**
 * Rebuilds a surah from stored JSON, or returns null if anything is off.
 *
 * A cache entry is not trusted: it can be truncated by a failed write or come
 * from a build with a different shape. A miss just means fetching again, which
 * is always the safe outcome.
 */
function parseEntry(raw: string, surahNumber: number): Surah | null {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  const summary = SURAH_INDEX[surahNumber - 1];
  if (!summary || !Array.isArray(parsed)) return null;
  if (parsed.length !== summary.versesCount) return null;
  if (!parsed.every((verse, index) => isVerse(verse, surahNumber, index + 1))) return null;

  return { ...summary, verses: parsed as Verse[] };
}

/** Serialises writes so two surahs finishing together cannot corrupt the index. */
let writeQueue: Promise<void> = Promise.resolve();

function enqueue(task: () => Promise<void>): void {
  writeQueue = writeQueue.then(task).catch(() => {
    // A failed cache write costs one future network fetch, nothing more.
  });
}

async function readIndex(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(INDEX_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export const surahCache = {
  /** Memory only. Lets the Reader skip its loading state for a surah read before. */
  getSync(surahNumber: number, editions: EditionPair): Surah | null {
    return memory.get(cacheKey(surahNumber, editions)) ?? null;
  },

  /** Never rejects: storage trouble is a miss, not a failure. */
  async get(surahNumber: number, editions: EditionPair): Promise<Surah | null> {
    const key = cacheKey(surahNumber, editions);

    const inMemory = memory.get(key);
    if (inMemory) return inMemory;

    try {
      const raw = await AsyncStorage.getItem(ENTRY_PREFIX + key);
      if (raw === null) return null;

      const surah = parseEntry(raw, surahNumber);
      if (surah) memory.set(key, surah);
      return surah;
    } catch {
      return null;
    }
  },

  /** Fire and forget. The surah is usable from memory immediately. */
  set(surah: Surah, editions: EditionPair): void {
    const key = cacheKey(surah.number, editions);
    memory.set(key, surah);

    enqueue(async () => {
      await AsyncStorage.setItem(ENTRY_PREFIX + key, JSON.stringify(surah.verses));

      const index = (await readIndex()).filter((existing) => existing !== key);
      index.push(key);

      const evicted = index.splice(0, Math.max(0, index.length - MAX_ENTRIES));
      await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(index));

      if (evicted.length > 0) {
        await AsyncStorage.multiRemove(evicted.map((old) => ENTRY_PREFIX + old));
        evicted.forEach((old) => memory.delete(old));
      }
    });
  },
};
