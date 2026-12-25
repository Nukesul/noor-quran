/**
 * What a question is about, worked out on the phone with plain word lists — no
 * network and no AI. It only decides where to look; every answer is then taken
 * from the app's own books, its prayer times, or an honest "not found".
 *
 * Pure and import-free: the topics, the subjects and the surahs are given in, so tests can load it directly.
 */
import type { PrayerName } from '../prayer/prayerTimes';

export type Intent =
  /** When a prayer is; `null` is the next one. */
  | { kind: 'time'; prayer: PrayerName | 'sunrise' | null }
  | { kind: 'qibla' }
  /** How to pray: the app has a guide. `rakats`: how many. */
  | { kind: 'guide'; rakats: boolean }
  /** About a product: only the "Is it halal?" section may speak of it. */
  | { kind: 'halal' }
  /** "May I…?": a scholar's to answer. The words still find ayahs on the subject. */
  | { kind: 'ruling'; words: string; topicId?: string }
  | { kind: 'verse'; surah: number; ayah?: number }
  /** Something from life, asked in one's own words: see subjects.ts. */
  | { kind: 'subject'; id: string; hadithFirst: boolean }
  | { kind: 'topic'; topicId: string; hadithFirst: boolean }
  /** `topicId`: what to fall back on when no ayah has all the words. */
  | { kind: 'words'; words: string; topicId?: string; hadithFirst: boolean }
  | { kind: 'nothing' };

/** Lower case, ё → е, punctuation to spaces (the colon of 2:153 is kept for the caller). */
function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

const PRAYER_WORDS: [PrayerName | 'sunrise', RegExp][] = [
  ['fajr', /^(багымдат|фаджр|фажр|fajr)/],
  ['dhuhr', /^(бешим|зухр|dhuhr|zuhr)/],
  ['asr', /^(аср|asr)/],
  ['maghrib', /^(шам|магриб|maghrib)/],
  ['isha', /^(куптан|иша|isha)/],
  ['sunrise', /^(восход|рассвет|sunrise)/],
];
const WHEN =
  /^(канча|качан|саат|убак|убагы|когда|скольк|время|времени|час|when|time|кийинки|следующ|next)/;
const PRAYER = /^(намаз|молитв|prayer|salah|salat)/;
const PRAYING = /^(намаз|молит|молят|помолит|pray|salah|salat|омовен|вуду|даарат|wudu|ablution)/;
const HOW = /^(как|кантип|how)$/;
const RAKATS = /^(рака+т|рек[аэе]+т|raka)/;
/** "Who is…", "what is…": with one of these beside it, the word itself is asked about. */
const ASKING = new Set(
  'кто что такой такое такая это значит ким эмне деген деген бул who what is are the mean'.split(
    ' ',
  ),
);
const BASICS: [string, RegExp][] = [
  ['allah', /^(аллах|алла$|кудай|бог$|allah|god$)/],
  ['islam', /^(ислам|islam)/],
  ['prophet', /^(мухам+[ае]д|пророк$|пайгамбар|muham+[ae]d|mohammed|prophet$)/],
];
const QIBLA = /^(кыбла|кибл|qibla|kibla)/;
const HALAL = /^(халал|халял|halal)/;
const RULING =
  /^(болобу|жарайбы|арамбы|харамбы|күнөөбү|уруксатпы|можно|разрешен|дозволен|грех|запрещен|allowed|permissible|haram|sin)$/;
const SURAH = /^(сүрө|сура|суры|суру|surah|sura)/;
const AYAH = /^(аят|ayah|ayat|verse)/;
const HADITH = /^(хадис|hadith)/;

/** Words that carry no subject of their own. */
const EMPTY = new Set(
  (
    'жөнүндө тууралуу боюнча деген дейт деп жана менен үчүн бар барбы жок эмне эмнени кайсы кандай ' +
    'кантип бул ошол мага мен табчы тап көрсөт айт куран куранда курандан китеп ' +
    'о об обо про и в во на с со к по для что как какой какие где найди найти покажи скажи есть ли ' +
    'коран коране корана можно мне это этот эта я ты он она мы вы они у от из за не ни но а так ' +
    'то же бы ли если когда почему зачем делать сделать быть стать перестать нужно надо хочу ' +
    'помоги чувствую очень меня мной себя свой своей говорит говорится сказано написано ислам исламе ' +
    'about the a an of on in is are was what which who show find me tell quran and or to for'
  ).split(' '),
);

/** Kyrgyz words of the topics; the Russian and English ones live with the topics themselves. */
export const TOPIC_WORDS_KY: Record<string, string[]> = {
  intention: ['ниет', 'ыклас'],
  prayer: ['намаз'],
  fasting: ['орозо', 'рамазан'],
  patience: ['сабыр'],
  parents: ['ата эне', 'ата-эне', 'тууган'],
  repentance: ['тообо', 'тобо', 'кечир'],
  supplication: ['дуба', 'зикир'],
  charity: ['зекет', 'садака'],
  knowledge: ['илим', 'билим'],
  manners: ['адеп', 'мүнөз', 'кулк'],
  family: ['нике', 'жубай'],
  hajj: ['ажылык', 'ажы', 'кааба'],
  hereafter: ['өлүм', 'кыямат', 'акырет'],
  paradise: ['бейиш'],
};

