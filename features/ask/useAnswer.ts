import { useCallback, useEffect, useRef, useState } from 'react';

import { SEARCH_TOPICS, topicTitle, type SearchTopic } from '../../constants/searchTopics';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import {
  ayahsOnSubject,
  findAyahs,
  prepareQuran,
  topicTerms,
  type Found,
} from '../../services/ask/quranIndex';
import { understand } from '../../services/ask/understand';
import { usePrayerState } from '../../services/prayer/prayerStore';
import { dayTimes, nextPrayer, type DayTime } from '../../services/prayer/prayerTimes';
import { parseQuery, type Term } from '../../services/search/normalize';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';

/** What the app can say to a question. Every text in it comes from the app's own books. */
export type Answer =
  | { kind: 'time'; name: DayTime; at: Date; tomorrow: boolean; place: string }
  | { kind: 'noCity' }
  | { kind: 'qibla' }
  | { kind: 'halal' }
  | { kind: 'ruling'; ayahs: Found[]; words: string }
  | { kind: 'verse'; surah: number; ayah?: number }
  | {
      kind: 'found';
      /** The topic's name, or the words themselves. */
      about: string;
      byTopic: boolean;
      ayahs: Found[];
      /** For the hadiths, which are in one language and searched where they are stored. */
      terms: { ru: Term[]; en: Term[] };
      hadithFirst: boolean;
      known?: SearchTopic['known'];
    }
  | { kind: 'nothing' };

/** The search takes a moment on purpose: long enough to be seen, never long enough to wait for. */
const SEEN_MS = 650;

const surahByName = (name: string): number | null => findSurahs(name, SURAH_NAMES, 1)[0] ?? null;
/** Only a whole name: a word that merely begins like one is a word to look for. */
const surahByWholeName = (name: string): number | null =>
  name.length >= 3 ? surahByName(name) : null;

export function useAnswer(readsKyrgyz: boolean, first?: string) {
  const { language } = useTranslation();
  const prayer = usePrayerState();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);

  const work = useCallback(
    async (text: string): Promise<Answer> => {
      const intent = understand(text, {
        topics: SEARCH_TOPICS,
        surahByName: surahByWholeName,
        versesIn: (surah) => SURAH_INDEX[surah - 1]?.versesCount ?? 0,
      });
      const onTopic = (topicId: string, hadithFirst: boolean): Answer => {
        const topic = SEARCH_TOPICS.find((item) => item.id === topicId);
        const { ky, ru, en } = topicTerms(topicId);
        return {
          kind: 'found',
          about: topic ? topicTitle(topic, language) : text,
          byTopic: true,
          // Looked up in the translation that will be shown, so the word is there to see.
          ayahs: findAyahs(readsKyrgyz ? { ky, ru: [] } : { ky: [], ru }, false),
          terms: { ru, en },
          hadithFirst,
          known: topic?.known,
        };
      };
      switch (intent.kind) {
        case 'qibla':
        case 'halal':
        case 'nothing':
          return { kind: intent.kind };
        case 'verse':
          return { kind: 'verse', surah: intent.surah, ayah: intent.ayah };
        case 'ruling':
          return { kind: 'ruling', ayahs: ayahsOnSubject(intent.words), words: intent.words };
        case 'time': {
          if (!prayer?.place) return { kind: 'noCity' };
          const now = new Date();
          const { place, settings } = prayer;
          if (intent.prayer === null) {
            const next = nextPrayer(place, now, settings);
            return {
              kind: 'time',
              name: next.name,
              at: next.at,
              tomorrow: next.at.getDate() !== now.getDate(),
              place: place.name,
            };
          }
          const today = dayTimes(place, now, settings)[intent.prayer];
          const passed = today.getTime() <= now.getTime();
          const day = new Date(now);
          day.setDate(day.getDate() + 1);
          return {
            kind: 'time',
            name: intent.prayer,
            at: passed ? dayTimes(place, day, settings)[intent.prayer] : today,
            tomorrow: passed,
            place: place.name,
          };
        }
        case 'topic':
          await prepareQuran();
          return onTopic(intent.topicId, intent.hadithFirst);
        case 'words': {
          await prepareQuran();
          const terms = parseQuery(intent.words);
          const ayahs = findAyahs({ ky: terms, ru: terms, ar: terms }, true);
          if (ayahs.length === 0 && intent.topicId)
            return onTopic(intent.topicId, intent.hadithFirst);
          return {
            kind: 'found',
            about: intent.words,
            byTopic: false,
            ayahs,
            terms: { ru: terms, en: terms },
            hadithFirst: intent.hadithFirst,
          };
        }
      }
    },
    [language, prayer, readsKyrgyz],
  );

  const ask = useCallback(
    async (text: string, now = false) => {
      const asked = text.trim();
      if (!asked) return;
      const mine = ++run.current;
      setQuestion(asked);
      setAnswer(null);
      setBusy(true);
      const [result] = await Promise.all([
        work(asked),
        new Promise((resolve) => setTimeout(resolve, now ? 0 : SEEN_MS)),
      ]);
      // A newer question has been asked meanwhile.
      if (mine !== run.current) return;
      setAnswer(result);
      setBusy(false);
    },
    [work],
  );

  const clear = useCallback(() => {
    run.current++;
    setQuestion('');
    setAnswer(null);
    setBusy(false);
  }, []);

  // Coming back from an ayah: the same answer, without the wait.
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current || !first || !prayer) return;
    begun.current = true;
    void ask(first, true);
  }, [ask, first, prayer]);

  return { question, answer, busy, ask, clear };
}
