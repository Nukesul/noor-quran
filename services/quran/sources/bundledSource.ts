import { SURAH_INDEX } from '../../../constants/surahIndex';
import { bundledSurahText } from '../../../data/quran';
import type { Surah, SurahSummary, Verse } from '../../../types/quran';
import { AL_FATIHAH } from '../data/alFatihah';
import { ARABIC_UTHMANI, KYRGYZ_HAKIMOV, RUSSIAN_KULIEV } from '../editions';
import { separateBismillah, stripByteOrderMark } from '../textRules';
import type { QuranDataSource, SurahRequest } from '../types';

/**
 * Serves what ships with the app: metadata for all 114 surahs and, when the
 * "Quran text" workflow has bundled it (data/quran), the text of every surah in
 * two pairs:
 *
 *   Tanzil Uthmani + Kuliev    (ru)
 *   Tanzil Uthmani + Hakimov   (ky)
 *
 * Always first in the source chain, so the Quran opens with no network and no
 * loading state — on a new phone with no internet too. The bundled strings are
 * the sources' own; the same two corrections as for live text are applied here
 * (textRules), nothing else.
 *
 * Declines any edition pair it does not hold, so a reader who picked another
 * translation goes on to a source that has it. Al-Fatihah in the default pair
 * stays bundled separately as a floor, in case the generated text is absent.
 */

type Pair = 'kuliev' | 'hakimov';

function pairOf(request: SurahRequest): Pair | null {
  if (request.editions.arabic.id !== ARABIC_UTHMANI.id) return null;
  if (request.editions.translation.id === RUSSIAN_KULIEV.id) return 'kuliev';
  if (request.editions.translation.id === KYRGYZ_HAKIMOV.id) return 'hakimov';
  return null;
}

const built = new Map<string, Surah | null>();

function build(surahNumber: number, pair: Pair): Surah | null {
  const key = `${pair}:${surahNumber}`;
  if (built.has(key)) return built.get(key) ?? null;

  let surah: Surah | null = null;
  const summary: SurahSummary | undefined = SURAH_INDEX.find(
    (entry) => entry.number === surahNumber,
  );
  const text = summary ? bundledSurahText(surahNumber) : null;

  if (summary && text && text.u.length === summary.versesCount) {
    const translations = pair === 'kuliev' ? text.k : text.h;
    if (translations.length === summary.versesCount) {
      const verses: Verse[] = text.u.map((raw, index) => {
        const numberInSurah = index + 1;
        const arabic = stripByteOrderMark(raw);
        const footnotes = pair === 'hakimov' ? stripByteOrderMark(text.f[index] ?? '').trim() : '';
        return {
          id: `${surahNumber}:${numberInSurah}`,
          surahNumber,
          numberInSurah,
          arabic:
            numberInSurah === 1 ? separateBismillah(arabic, summary.showsBismillahHeader) : arabic,
          translation: stripByteOrderMark(translations[index]),
          ...(footnotes ? { footnotes } : {}),
        };
      });
      surah = { ...summary, verses };
    }
  }

  if (!surah && pair === 'kuliev' && surahNumber === 1) surah = AL_FATIHAH;
  built.set(key, surah);
  return surah;
}

function fromBundle(request: SurahRequest): Surah | null {
  const pair = pairOf(request);
  return pair ? build(request.surahNumber, pair) : null;
}

export const bundledSource: QuranDataSource = {
  id: 'bundled',

  async getSurahIndex(): Promise<readonly SurahSummary[]> {
    return SURAH_INDEX;
  },

  async getSurah(request: SurahRequest): Promise<Surah | null> {
    return fromBundle(request);
  },

  getSurahSync(request: SurahRequest): Surah | null {
    return fromBundle(request);
  },
};
