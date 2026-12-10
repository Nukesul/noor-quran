import type { Surah, SurahSummary } from '../../../types/quran';
import { surahCache } from '../surahCache';
import type { QuranDataSource, SurahRequest } from '../types';

/**
 * Puts the on-device cache in front of a remote source.
 *
 * Looks in the cache first; on a miss asks the source and keeps what it
 * returns. A source that declines an edition pair (returns null) caches
 * nothing, so the chain moves on exactly as it did before.
 *
 * Both remote sources are wrapped separately and their edition pairs do not
 * overlap, so a cache entry always belongs to the pair in its own key.
 */
export function withCache(source: QuranDataSource): QuranDataSource {
  return {
    id: source.id,

    getSurahIndex(): Promise<readonly SurahSummary[]> {
      return source.getSurahIndex();
    },

    getSurahSync(request: SurahRequest): Surah | null {
      return surahCache.getSync(request.surahNumber, request.editions);
    },

    async getSurah(request: SurahRequest): Promise<Surah | null> {
      const cached = await surahCache.get(request.surahNumber, request.editions);
      if (cached) return cached;

      const surah = await source.getSurah(request);
      if (surah) surahCache.set(surah, request.editions);
      return surah;
    },
  };
}
