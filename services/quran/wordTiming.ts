import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * When each word sounds in Mishary Alafasy's per-ayah recordings
 * (EveryAyah "Alafasy_128kbps"): quran-align by Collin Fair, CC BY 4.0,
 * re-packed per surah in this repository under data/timing/alafasy.
 *
 * One entry per ayah: the flat segments [word_start, word_end, start_ms,
 * end_ms, …] as published. Cached on the phone after the first load.
 */

const HOSTS = [
  (surah: number) =>
    `https://cdn.jsdelivr.net/gh/Nukesul/noor-quran@main/data/timing/alafasy/${surah}.json`,
  (surah: number) =>
    `https://raw.githubusercontent.com/Nukesul/noor-quran/main/data/timing/alafasy/${surah}.json`,
];

/** The recording these timings were made on. Word playback uses exactly this one. */
export function timedRecordingUrl(surah: number, ayah: number): string {
  const pad = (n: number) => String(n).padStart(3, '0');
  return `https://everyayah.com/data/Alafasy_128kbps/${pad(surah)}${pad(ayah)}.mp3`;
}

const CACHE_PREFIX = 'noorquran.timing.alafasy.v1:';
const memory = new Map<number, number[][]>();

export async function loadWordTiming(surah: number, signal?: AbortSignal): Promise<number[][]> {
  const hit = memory.get(surah);
  if (hit) return hit;
  try {
    const cached = await AsyncStorage.getItem(`${CACHE_PREFIX}${surah}`);
    if (cached) {
      const data = JSON.parse(cached) as number[][];
      memory.set(surah, data);
      return data;
    }
  } catch {
    // Fetched again below.
  }
  let lastError: unknown = null;
  for (const host of HOSTS) {
    try {
      const response = await fetch(host(surah), { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as number[][];
      memory.set(surah, data);
      void AsyncStorage.setItem(`${CACHE_PREFIX}${surah}`, JSON.stringify(data)).catch(
        () => undefined,
      );
      return data;
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Word timing unavailable');
}
