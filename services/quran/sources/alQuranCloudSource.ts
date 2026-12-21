import { SURAH_INDEX } from '../../../constants/surahIndex';
import type { Surah, SurahSummary, Verse } from '../../../types/quran';
import { ARABIC_UTHMANI, RUSSIAN_KULIEV } from '../editions';
import { QuranDataError, type QuranDataSource, type SurahRequest } from '../types';
import { fetchJson } from './fetchJson';
import { separateBismillah, stripByteOrderMark } from '../textRules';

/**
 * AlQuran.cloud adapter.
 *
 * Chosen after verifying the alternatives. Endpoints, licensing and data
 * accuracy checks are recorded in docs/07_Data.md.
 *
 * Uses the built-in `fetch` — no HTTP client dependency is warranted for two
 * endpoints.
 */

const BASE_URL = 'https://api.alquran.cloud/v1';
const REQUEST_TIMEOUT_MS = 15_000;

const SOURCE_ID = 'alquran.cloud';

/**
 * Edition ids this API serves. AlQuran.cloud identifiers live in their own
 * namespace, so an id from another provider is a miss, not a failure.
 */
const SERVED_EDITION_IDS = new Set([ARABIC_UTHMANI.id, RUSSIAN_KULIEV.id]);

/** Shape of the parts of the response we actually read. */
interface ApiAyah {
  text: string;
  numberInSurah: number;
}

interface ApiEditionBlock {
  ayahs: ApiAyah[];
  edition: { identifier: string };
}

function isEditionBlock(value: unknown): value is ApiEditionBlock {
  if (typeof value !== 'object' || value === null) return false;
  const block = value as Partial<ApiEditionBlock>;
  return (
    Array.isArray(block.ayahs) &&
    block.ayahs.every(
      (ayah) => typeof ayah?.text === 'string' && typeof ayah?.numberInSurah === 'number',
    ) &&
    typeof block.edition?.identifier === 'string'
  );
}

export const alQuranCloudSource: QuranDataSource = {
  id: SOURCE_ID,

  /**
   * The full index is bundled and already cross-verified against this API, so
   * there is nothing to gain from a network round trip for metadata.
   */
  async getSurahIndex(): Promise<readonly SurahSummary[]> {
    return SURAH_INDEX;
  },

  async getSurah(request: SurahRequest): Promise<Surah | null> {
    const { surahNumber, editions, signal } = request;

    // Decline editions this API does not carry, so the service can go on to a
    // source that does. Without this the chain would send another provider's
    // edition id to AlQuran.cloud and turn an ordinary miss into an error.
    if (
      !SERVED_EDITION_IDS.has(editions.arabic.id) ||
      !SERVED_EDITION_IDS.has(editions.translation.id)
    ) {
      return null;
    }

    const summary = SURAH_INDEX.find((entry) => entry.number === surahNumber);
    if (!summary) return null;

    // One request returns both editions already aligned by ayah, which avoids
    // pairing two independently-fetched lists.
    const url =
      `${BASE_URL}/surah/${surahNumber}/editions/` +
      `${encodeURIComponent(editions.arabic.id)},${encodeURIComponent(editions.translation.id)}`;

    const payload = await fetchJson(url, SOURCE_ID, REQUEST_TIMEOUT_MS, signal);

    const blocks = (payload as { data?: unknown })?.data;
    if (!Array.isArray(blocks) || !blocks.every(isEditionBlock)) {
      throw new QuranDataError(
        'malformed',
        SOURCE_ID,
        `Unexpected response shape for surah ${surahNumber}`,
      );
    }

    const arabicBlock = blocks.find((block) => block.edition.identifier === editions.arabic.id);
    const translationBlock = blocks.find(
      (block) => block.edition.identifier === editions.translation.id,
    );

    if (!arabicBlock || !translationBlock) {
      throw new QuranDataError(
        'malformed',
        SOURCE_ID,
        `Response is missing a requested edition for surah ${surahNumber}`,
      );
    }

    // The bundled index is the authority on ayah counts. If the response
    // disagrees, something is wrong with the data and we must not render a
    // partial surah as though it were complete.
    if (
      arabicBlock.ayahs.length !== summary.versesCount ||
      translationBlock.ayahs.length !== summary.versesCount
    ) {
      throw new QuranDataError(
        'malformed',
        SOURCE_ID,
        `Surah ${surahNumber} returned ${arabicBlock.ayahs.length} Arabic and ` +
          `${translationBlock.ayahs.length} translated ayahs, expected ${summary.versesCount}`,
      );
    }

    const translationByAyah = new Map(
      translationBlock.ayahs.map((ayah) => [ayah.numberInSurah, ayah.text]),
    );

    const verses: Verse[] = arabicBlock.ayahs.map((ayah) => {
      const translation = translationByAyah.get(ayah.numberInSurah);
      if (translation === undefined) {
        throw new QuranDataError(
          'malformed',
          SOURCE_ID,
          `No translation for ayah ${surahNumber}:${ayah.numberInSurah}`,
        );
      }

      const arabic = stripByteOrderMark(ayah.text);

      return {
        id: `${surahNumber}:${ayah.numberInSurah}`,
        surahNumber,
        numberInSurah: ayah.numberInSurah,
        arabic:
          ayah.numberInSurah === 1
            ? separateBismillah(arabic, summary.showsBismillahHeader)
            : arabic,
        translation: stripByteOrderMark(translation),
      };
    });

    return { ...summary, verses };
  },
};
