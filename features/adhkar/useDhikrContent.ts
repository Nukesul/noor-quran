import { useCallback, useEffect, useState } from 'react';

import type { DhikrSource } from '../../constants/adhkar';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import { loadHadith, type Hadith } from '../../services/hadith/hadithService';
import { quranService } from '../../services/quran';
import { cyrillicReading } from '../../services/quran/cyrillic';
import { loadTransliteration } from '../../services/quran/transliteration';
import { displayTranslit } from '../../services/quran/translitDisplay';
import { quranWords } from '../../services/study/words';
import { withoutNumbers } from '../../services/text/presentation';

export interface DhikrAyah {
  number: number;
  arabic: string;
  translation: string;
  /** How it is read, in letters the person knows: Cyrillic, or Tanzil's Latin in English. */
  translit?: string;
}

export type DhikrContent =
  { kind: 'quran'; ayahs: DhikrAyah[] } | { kind: 'hadith'; hadith: Hadith };

type State =
  { status: 'loading' } | { status: 'ready'; content: DhikrContent } | { status: 'error' };

/**
 * The words of one dhikr, from the same sources as the Reader and the hadith
 * screen (and their caches, so a list read once opens offline next time).
 */
export function useDhikrContent(source: DhikrSource): { state: State; retry: () => void } {
  const { language } = useTranslation();
  const { editions } = useQuranTranslation();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  const key =
    source.kind === 'quran'
      ? `q:${source.surah}:${source.from}-${source.to}`
      : `h:${source.collection}:${source.number}`;

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });

    const load = async (): Promise<DhikrContent | null> => {
      if (source.kind === 'quran') {
        const [surah, translit] = await Promise.all([
          quranService.getSurah(source.surah, { editions, signal: controller.signal }),
          // A help for those still learning to read; the dhikr works without it.
          language === 'en'
            ? loadTransliteration(source.surah, controller.signal).catch(() => [] as string[])
            : ([] as string[]),
        ]);
        const ayahs = surah.verses
          .filter((verse) => verse.numberInSurah >= source.from && verse.numberInSurah <= source.to)
          .map((verse) => ({
            number: verse.numberInSurah,
            arabic: verse.arabic,
            translation: withoutNumbers(verse.translation),
            translit:
              language === 'en'
                ? displayTranslit(translit[verse.numberInSurah - 1] ?? '') || undefined
                : cyrillicReading(quranWords(verse.arabic), language),
          }));
        return ayahs.length > 0 ? { kind: 'quran', ayahs } : null;
      }
      const hadith = await loadHadith(
        source.collection,
        source.book,
        source.number,
        language === 'en' ? 'eng' : 'rus',
        controller.signal,
      );
      return hadith ? { kind: 'hadith', hadith } : null;
    };

    load()
      .then((content) => {
        if (controller.signal.aborted) return;
        setState(content ? { status: 'ready', content } : { status: 'error' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      });

    return () => controller.abort();
    // `key` stands for `source`, which is a fresh object on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, editions, language, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { state, retry };
}
