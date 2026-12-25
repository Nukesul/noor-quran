/**
 * What a question is about, worked out on the phone with plain word lists — no
 * network and no AI. It only decides where to look; every answer is then one of
 * the app's own (facts/), a retelling of ayahs (summaries.ts), a prayer time, a
 * date, or an honest "not found".
 *
 * The question is folded to plain letters first (fold.ts), so Kyrgyz typed
 * without its own letters is heard as well.
 */
import { SEARCH_TOPICS } from '../../constants/searchTopics';
import { SURAH_INDEX } from '../../constants/surahIndex';
import type { Feast } from '../prayer/hijri';
import type { PrayerName } from '../prayer/prayerTimes';
import { SURAH_NAMES } from '../search/surahNames';
import { findSurahs, foldName } from '../search/surahs';
import { factOf } from './facts';
import { fold, hear, only } from './fold';
import { subjectOf } from './subjects';

export type Intent =
  /** A question with an answer of its own: see facts/. */
  | { kind: 'fact'; id: string }
  /** When a prayer is; `null` is the next one. */
  /** `meal`: the time is asked for the sake of the fast. */
  | { kind: 'time'; prayer: PrayerName | 'sunrise' | null; meal?: 'suhur' | 'iftar' }
  /** When the Friday prayer is. */
  | { kind: 'friday' }
  /** What prayer it is now, and whether one may pray. */
  | { kind: 'now' }
  /** When a feast is, or what day it is by the Hijri calendar. */
  | { kind: 'date'; what: Feast | 'today' }
  | { kind: 'qibla' }
  /** How to pray: the app has a guide. `rakats`: how many. */
  | { kind: 'guide'; rakats: boolean; prayer?: PrayerName }
  /** About a product: only the "Is it halal?" section may speak of it. */
  | { kind: 'halal' }
  /** "May I…?" with no answer of its own: a scholar's to answer. `about`: what it touches on. */
  | { kind: 'ruling'; words: string; about?: string }
  | { kind: 'verse'; surah: number; ayah?: number }
  /** Something from life, asked in one's own words: see subjects.ts. */
  | { kind: 'subject'; id: string; hadithFirst: boolean }
  | { kind: 'topic'; topicId: string; hadithFirst: boolean }
  /** `topicId`: what to fall back on when no ayah has all the words. */
  | { kind: 'words'; words: string; topicId?: string; hadithFirst: boolean }
  | { kind: 'nothing' };

