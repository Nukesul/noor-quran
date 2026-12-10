import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Latin transliteration of the Quran by Tanzil (tanzil.net), as published in
 * the open fawazahmed0/quran-api dataset (edition "ara-quran-la").
 *
 * Used only in study, never by default in the Reader. Stored on the phone per
 * surah after the first load, so studying works offline afterwards. The text
 * is kept exactly as published; `displayTranslit` adjusts one letter on screen.
 */

const HOSTS = [
  (surah: number) =>
    `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-quran-la/${surah}.json`,
  (surah: number) =>
    `https://raw.githubusercontent.com/fawazahmed0/quran-api/1/editions/ara-quran-la/${surah}.json`,
];

const CACHE_PREFIX = 'noorquran.translit.v1:';
const memory = new Map<number, string[]>();

/** One line per ayah; index 0 is ayah 1. */
export async function loadTransliteration(surah: number, signal?: AbortSignal): Promise<string[]> {
  const inMemory = memory.get(surah);
  if (inMemory) return inMemory;

  try {
    const cached = await AsyncStorage.getItem(`${CACHE_PREFIX}${surah}`);
    if (cached) {
      const lines = JSON.parse(cached) as string[];
      if (Array.isArray(lines) && lines.length > 0) {
        memory.set(surah, lines);
        return lines;
      }
    }
  } catch {
    // A broken cache is fetched again.
  }

  let lastError: unknown = null;
  for (const host of HOSTS) {
    try {
      const response = await fetch(host(surah), { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = (await response.json()) as { chapter: { verse: number; text: string }[] };
      const lines: string[] = [];
      for (const item of json.chapter) lines[item.verse - 1] = item.text;
      memory.set(surah, lines);
      void AsyncStorage.setItem(`${CACHE_PREFIX}${surah}`, JSON.stringify(lines)).catch(
        () => undefined,
      );
      return lines;
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Transliteration unavailable');
}