/** What the asker of a question needs to know about the app's books. */
export interface Books {
  topics: readonly { id: string; wordsRu: string[]; wordsEn: string[] }[];
  /** A surah's number by any of its names. */
  surahByName: (name: string) => number | null;
  versesIn: (surah: number) => number;
  /** The id of the subject from life these words are about: see subjects.ts. */
  subjectOf: (words: readonly string[]) => string | undefined;
}

/** The topic a question names, by its own words in any of the three languages. */
function topicOf(words: string[], topics: Books['topics']): string | undefined {
  const line = ` ${words.join(' ')} `;
  for (const topic of topics) {
    const names = [...(TOPIC_WORDS_KY[topic.id] ?? []), ...topic.wordsRu, ...topic.wordsEn];
    for (const name of names) {
      const exact = name.startsWith('=');
      const value = (exact ? name.slice(1) : name).replace(/[^\p{L}\p{N}]+/gu, ' ');
      if (line.includes(exact ? ` ${value} ` : ` ${value}`)) return topic.id;
    }
  }
  return undefined;
}

export function understand(
  question: string,
  { topics, surahByName, versesIn, subjectOf }: Books,
): Intent {
  const all = tokens(question);
  if (all.length === 0) return { kind: 'nothing' };
  const has = (test: RegExp) => all.some((word) => test.test(word));

  const verse = (surah: number, ayah?: number): Intent | null => {
    if (surah < 1 || surah > 114) return null;
    if (ayah === undefined) return { kind: 'verse', surah };
    return ayah >= 1 && ayah <= versesIn(surah) ? { kind: 'verse', surah, ayah } : null;
  };

  // 2:153
  const pair = /(?:^|\s)(\d{1,3})\s*[:.]\s*(\d{1,3})(?:\s|$|[?!.,])/.exec(question);
  if (pair) {
    const found = verse(Number(pair[1]), Number(pair[2]));
    if (found) return found;
  }
  if (has(SURAH)) {
    const numbers = all.filter((word) => /^\d{1,3}$/.test(word)).map(Number);
    if (numbers.length > 0) {
      const found = verse(numbers[0], has(AYAH) ? numbers[1] : undefined);
      if (found) return found;
    }
    const name = all.filter((word) => !SURAH.test(word) && !AYAH.test(word) && !/^\d/.test(word));
    const surah = name.length > 0 ? surahByName(name.join(' ')) : null;
    if (surah) return verse(surah, has(AYAH) ? numbers[0] : undefined) ?? { kind: 'verse', surah };
  }

  if (has(QIBLA)) return { kind: 'qibla' };

  const bare = all.filter((word) => !ASKING.has(word));
  if (bare.length > 0 && bare.length < all.length) {
    const basic = BASICS.find(([, test]) => bare.every((word) => test.test(word)));
    if (basic) return { kind: 'subject', id: basic[0], hadithFirst: false };
    const pair = /^(пророк|пайгамбар|prophet)$/.test(bare[0]) && bare.length === 2;
    if (pair && BASICS[2][1].test(bare[1]))
      return { kind: 'subject', id: 'prophet', hadithFirst: false };
  }

  const aboutTexts = has(AYAH) || has(HADITH);
  if (!aboutTexts) {
    if (has(RAKATS)) return { kind: 'guide', rakats: true };
    if (has(HOW) && has(PRAYING) && !has(WHEN) && !all.includes('не'))
      return { kind: 'guide', rakats: false };
    const prayer = PRAYER_WORDS.find(([, test]) => has(test))?.[0];
    if (prayer && (has(WHEN) || all.length === 1)) return { kind: 'time', prayer };
    if (/күн(дүн)? чыг/.test(all.join(' ')) && has(WHEN))
      return { kind: 'time', prayer: 'sunrise' };
    if (has(PRAYER) && has(WHEN)) return { kind: 'time', prayer: null };
    if (has(HALAL)) return { kind: 'halal' };
  }

  const subject = all.filter(
    (word) => !EMPTY.has(word) && !AYAH.test(word) && !HADITH.test(word) && !RULING.test(word),
  );
  const topicId = topicOf(subject, topics);
  if (has(RULING)) {
    return { kind: 'ruling', words: subject.join(' '), ...(topicId && { topicId }) };
  }
  const hadithFirst = has(HADITH);
  const own = subjectOf(subject);
  if (own) return { kind: 'subject', id: own, hadithFirst };
  // A topic by its name; a longer phrase of one's own is searched as it stands.
  if (topicId && subject.length <= 2) return { kind: 'topic', topicId, hadithFirst };

  if (subject.length > 0 && !aboutTexts) {
    const surah = surahByName(subject.join(' '));
    if (surah) return { kind: 'verse', surah };
  }
  const words = subject.filter((word) => word.length >= 2).join(' ');
  return words
    ? { kind: 'words', words, ...(topicId && { topicId }), hadithFirst }
    : { kind: 'nothing' };
}