const PRAYERS: readonly (readonly [PrayerName | 'sunrise', RegExp])[] = [
  ['sunrise', hear('восход*|рассвет*|күн … чыг*|күндүн чыг*|sunrise')],
  [
    'fajr',
    hear(
      'багымдат*|бамдат*|бомдод*|бомдот*|фаджр*|фажр*|фаджир*|утренн* намаз*|намаз* утренн*|утренн* молитв*|таңкы намаз*|эртең мененки намаз*|fajr*|fajir*',
    ),
  ],
  [
    'dhuhr',
    hear(
      'бешим*|пешин*|зухр*|зухур*|обеденн* намаз*|обеденн* молитв*|полуденн* намаз*|полуденн* молитв*|түшкү намаз*|dhuhr*|zuhr*|duhr*',
    ),
  ],
  [
    'asr',
    hear(
      'аср|асра|асру|асре|асрга|асрды|асрдын|асыр намаз*|дигер*|намаздыгер*|намаздигер*|послеполуденн* намаз*|предвечерн* намаз*|предвечерн* молитв*|asr|asar',
    ),
  ],
  [
    'maghrib',
    hear(
      'шам|шамга|шамды|шамдын|магриб*|магрип*|акшам намаз*|закатн* намаз*|вечерн* намаз*|вечерн* молитв*|закат|заката|закату|күн … бат*|күндүн бат*|maghrib*|magrib*|sunset',
    ),
  ],
  ['isha', hear('куптан*|кутпан*|хуфтан*|иша|ишаа|ишу|ише|иши|isha|ishaa')],
];
const IFTAR = hear('ифтар*|разговл*|ооз ач*|ооз качан ач*|iftar');
const SUHUR = hear('сухур*|сахур*|саарлык*|ооз бекит*|ооз качан бекит*|имсак*|suhoor|suhur|sahur');
const WHAT_IS = hear(
  'что такое|что значит|что это|чем|деген эмне|эмне деген|эмне менен|what is|what are|what does|with what',
);
const FRIDAY = hear(
  'жума|жумага|жуманын|джума|джумы|джуму|пятниц*|пятничн*|jumuah|jummah|jumua|jumma|friday',
);
const PRAYER = hear('намаз*|молитв*|азан*|адзан*|prayer*|pray|salah|salat|adhan|azan|athan');
const WHEN = hear(
  'качан*|канчада*|саат канча*|саат нече*|нечеде|канча калды|канча калган|канча убак*|канча мүнөт*|канчага чейин|кайсы убакта|кайсы маалда|убактысы*|убагы*|убакты*|' +
    'когда|во сколько|до скольки|с которого часа|до которого часа|до какого часа|сколько времени|сколько осталось|через сколько|сколько минут*|сколько часов|который час|время|времена|времени|расписани*|час|' +
    'when is|when are|when does|when do|when will|when should|when can|when to|when s|what time|time|times|how long|how late|until when|schedule|кийинки*|следующ*|ближайш*|next',
);
/** "During", in which the time is not asked for. */
const DURING = / (?:во время|убагында|убактысында|убактында) /g;
/** What this very moment is: which prayer, and whether one may pray. */
const NOW = hear(
  'сейчас … намаз*|намаз* … сейчас|сейчас … молит*|молит* … сейчас|азыр … намаз*|намаз* … азыр|pray* … now|now … pray*|what prayer is it|which prayer is it',
);
const TIME_ALONE = only(
  'время|расписание|убакыт|убакты|саат канча|который час|time|times|schedule',
);
/** Words of a question, not of a phrase one remembers from an ayah. */
const ASKS = hear(
  'кто|кому|что|как|какой|какая|какое|какие|где|почему|зачем|сколько|ли|ким|кимге|эмне|эмнеге|кантип|кандай|кайда|канча|who|what|how|why|where|which|can|does|will',
);
/** The time itself is not what is asked: whether one may, what was missed, why. */
const NOT_WHEN = hear(
  'нельзя|запретн*|запрещен*|болбойт|болбогон|макрух*|макрүү*|пропуст*|проспал*|прошло|өткөрүп*|өтүп кет*|не успе*|опозда*|жетишпе*|сколько раз|канча жолу|' +
    'слыш*|услыш*|укканда|уксам|hear|зачем|почему|эмнеге|эмне үчүн|forbidden|not allowed|missed|how many times|how often|why',
);

