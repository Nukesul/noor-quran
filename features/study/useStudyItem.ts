import { useEffect, useState } from 'react';

import { HADITH_COLLECTIONS } from '../../constants/hadithCollections';
import { QURAN_DUAS } from '../../constants/quranDuas';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import { hadithMatn, loadHadith } from '../../services/hadith/hadithService';
import { quranService } from '../../services/quran';
import { loadTransliteration } from '../../services/quran/transliteration';
import { loadWordTiming } from '../../services/quran/wordTiming';
import { alignedTimings, quranWords, wordTranslits } from '../../services/study/words';
import type { StudyRef } from '../../services/study/queue';
import { splitNarration } from '../../services/text/presentation';

/**
 * One unit of the item: an ayah, or the whole text of a hadith or own text.
 * Arabic, transliteration and meaning come straight from their sources.
 */
export interface StudySegment {
  arabic: string;
  /** Tanzil Latin for ayahs; absent where no verified transliteration exists. */
  translit?: string;
  translation: string;
  /** For ayahs: its number, for the marker and the audio. */
  ayah?: number;
  /** The words as recited: pause marks stay with their word. */
  words: string[];
  /** Start and end (ms) of each word in the recording, when they match the words. */
  timings: [number, number][] | null;
  /** Transliteration of each word, when Tanzil's line splits into the same number of words. */
  wordTranslit: string[] | null;
}

export interface StudyItem {
  kind: 'ayah' | 'dua' | 'hadith' | 'text';
  segments: StudySegment[];
  source: string;
  /** Recitation exists only for ayahs. */
  audio: { surah: number; ayahs: number[] } | null;
  /** How the ayah before ends: the cue it is recited from. Absent for the first ayah. */
  before?: string;
}

export type StudyItemState =
  { status: 'loading' } | { status: 'ready'; item: StudyItem } | { status: 'error' };

/** The last words of an ayah. */
function endOf(arabic: string | undefined): string | undefined {
  if (!arabic) return undefined;
  const words = quranWords(arabic);
  return `${words.length > CUE_WORDS ? '… ' : ''}${words.slice(-CUE_WORDS).join(' ')}`;
}
const CUE_WORDS = 4;

/** A text that is not an ayah: words are what has letters (quote marks and the like are not). */
function textSegment(arabic: string, translation: string): StudySegment {
  const words = arabic.split(/\s+/).filter((token) => /\p{L}/u.test(token));
  return { arabic: words.join(' '), translation, words, timings: null, wordTranslit: null };
}

/** Loads one item through the same sources (and caches) as the rest of the app. */
export function useStudyItem(ref: StudyRef | null): { state: StudyItemState; retry: () => void } {
  const { language, surahName } = useTranslation();
  const { editions } = useQuranTranslation();
  const { texts } = useMemoTexts();
  const [state, setState] = useState<StudyItemState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const id = ref?.id ?? '';

  useEffect(() => {
    if (!ref) return;
    const controller = new AbortController();
    setState({ status: 'loading' });

    const load = async (): Promise<StudyItem | null> => {
      if (ref.kind === 'ayahs') {
        const [surah, translit, timing] = await Promise.all([
          quranService.getSurah(ref.surah, { editions, signal: controller.signal }),
          // Without transliteration or timings the item is still studied: they are helps.
          loadTransliteration(ref.surah, controller.signal).catch(() => [] as string[]),
          loadWordTiming(ref.surah, controller.signal).catch(() => [] as number[][]),
        ]);
        const segments = surah.verses
          .filter((verse) => verse.numberInSurah >= ref.from && verse.numberInSurah <= ref.to)
          .map((verse) => {
            const words = quranWords(verse.arabic);
            const line = translit[verse.numberInSurah - 1] || undefined;
            return {
              arabic: verse.arabic,
              translit: line,
              translation: verse.translation,
              ayah: verse.numberInSurah,
              words,
              timings: alignedTimings(words, timing[verse.numberInSurah - 1] ?? []),
              wordTranslit: line ? wordTranslits(line, words.length) : null,
            };
          });
        if (segments.length === 0) return null;
        const summary = SURAH_INDEX[ref.surah - 1];
        const range = `${ref.surah}:${ref.from}${ref.to > ref.from ? `–${ref.to}` : ''}`;
        return {
          // A supplication only when it is one of the listed ones; an adhkar surah is ayahs.
          kind: QURAN_DUAS.some(
            (dua) => dua.surah === ref.surah && dua.from === ref.from && dua.to === ref.to,
          )
            ? 'dua'
            : 'ayah',
          segments,
          source: `${summary ? surahName(summary) : ''} · ${range}`,
          audio: { surah: ref.surah, ayahs: segments.map((segment) => segment.ayah ?? 0) },
          before: endOf(surah.verses[ref.from - 2]?.arabic),
        };
      }

      if (ref.kind === 'hadith') {
        const hadith = await loadHadith(
          ref.collection,
          ref.book,
          ref.number,
          language === 'en' ? 'eng' : 'rus',
          controller.signal,
        );
        if (!hadith || !hadith.arabic) return null;
        const collection = HADITH_COLLECTIONS.find((item) => item.id === ref.collection);
        const name = language === 'en' ? collection?.nameEn : collection?.nameRu;
        return {
          kind: 'hadith',
          segments: [
            textSegment(hadithMatn(hadith.arabic), splitNarration(hadith.translation).body),
          ],
          source: `${name ?? ref.collection}, № ${ref.number}`,
          audio: null,
        };
      }

      const text = texts.find((item) => item.id === ref.textId);
      if (!text) return null;
      return {
        kind: 'text',
        segments: [textSegment(text.text, text.translation)],
        source: text.source || text.title,
        audio: null,
      };
    };

    load()
      .then((item) => {
        if (!controller.signal.aborted)
          setState(item ? { status: 'ready', item } : { status: 'error' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      });

    return () => controller.abort();
    // `id` stands for `ref`, which is rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, editions, language, attempt, texts]);

  return { state, retry: () => setAttempt((value) => value + 1) };
}
