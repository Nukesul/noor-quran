import { useCallback, useEffect, useRef, useState } from 'react';

import { SEARCH_TOPICS, topicTitle, type SearchTopic } from '../../constants/searchTopics';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import {
  ayahsOnSubject,
  findAyahs,
  findNearest,
  mendQuestion,
  prepareQuran,
  topicTerms,
  type Found,
} from '../../services/ask/quranIndex';
import { subjectOf, SUBJECTS } from '../../services/ask/subjects';
import { SUMMARIES } from '../../services/ask/summaries';
import { talkOf, type Act } from '../../services/ask/talk';
import { understand, type Books } from '../../services/ask/understand';
import { usePrayerState } from '../../services/prayer/prayerStore';
import { dayTimes, nextPrayer, type DayTime } from '../../services/prayer/prayerTimes';
import { parseQuery, stemTerm, type Term } from '../../services/search/normalize';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';

/** What the app can say to a question. Every text in it comes from the app's own books. */
export type Answer =
  /** A greeting, thanks, "who are you": a word back. */
  | { kind: 'talk'; acts: Act[] }
  | { kind: 'guide'; rakats: boolean }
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
      /** No ayah has every word: these only come closest. */
      near?: boolean;
      byTopic: boolean;
      /** The answer in words; the ayahs it retells stand first. */
      summary?: string;
      ayahs: Found[];
      /** For the hadiths, which are in one language and searched where they are stored. */
      terms: { ru: Term[]; en: Term[] };
      hadithFirst: boolean;
      known?: SearchTopic['known'];
    }
  | { kind: 'nothing' };

/** The ayahs a summary retells, then the others. */
function led(id: string, ayahs: Found[]): Found[] {
  const first = (SUMMARIES[id]?.ayahs ?? []).map(([surah, ayah]) => ({ surah, ayah }));
  return [
    ...first,
    ...ayahs.filter((item) => !first.some((a) => a.surah === item.surah && a.ayah === item.ayah)),
  ];
}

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
  /** The greeting before a question: answered first. */
  const [greeted, setGreeted] = useState<Act[]>([]);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);

  const work = useCallback(
    async (text: string): Promise<Answer> => {
      const books = {
        topics: SEARCH_TOPICS,
        subjectOf: (words: readonly string[]) => subjectOf(words)?.id,
        surahByName: surahByWholeName,
        versesIn: (surah: number) => SURAH_INDEX[surah - 1]?.versesCount ?? 0,
      } satisfies Books;
      let intent = understand(text, books);
      if (intent.kind === 'words') {
        // Plain words may hold a slip; mended, they may turn out to be a topic.
        await prepareQuran();
        const mended = mendQuestion(intent.words);
        if (mended !== intent.words) {
          const again = understand(mended, books);
          if ('hadithFirst' in again) intent = { ...again, hadithFirst: intent.hadithFirst };
        }
      }
      const onTopic = (topicId: string, hadithFirst: boolean): Answer => {
        const topic = SEARCH_TOPICS.find((item) => item.id === topicId);
        const { ky, ru, en } = topicTerms(topicId);
        return {
          kind: 'found',
          about: topic ? topicTitle(topic, language) : text,
          byTopic: true,
          summary: SUMMARIES[topicId]?.[language],
          // Looked up in the translation that will be shown, so the word is there to see.
          ayahs: led(topicId, findAyahs(readsKyrgyz ? { ky, ru: [] } : { ky: [], ru }, false)),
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
        case 'guide':
          return { kind: 'guide', rakats: intent.rakats };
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
        case 'subject': {
          const subject = SUBJECTS.find((item) => item.id === intent.id)!;
          const stems = (words: readonly string[]) =>
            words.map(stemTerm).filter((term): term is Term => term !== null);
          return {
            kind: 'found',
            about:
              language === 'en'
                ? subject.titleEn
                : language === 'ky'
                  ? subject.titleKy
                  : subject.titleRu,
            byTopic: true,
            summary: SUMMARIES[subject.id]?.[language],
            ayahs: led(
              subject.id,
              subject.ayahs.map(([surah, ayah]) => ({ surah, ayah })),
            ),
            terms: { ru: stems(subject.hadithRu), en: stems(subject.hadithEn) },
            hadithFirst: intent.hadithFirst,
            known: subject.known,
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
            ayahs: ayahs.length > 0 ? ayahs : findNearest(terms),
            near: ayahs.length === 0,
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
      setGreeted([]);
      setBusy(true);
      const { acts, rest } = talkOf(asked);
      const reply = async (): Promise<{ answer: Answer; greeted: Act[] }> => {
        if (acts.length === 0) return { answer: await work(asked), greeted: [] };
        if (rest === '') return { answer: { kind: 'talk', acts }, greeted: [] };
        const own = await work(rest);
        // Nothing after the greeting to answer: then the word was asked about, not said.
        return own.kind === 'nothing'
          ? { answer: await work(asked), greeted: [] }
          : { answer: own, greeted: acts };
      };
      const [result] = await Promise.all([
        reply(),
        new Promise((resolve) => setTimeout(resolve, now ? 0 : SEEN_MS)),
      ]);
      // A newer question has been asked meanwhile.
      if (mine !== run.current) return;
      setAnswer(result.answer);
      setGreeted(result.greeted);
      setBusy(false);
    },
    [work],
  );

  const clear = useCallback(() => {
    run.current++;
    setQuestion('');
    setAnswer(null);
    setGreeted([]);
    setBusy(false);
  }, []);

  // Coming back from an ayah: the same answer, without the wait.
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current || !first || !prayer) return;
    begun.current = true;
    void ask(first, true);
  }, [ask, first, prayer]);

  return { question, answer, greeted, busy, ask, clear };
}
