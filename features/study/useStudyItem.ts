import { useEffect, useState } from 'react';

import { HADITH_COLLECTIONS } from '../../constants/hadithCollections';
import { QURAN_DUAS } from '../../constants/quranDuas';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import type { AppLanguage } from '../../locales/types';
import { hadithMatn, loadHadith } from '../../services/hadith/hadithService';
import { reportOf, spokenPart } from '../../services/hadith/narration';
import { isArabicText } from '../../services/memo/parts';
import { quranService } from '../../services/quran';
import { cyrillicPieces } from '../../services/quran/cyrillic';
import { displayTranslit } from '../../services/quran/translitDisplay';
import { loadTransliteration } from '../../services/quran/transliteration';
import { loadWordTiming } from '../../services/quran/wordTiming';
import { alignedTimings, quranWords, wordTranslits } from '../../services/study/words';
import type { StudyRef } from '../../services/study/queue';

/**
 * One unit of the item: an ayah, or the whole text of a hadith or own text.
 * Arabic, transliteration and meaning come straight from their sources.
 */
export interface StudySegment {
  arabic: string;
  /** For ayahs in English: Tanzil's Latin. Russian and Kyrgyz are read off the Arabic itself. */
  latin?: string;
  translation: string;
  /** For ayahs: its number, for the marker and the audio. */
  ayah?: number;
  /** The words as recited: pause marks stay with their word. */
  words: string[];
  /** Start and end (ms) of each word in the recording, when they match the words. */
  timings: [number, number][] | null;
}

export interface StudyItem {
  kind: 'ayah' | 'dua' | 'hadith' | 'text';
  segments: StudySegment[];
  /** A person's own text may be in any language; all the others are in Arabic. */
  inArabic: boolean;
  source: string;
  /** Recitation exists only for ayahs. */
  audio: { surah: number; ayahs: number[] } | null;
  /** How the ayah before ends: the cue it is recited from. Absent for the first ayah. */
  before?: string;
  /** The same few words in letters the person knows. */
  beforeReading?: string;
}

export type StudyItemState =
  { status: 'loading' } | { status: 'ready'; item: StudyItem } | { status: 'error' };

const CUE_WORDS = 4;

/** The last words of an ayah, and how they are read. */
function endOf(
  arabic: string | undefined,
  latin: string | undefined,
  language: AppLanguage,
): Pick<StudyItem, 'before' | 'beforeReading'> {
  if (!arabic) return {};
  const words = quranWords(arabic);
  const pieces =
    language === 'en'
      ? wordTranslits(displayTranslit(latin ?? ''), words.length)?.map((word) => ` ${word}`)
      : cyrillicPieces(words, language);
  const dots = words.length > CUE_WORDS ? '… ' : '';
  const said = pieces?.slice(-CUE_WORDS).join('').trim();
  return {
    before: dots + words.slice(-CUE_WORDS).join(' '),
    beforeReading: said && dots + said,
  };
}

/** A text that is not an ayah: words are what has letters (quote marks and the like are not). */
function textSegment(arabic: string, translation: string): StudySegment {
  const words = arabic.split(/\s+/).filter((token) => /\p{L}/u.test(token));
  return { arabic: words.join(' '), translation, words, timings: null };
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
          language === 'en'
            ? loadTransliteration(ref.surah, controller.signal).catch(() => [] as string[])
            : ([] as string[]),
          loadWordTiming(ref.surah, controller.signal).catch(() => [] as number[][]),
        ]);
        const segments = surah.verses
          .filter((verse) => verse.numberInSurah >= ref.from && verse.numberInSurah <= ref.to)
          .map((verse) => {
            const words = quranWords(verse.arabic);
            return {
              arabic: verse.arabic,
              latin: translit[verse.numberInSurah - 1] || undefined,
              translation: verse.translation,
              ayah: verse.numberInSurah,
              words,
              timings: alignedTimings(words, timing[verse.numberInSurah - 1] ?? []),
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
          inArabic: true,
          source: `${summary ? surahName(summary) : ''} · ${range}`,
          audio: { surah: ref.surah, ayahs: segments.map((segment) => segment.ayah ?? 0) },
          ...endOf(surah.verses[ref.from - 2]?.arabic, translit[ref.from - 2], language),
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
        const words = hadithMatn(hadith.arabic);
        // The meaning begins where the Arabic does: at the words said, or with the whole hadith.
        const meaning = words === hadith.arabic ? reportOf : spokenPart;
        return {
          kind: 'hadith',
          segments: [textSegment(words, meaning(hadith.translation))],
          inArabic: true,
          source: `${name ?? ref.collection}, № ${ref.number}`,
          audio: null,
        };
      }

      const text = texts.find((item) => item.id === ref.textId);
      if (!text) return null;
      return {
        kind: 'text',
        segments: [textSegment(text.text, text.translation)],
        inArabic: isArabicText(text.text),
        source: text.title || text.source,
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