const DAYS: readonly (readonly [Feast | 'today', RegExp])[] = [
  [
    'today',
    hear(
      'по хиджре|хиджры … сегодня|хижра боюнча|хижрий|какое … число|мусульманск* календар*|исламск* календар*|лунн* календар*|ай календар*|' +
        'бүгүн … кайсы күн|бүгүн … числ*|бүгүн … канчасы|hijri|islamic date|date today|today s date|what date is it',
    ),
  ],
  [
    'fitr',
    hear(
      'орозо айт*|ораза айт*|рамазан айт*|ураза байрам*|орозо майрам*|ид аль фитр*|ид ал фитр*|идуль фитр*|конец … рамадан*|рамадан … закончит*|рамадан … заканчива*|' +
        'рамазан … бүтөт|орозо … бүтөт|eid al fitr|eid ul fitr|end of ramadan|ramadan … end|ramadan … ends',
    ),
  ],
  [
    'adha',
    hear(
      'курман айт*|курбан айт*|курмандык айт*|курбан байрам*|курман байрам*|ид аль адха*|ид ал адха*|идуль адха*|праздник* жертв*|eid al adha|eid ul adha',
    ),
  ],
  ['arafah', hear('арафа|арафы|день арафат*|арафат күн*|арапа күн*|arafah|arafat|arafa')],
  ['ashura', hear('ашура*|ashura*')],
  [
    'newYear',
    hear(
      'новый год … хиджр*|мусульманск* новый год|исламск* новый год|хижра* жаңы жыл*|мухаррам*|islamic new year|muharram*',
    ),
  ],
  [
    'ramadan',
    hear(
      'рамадан*|рамазан*|орозо … башта*|орозо … качан|качан … орозо|орозого канча|пост … начина*|пост … начнет*|начина* … пост|начнет* … пост|начинается ураза|ураза … начина*|начало поста|когда пост|месяц поста|ramadan*|ramazan*',
    ),
  ],
];
const WHAT_DAY = hear(
  'когда|качан*|канча күн*|сколько дней|сколько осталось|через сколько|канча калды|канча калган|какого числа|какой день|в какой день|какая дата|какое число|' +
    'кайсы күн*|кайсы айда|числ*|дата|начина*|начнет*|башталат*|башталышы|закончит*|заканчива*|бүтөт|when|how many days|how long|what date|what day|начало|конец',
);
/** Its length, not its beginning. */
const LASTS = hear(
  'длится|длиться|продолжается|дней в рамадане|дней … постят*|дней … поститься|канча күнгө|рамазан канча күн|рамадан канча күн|орозо канча күн|канча күн болот|канча күн турат|канча күн созул*|канча күн … карма*|last|lasts|days in ramadan',
);
/** How long until it comes: that is its beginning again. */
const TILL = hear('калды|калган|кала|чейин|осталось|до рамадана|left|until|till');
const DAY_ALONE = only(
  'рамадан|рамазан|орозо айт|ораза айт|ураза байрам|курман айт|курбан айт|курбан байрам|арафа|день арафа|арафа күнү|ашура|день ашура|ашура күнү|мухаррам|' +
    'ramadan|eid al fitr|eid al adha|arafah|ashura|muharram|дата по хиджре',
);

const QIBLA = hear('кыбла*|кыбыла*|кибл*|qibla*|kibla*');
const SURAH = hear('сүрө*|сура|суры|суру|суре|сурой|сур|surah*|sura');
const AYAH = hear('аят*|ayah*|ayat*|verse|verses');
const HADITH = hear('хадис*|hadith*|hadis*');
/** The Throne Verse, under any of its names. */
const THRONE = hear('курси|курсий*|kursi|kursiy|kursii|аят* … трон*|аят* … престол*|throne verse');
const HOW = hear('как|кантип|кандайча|научи|научите|үйрөт*|how');
const NOT = hear('не|not');
const PRAYING = hear(
  'намаз*|молит*|молят*|молюсь|помолит*|омовен*|вуду|даарат*|pray|praying|prayer|salah|salat|wudu|ablution',
);
const RAKATS = hear(
  'сколько сунн*|сколько фарз*|канча сүннөт*|канча парз*|рака*|рекет*|рекээт*|рекаат*|рекат*|rakat*|rakah*|raka|rakaat*',
);
/** What people ask about by name alone goes with it: "что такое желатин". */
const HALAL = hear('адалбы|халал*|халял*|halal*|желатин*|gelatin*|кармин*|мирин*|mirin');
/** Allowed work and earnings: no list of ingredients knows of them. */
const NOT_FOOD = hear(
  'жумуш*|иште*|иш|иштер*|эмгек*|киреше*|акча*|тапкан*|работ*|труд*|заработ*|доход*|деньг*|бизнес*|професси*|work|job*|income|money|business|earn*',
);
/** E120, е471, "Е 330": by itself the number of an additive. */
const ADDITIVE = / [eе] ?\d{3,4}[a-f]? /;
const EATING = hear(
  'жесе|жегенге|жеш керек|ичсе|ичкенге|ичүүгө|можно … есть|можно … кушать|можно … пить|нельзя … есть|нельзя … пить|желатин*|состав|составе|продукт*|чипс*|колбас*|сосиск*|конфет*|шоколад*|жвачк*|' +
    'can … eat|can … drink|gelatin*|ingredient*|product*',
);
const FAST = hear('пост|поста|постом|рамадан*|рамазан*|ураза|уразу|орозо*|ramadan*|fasting|fast');
const RULING = hear(
  'болобу|болобы|жарайбы|арамбы|харамбы|макрүүбү|күнөөбү|уруксатпы|уруксат|парзбы|важиппи|милдеттүүбү|' +
    'можно|нельзя|разреш*|дозволен*|грех|греховно|грешно|запрещен*|харам|обязательно|обязан|обязана|обязаны|должен|должна|должны|' +
    'allowed|permissible|haram|sin|may i|can i|must i|should i|obligatory|is it ok',
);

