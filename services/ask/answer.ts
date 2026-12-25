/**
 * From a question to what is answered. Everything said comes from the phone:
 * answers of the app's own, ayahs of the bundled Quran, times and dates worked
 * out here. The screen only puts it into words and shows it.
 */
import { SEARCH_TOPICS, topicTitle, type SearchTopic } from '../../constants/searchTopics';
import {
  nextFeast,
  hijriOf,
  ramadanDay,
  type Coming,
  type Feast,
  type HijriDate,
} from '../prayer/hijri';
import {
  dayTimes,
  momentStatus,
  nextPrayer,
  prayerWindows,
  type DayTime,
  type MomentStatus,
  type Place,
  type PrayerName,
  type PrayerSettings,
} from '../prayer/prayerTimes';
import { checkIngredients, type Finding } from '../halal/check';
import { stemTerm, type Term } from '../search/normalize';
import {
  findAyahs,
  findNearest,
  isInQuran,
  mendQuestion,
  prepareFor,
  prepareQuran,
  topicTerms,
  type Found,
} from './quranIndex';
import { termsOf } from './stems';
import { subjectById } from './subjects';
import { SUMMARIES } from './summaries';
import { talkOf, type Act } from './talk';
import { matterOf, understand, type Intent } from './understand';
import { factsNear, isOwn, respell } from './vocabulary';

export type Answer =
  /** A greeting, thanks, "who are you": a word back. */
  | { kind: 'talk'; acts: Act[] }
  /** One of the app's own answers: see facts/. */
  | { kind: 'fact'; id: string }
  | { kind: 'guide'; rakats: boolean; prayer?: PrayerName }
  /** `until`: when a prayer's time runs out; `running`: it has begun and is not over yet. */
  | {
      kind: 'time';
      name: DayTime;
      at: Date;
      until?: Date;
      running?: boolean;
      tomorrow: boolean;
      meal?: 'suhur' | 'iftar';
      place: string;
    }
  | { kind: 'friday'; at: Date; place: string }
  /** This very moment: a prayer's time, a time not to pray, or neither. */
  | { kind: 'now'; moment: MomentStatus; place: string }
  /** What day it is by the Hijri calendar. */
  | { kind: 'today'; hijri: HijriDate }
  /** A feast ahead; `fastingDay`: Ramadan is already here, this is its day. */
  | { kind: 'feast'; feast: Feast; coming: Coming; fastingDay?: number }
  | { kind: 'noCity' }
  | { kind: 'qibla' }
  /** What is asked about, if the list of ingredients has it. */
  | { kind: 'halal'; about?: Finding }
  /** For an imam. `about`: a subject or topic whose summary says what the Quran has on it. */
  | { kind: 'ruling'; about?: string; words: string; like: string[] }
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
      /** Questions of the app's own that may have been meant, by id. */
      like: string[];
    }
  | { kind: 'nothing'; like: string[] };

export interface Reply {
  answer: Answer;
  /** The greeting before the question: answered first. */
  greeted: Act[];
  /** The question as it was understood, where a slip was put right. */
  meant?: string;
}

export interface Asker {
  language: 'ru' | 'ky' | 'en';
  /** The translation chosen for reading is the Kyrgyz one. */
  readsKyrgyz: boolean;
  prayer: { place: Place | null; settings: PrayerSettings } | null;
  now: Date;
}

/** The ayahs a summary retells, then the others. */
function led(id: string, ayahs: Found[]): Found[] {
  const first = (SUMMARIES[id]?.ayahs ?? []).map(([surah, ayah]) => ({ surah, ayah }));
  return [
    ...first,
    ...ayahs.filter((item) => !first.some((a) => a.surah === item.surah && a.ayah === item.ayah)),
  ];
}

const stems = (words: readonly string[]) =>
  words.map(stemTerm).filter((term): term is Term => term !== null);

/** Slips put right by the words of the translations. The app's own words are not slips. */
const mendByQuran = (words: string) =>
  words
    .split(/\s+/)
    .map((word) => (isOwn(word) ? word : mendQuestion(word)))
    .join(' ');

/**
 * Words with a slip of the finger put right, by the app's own words or by those
 * of the translations. `prepareQuran` must have finished.
 */
export function mendWords(words: string): string {
  const spelled = respell(words, isInQuran);
  return spelled === words ? mendByQuran(words) : spelled;
}

/**
 * What to look for in the Russian hadiths when the words are Kyrgyz: those of
 * the subject or topic they name. Null when they name none.
 */
export function russianTerms(words: string): Term[] | null {
  const { subject, topic } = matterOf(words);
  const terms = subject
    ? stems(subjectById(subject)?.hadithRu ?? [])
    : topic
      ? topicTerms(topic).ru
      : [];
  return terms.length > 0 ? terms : null;
}

function onTopic(id: string, hadithFirst: boolean, asker: Asker): Answer {
  const topic = SEARCH_TOPICS.find((item) => item.id === id)!;
  const { ky, ru, en } = topicTerms(id);
  return {
    kind: 'found',
    about: topicTitle(topic, asker.language),
    byTopic: true,
    summary: SUMMARIES[id]?.[asker.language],
    // Looked up in the translation that will be shown, so the word is there to see.
    ayahs: led(id, findAyahs(asker.readsKyrgyz ? { ky, ru: [] } : { ky: [], ru }, false)),
    terms: { ru, en },
    hadithFirst,
    known: topic.known,
    like: [],
  };
}

function onSubject(id: string, hadithFirst: boolean, { language }: Asker): Answer {
  const subject = subjectById(id)!;
  const { titleRu, titleKy, titleEn, ayahs, hadithRu, hadithEn, known } = subject;
  return {
    kind: 'found',
    about: { ru: titleRu, ky: titleKy, en: titleEn }[language],
    byTopic: true,
    summary: SUMMARIES[id]?.[language],
    ayahs: led(
      id,
      ayahs.map(([surah, ayah]) => ({ surah, ayah })),
    ),
    terms: { ru: stems(hadithRu), en: stems(hadithEn) },
    hadithFirst,
    known,
    like: [],
  };
}

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

type AskedTime = Extract<Intent, { kind: 'time' }>;

function onTime({ prayer: asked, meal }: AskedTime, { prayer, now }: Asker): Answer {
  if (!prayer?.place) return { kind: 'noCity' };
  const { place, settings } = prayer;
  const name = asked ?? nextPrayer(place, now, settings).name;
  const about = { kind: 'time', name, ...(meal && { meal }), place: place.name } as const;
  // Sunrise is a moment, and so is the end of suhur: what matters is the one ahead.
  if (name === 'sunrise' || meal === 'suhur') {
    const today = dayTimes(place, now, settings)[name];
    const tomorrow = today.getTime() <= now.getTime();
    const at = tomorrow ? dayTimes(place, addDays(now, 1), settings)[name] : today;
    return { ...about, at, tomorrow };
  }
  // A prayer lasts: the first time that is not over yet. After midnight it is still last night's Isha.
  const spans = [-1, 0, 1].map((day) => prayerWindows(place, addDays(now, day), settings)[name]);
  const { start, end } =
    spans.find(
      (span) => span.end.getTime() > now.getTime() && !(asked === null && span.start <= now),
    ) ?? spans[2];
  return {
    ...about,
    at: start,
    until: end,
    running: start.getTime() <= now.getTime(),
    tomorrow: start.getTime() > now.getTime() && start.getDate() !== now.getDate(),
  };
}

/** The Friday prayer stands in the place of Dhuhr. */
function onFriday({ prayer, now }: Asker): Answer {
  if (!prayer?.place) return { kind: 'noCity' };
  const { place, settings } = prayer;
  for (let days = (5 - now.getDay() + 7) % 7; ; days += 7) {
    const at = dayTimes(place, addDays(now, days), settings).dhuhr;
    if (at.getTime() > now.getTime()) return { kind: 'friday', at, place: place.name };
  }
}