/** Words that carry no subject of their own. */
const EMPTY = new Set(
  fold(
    'жөнүндө тууралуу боюнча деген дейт дейли деп жана менен үчүн бар барбы жок эмне эмнени эмнеси эмнелер кайсы кандай кантип кантем бул ошол мага мен менин сен сиз ' +
      'табчы тап көрсөт көрсөтчү ач аччы ачып айт айтчы айтып айткан айтылган айтылат берчи бериңиз бер керек болот болсо болуш кылуу кылам кылса кылсам куран куранда курандан курандын китеп китепте ' +
      'о об обо про и в во на с со к по для что чем как какой какая какие какое где найди найдите найти покажи покажите открой откройте скажи расскажи расскажите объясни объясните ' +
      'есть ли коран коране корана кораном мне это этот эта эти я ты он она мы вы они у от из за не ни но а так такое такой такая такие то же бы если когда почему зачем делать сделать быть стать перестать ' +
      'нужно надо хочу хочется помоги помогите чувствую очень меня мной себя свой своей своего своим мой моя мое мои мою моего моей моим ваш наш ' +
      'говорит говорится говорить сказано написано пишет ислам исламе исламу пожалуйста сколько все весь много мало сегодня сейчас просто именно вообще еще уже там тут здесь кто кого кому чего чему ' +
      'about the a an of on in is are was were what which who whom how why when where do does did can could should i you he she we they it my your me show find open tell quran and or to for with from please say says said there this that',
  ).split(' '),
);
/** What is asked about a surah: it opens at its beginning all the same. */
const OF_SURAH = new Set(
  fold(
    'пайдасы пайда мааниси маанисин котормосу котормосун касиети сообу текст перевод значение смысл достоинство достоинства польза читать слушать аудио транскрипция транслит ' +
      'толук толугу полностью скачать benefit benefits meaning translation text full audio read listen',
  ).split(' '),
);
/** Nobody asks an imam whether one may repent or call on Allah: these are answered as they stand. */
const ALWAYS_GOOD = new Set([
  'repentance',
  'hope',
  'supplication',
  'patience',
  'thanks',
  'trust',
  'knowledge',
  'parents',
  'manners',
]);
/** "Who is…", "peace be upon him": around the thing asked about. */
const AROUND = new Set([
  ...fold('ким значит означает мир ему ага салам болсун mean means peace be upon him').split(' '),
  ...[...EMPTY].filter((word) => !/^(ислам|исламе|исламу)$/.test(word)),
]);

/** The three things everything else is about; each has a summary of its own. */
const BASICS: readonly (readonly [string, RegExp])[] = [
  ['allah', only('аллах|аллаха|аллахе|аллаху|аллах таала|всевышний|бог|боге|кудай|allah|god')],
  ['islam', only('ислам|исламе|ислам дини|дин ислам|религия ислам|islam')],
  [
    'prophet',
    only(
      'пророк|пророке|пророка|пайгамбар|пайгамбарыбыз|мухаммад|мухаммед|мухамед|мухамад|мухаммаде|пророк мухаммад|пророк мухаммед|пророке мухаммаде|мухаммад пайгамбар|мухаммед пайгамбар|пайгамбар мухаммад|' +
        'prophet|muhammad|mohammed|prophet muhammad|prophet mohammed',
    ),
  ],
];

/** Kyrgyz words of the topics, looked for in the Kyrgyz translation; the others live with the topics. */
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

/** How a topic is named by people, beyond the words it is searched by. */
const TOPIC_ASKED: Record<string, string> = {
  intention: 'показух*|эки жүздүү*',
  prayer: 'салят*|намаз*',
  fasting: 'посте|поститься|ураза|уразу|уразы|ораза*',
  patience: 'терпет*|терплю|чыда*|patient',
  parents:
    'мать|матери|матерью|отец|отца|mother*|father*|мама|маму|маме|мамы|папа|папу|папе|отцу|эне|энем*|ата|атам*|апа|апам*|mom|dad',
  repentance: 'каять*|раскаив*|раскаян*',
  supplication: 'дуа|зикр*|dua|duas|dhikr',
  charity: 'пожертвован*|благотвор*|щедр*|жадн*|скуп*|сараң*|берешен*|generous*|greedy|stingy',
  knowledge: 'наук*|science',
  manners:
    'нравы|нравов|доброт*|character*|уважени*|уважать|характер*|сылык*|боорукер*|respect*|polite*',
  family: 'семь*|семей*|жене|женой|мужу|мужем|свадьб*|үй бүлө*|күйөө*|family|wedding|marry',
  hajj: '',
  hereafter: 'умереть|умру|умирать|умрем|загробн*|вечност*|өлөм|өлсөм|dying|die',
  paradise: 'раем|райск*|джаннат*|жаннат*|jannah|heaven',
};

let topics: { id: string; test: RegExp }[] | null = null;

/** The topic a question names, by its words in any of the three languages. */
function topicOf(line: string): string | undefined {
  topics ??= SEARCH_TOPICS.map(({ id, wordsRu, wordsEn }) => {
    const own = [...(TOPIC_WORDS_KY[id] ?? []), ...wordsRu, ...wordsEn].map((word) =>
      word.startsWith('=') ? word.slice(1) : `${word.replace(/-/g, ' ')}*`,
    );
    return { id, test: hear([...own, TOPIC_ASKED[id]].filter(Boolean).join('|')) };
  });
  return topics.find(({ test }) => test.test(line))?.id;
}

/** Whether this is the topic's own name, whole, as the app lists it: however long, it means that topic. */
function isNameOf(topicId: string, words: readonly string[]): boolean {
  const topic = SEARCH_TOPICS.find(({ id }) => id === topicId);
  if (!topic) return false;
  return [topic.titleRu, topic.titleKy, topic.titleEn].some(
    (title) =>
      wordsOf(title)
        .map(fold)
        .filter((word) => !EMPTY.has(word))
        .join(' ') === words.join(' '),
  );
}