function onDate(what: Feast | 'today', { now }: Asker): Answer {
  if (what === 'today') {
    const hijri = hijriOf(now);
    return hijri ? { kind: 'today', hijri } : { kind: 'nothing', like: [] };
  }
  const coming = nextFeast(what, now);
  if (!coming) return { kind: 'nothing', like: [] };
  const fastingDay = what === 'ramadan' ? ramadanDay(now) : null;
  return { kind: 'feast', feast: what, coming, ...(fastingDay && { fastingDay }) };
}

/** Ayahs that only come close: more of them would not be nearer. */
const NEAREST = 3;

async function work(intent: Intent, question: string, asker: Asker): Promise<Answer> {
  const like = () => factsNear(question, 3).map(({ id }) => id);
  switch (intent.kind) {
    case 'qibla':
      return { kind: 'qibla' };
    case 'halal': {
      const [about] = checkIngredients(question).findings;
      return { kind: 'halal', ...(about && { about }) };
    }
    case 'fact':
    case 'guide':
    case 'verse':
      return intent;
    case 'ruling':
      return { ...intent, like: like() };
    case 'time':
      return onTime(intent, asker);
    case 'friday':
      return onFriday(asker);
    case 'now': {
      if (!asker.prayer?.place) return { kind: 'noCity' };
      const { place, settings } = asker.prayer;
      return { kind: 'now', moment: momentStatus(place, asker.now, settings), place: place.name };
    }
    case 'date':
      return onDate(intent.what, asker);
    case 'subject':
      return onSubject(intent.id, intent.hadithFirst, asker);
    case 'topic':
      await prepareQuran();
      return onTopic(intent.topicId, intent.hadithFirst, asker);
    case 'words': {
      await prepareFor(intent.words);
      const terms = termsOf(intent.words);
      const ayahs = findAyahs(terms, true);
      if (ayahs.length === 0 && intent.topicId)
        return onTopic(intent.topicId, intent.hadithFirst, asker);
      const near = ayahs.length === 0;
      return {
        kind: 'found',
        about: intent.words,
        byTopic: false,
        ayahs: near ? findNearest(terms).slice(0, NEAREST) : ayahs,
        near,
        terms: { ru: terms.ru, en: terms.ru },
        hadithFirst: intent.hadithFirst,
        like: like(),
      };
    }
    case 'nothing':
      return { kind: 'nothing', like: like() };
  }
}

/** Whether the question itself was understood, not only its words looked for. */
const understood = ({ kind }: Intent) => kind !== 'words' && kind !== 'nothing';

/** Understands, puts slips right where it does not, and answers. */
async function answer(question: string, asker: Asker): Promise<Omit<Reply, 'greeted'>> {
  const intent = understand(question);
  if (understood(intent)) return { answer: await work(intent, question, asker) };
  await prepareQuran();
  // A slip of one of the app's own words: "намас", "закет".
  const spelled = respell(question, isInQuran);
  if (spelled !== question) {
    const again = understand(spelled);
    if (understood(again)) return { answer: await work(again, spelled, asker), meant: spelled };
  }
  if (intent.kind === 'words') {
    // A slip of a word of the translation; mended, it may turn out to be a topic.
    const mended = mendByQuran(intent.words);
    if (mended !== intent.words) {
      const again = understand(mended);
      const own = 'hadithFirst' in again ? { ...again, hadithFirst: intent.hadithFirst } : again;
      return { answer: await work(own, mended, asker), meant: mended };
    }
  }
  return { answer: await work(intent, question, asker) };
}

export async function think(question: string, asker: Asker): Promise<Reply> {
  const { acts, rest } = talkOf(question);
  if (acts.length === 0) return { ...(await answer(question, asker)), greeted: [] };
  if (rest === '') return { answer: { kind: 'talk', acts }, greeted: [] };
  const own = await answer(rest, asker);
  // Nothing after the greeting to answer: then the word was asked about, not said.
  return own.answer.kind === 'nothing'
    ? { ...(await answer(question, asker)), greeted: [] }
    : { ...own, greeted: acts };
}