/** Lower case, punctuation to spaces: the words as they were typed. */
function wordsOf(text: string): string[] {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

/** What is worth looking for in the texts: the words without "about", "what", "show me". */
export function wordsToFind(text: string): string {
  const words = wordsOf(text);
  const telling = words.filter((word) => !EMPTY.has(fold(word)));
  return (telling.length > 0 ? telling : words).join(' ');
}

/** The subject or topic these words name, whatever is asked about it. */
export function matterOf(text: string): { subject?: string; topic?: string } {
  const about = line(wordsOf(text).map(fold));
  return { subject: subjectOf(about)?.id, topic: topicOf(about) };
}

/** After the word "surah" any part of a name will do. */
const surahLike = (name: string): number | null =>
  name.length >= 3 ? (findSurahs(name, SURAH_NAMES, 1)[0] ?? null) : null;

/** By itself only a whole name, or most of one: "муль" is not yet Al-Mulk. */
function surahNamed(name: string): number | null {
  const own = foldName(name);
  if (own.length < 3) return null;
  const found = SURAH_NAMES.find(({ names }) =>
    names.some((one) => {
      const full = foldName(one);
      return (
        full === own || (own.length >= 5 && full.startsWith(own) && own.length >= full.length * 0.7)
      );
    }),
  );
  return found?.number ?? (own.length >= 4 ? (findSurahs(name, SURAH_NAMES, 1)[0] ?? null) : null);
}

const line = (words: readonly string[]) => (words.length > 0 ? ` ${words.join(' ')} ` : ' ');

/** Answers that are themselves about ayahs and hadiths: "how many ayahs are there". */
const ABOUT_TEXTS = new Set([
  'hadith',
  'sunnah',
  'quran',
  'quranNumbers',
  'learnQuran',
  'memorize',
  'touchQuran',
  'oldQuran',
  'amulet',
  'appOffline',
  'appBookmarks',
  'appFont',
]);

export function understand(question: string): Intent {
  const typed = wordsOf(question);
  if (typed.length === 0) return { kind: 'nothing' };
  const plain = typed.map(fold);
  const all = line(plain);
  const has = (test: RegExp) => test.test(all);

  // Someone in trouble goes before everything.
  const care = factOf(question, true);
  if (care) return { kind: 'fact', id: care.id };

  const verse = (surah: number, ayah?: number): Intent | null => {
    const summary = SURAH_INDEX[surah - 1];
    if (!summary) return null;
    if (ayah === undefined) return { kind: 'verse', surah };
    return ayah >= 1 && ayah <= summary.versesCount ? { kind: 'verse', surah, ayah } : null;
  };

  // 2:153, but not half past five.
  const pair = /(?:^|[\s(«"])(\d{1,3})\s*[:.]\s*(\d{1,3})(?:[\s?!.,)»"]|$)/.exec(question);
  if (pair && !has(WHEN) && !has(PRAYER)) {
    const found = verse(Number(pair[1]), Number(pair[2]));
    if (found) return found;
  }
  if (has(THRONE)) return { kind: 'verse', surah: 2, ayah: 255 };
  if (has(SURAH)) {
    const numbers = plain.filter((word) => /^\d{1,3}$/.test(word)).map(Number);
    if (numbers.length > 0) {
      const found = verse(numbers[0], has(AYAH) ? numbers[1] : undefined);
      if (found) return found;
    }
    const name = typed.filter((_, i) => {
      const own = line([plain[i]]);
      return !SURAH.test(own) && !AYAH.test(own) && !/^\d/.test(plain[i]);
    });
    const bareName = name.filter((word) => !EMPTY.has(fold(word)) && !OF_SURAH.has(fold(word)));
    const surah =
      name.length > 0 ? (surahLike(name.join(' ')) ?? surahLike(bareName.join(' '))) : null;
    if (surah) return verse(surah, has(AYAH) ? numbers[0] : undefined) ?? { kind: 'verse', surah };
  }

  if (has(QIBLA)) return { kind: 'qibla' };

  const subjects = (words: readonly string[]) =>
    words.filter((_, i) => {
      const own = line([plain[i]]);
      return !EMPTY.has(plain[i]) && !AYAH.test(own) && !HADITH.test(own) && !RULING.test(own);
    });
  /** What the question is about, as typed. */
  const left = subjects(typed);
  /** Ayahs or hadiths on something: the books themselves are asked for. */
  const texts = (has(AYAH) || has(HADITH)) && left.length > 0;
  const bare = line(plain.filter((word) => !AROUND.has(word)));

  if (!texts) {
    const day = DAYS.find(([, test]) => has(test))?.[0];
    if (
      day === 'today' ||
      (day &&
        ((has(WHAT_DAY) && !has(NOT_WHEN) && (!has(LASTS) || has(TILL))) || DAY_ALONE.test(bare)))
    )
      return { kind: 'date', what: day };

    const prayer = PRAYERS.find(([, test]) => has(test))?.[0];
    const named = prayer === 'sunrise' ? undefined : prayer;
    if (has(RAKATS)) {
      // Taraweeh, witr, "I forgot how many": those have answers of their own.
      const fact = factOf(question);
      if (fact) return { kind: 'fact', id: fact.id };
      return { kind: 'guide', rakats: true, ...(named && { prayer: named }) };
    }
    if (has(NOW) && !has(NOT_WHEN)) return { kind: 'now' };
    const when = WHEN.test(all.replace(DURING, ' ')) && !has(NOT_WHEN);
    // Iftar and suhur are named in one word or two, and "what is iftar" is no question of time.
    const byName = (name: RegExp) =>
      has(name) &&
      !has(WHAT_IS) &&
      all
        .replace(name, ' ')
        .split(' ')
        .filter((word) => word && !AROUND.has(word) && !PRAYER.test(line([word]))).length === 0;
    // The prayer's name and nothing else is asked for its time too.
    const alone = plain.filter((word) => !AROUND.has(word) && !PRAYER.test(line([word]))).length;
    const byItself = alone <= (prayer === 'sunrise' ? 2 : 1);
    if (has(FRIDAY) && when) return { kind: 'friday' };
    if (has(IFTAR) && (when || byName(IFTAR)))
      return { kind: 'time', prayer: 'maghrib', meal: 'iftar' };
    if (has(SUHUR) && (when || byName(SUHUR)))
      return { kind: 'time', prayer: 'fajr', meal: 'suhur' };
    if (prayer && (when || (byItself && !has(HOW)))) return { kind: 'time', prayer };
    if (TIME_ALONE.test(bare) || (has(PRAYER) && when)) return { kind: 'time', prayer: null };
  }

  const fact = factOf(question);
  if (fact && (!texts || ABOUT_TEXTS.has(fact.id))) return { kind: 'fact', id: fact.id };

  if (!texts) {
    const basic = BASICS.find(([, test]) => test.test(bare));
    if (basic) return { kind: 'subject', id: basic[0], hadithFirst: false };
    const prayer = PRAYERS.find(([, test]) => has(test))?.[0];
    if (has(HOW) && (has(PRAYING) || (prayer && prayer !== 'sunrise')) && !has(NOT))
      return {
        kind: 'guide',
        rakats: false,
        ...(prayer && prayer !== 'sunrise' && { prayer }),
      };
    if (
      (has(HALAL) && !has(NOT_FOOD)) ||
      has(ADDITIVE) ||
      (has(RULING) && has(EATING) && !has(FAST))
    )
      return { kind: 'halal' };
  }

  const named = subjects(plain);
  const about = line(named);
  const topicId = topicOf(about);
  const subject = subjectOf(about)?.id;
  const near = subject ?? topicId;
  if (has(RULING) && !texts && !(near && ALWAYS_GOOD.has(near))) {
    return { kind: 'ruling', words: left.join(' '), ...(near && { about: near }) };
  }
  const hadithFirst = has(HADITH);
  if (subject) return { kind: 'subject', id: subject, hadithFirst };
  // A topic by its name, or a question about it; a longer phrase is searched as it stands.
  if (topicId && (left.length <= 2 || has(ASKS) || isNameOf(topicId, named)))
    return { kind: 'topic', topicId, hadithFirst };

  if (left.length > 0 && !texts) {
    const surah = surahNamed(left.join(' ')) ?? surahNamed(typed.join(' '));
    if (surah) return { kind: 'verse', surah };
  }
  const words = left.filter((word) => word.length >= 2).join(' ');
  return words
    ? { kind: 'words', words, ...(topicId && { topicId }), hadithFirst }
    : { kind: 'nothing' };
}

const LOOKED_FOR = new Set<Intent['kind']>(['words', 'topic', 'subject', 'verse', 'nothing']);

/** Whether the helper would answer this in words of its own, rather than look for it in the texts. */
export const isQuestion = (text: string): boolean => !LOOKED_FOR.has(understand(text).kind);
