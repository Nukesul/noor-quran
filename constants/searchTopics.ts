import type { HadithCollection } from './hadithCollections';

/**
 * Topics for browsing. A topic is only a search: a set of words looked for in
 * the Quran translation and the hadith, plus the hadith books on the subject.
 * Nothing here is text of the Quran or hadith.
 *
 * Words: a plain word matches its forms (by stem); "=word" matches only that
 * exact word, for short words that would otherwise match too much.
 */
export interface SearchTopic {
  id: string;
  titleRu: string;
  /** Kyrgyz name of the topic (UI only; the search itself runs on the Russian or English words). */
  titleKy: string;
  titleEn: string;
  icon:
    | 'heart'
    | 'sun'
    | 'moon'
    | 'droplet'
    | 'book'
    | 'users'
    | 'gift'
    | 'shield'
    | 'star'
    | 'feather'
    | 'compass'
    | 'clock'
    | 'home'
    | 'smile';
  wordsRu: string[];
  wordsEn: string[];
  books: { collection: HadithCollection['id']; book: number }[];
  /** The hadiths the topic is known by: they go first in an answer. */
  known: readonly HadithRef[];
}

/** A hadith by its place: the collection and the number in it. */
export type HadithRef = readonly [HadithCollection['id'], number];

export const SEARCH_TOPICS: readonly SearchTopic[] = [
  {
    id: 'intention',
    titleRu: 'Намерение и искренность',
    titleKy: 'Ниет жана ыкластуулук',
    titleEn: 'Intention and sincerity',
    icon: 'heart',
    wordsRu: ['намерени', 'искренн', 'лицемер'],
    wordsEn: ['intention', 'sincere', 'hypocrit'],
    books: [{ collection: 'bukhari', book: 1 }],
    known: [
      ['bukhari', 1],
      ['bukhari', 33],
    ],
  },
  {
    id: 'prayer',
    titleRu: 'Молитва',
    titleKy: 'Намаз',
    titleEn: 'Prayer',
    icon: 'sun',
    wordsRu: ['намаз', 'молитв', 'поклон'],
    wordsEn: ['prayer', 'pray', 'prostrat'],
    books: [
      { collection: 'bukhari', book: 8 },
      { collection: 'muslim', book: 4 },
      { collection: 'abudawud', book: 2 },
    ],
    known: [
      ['bukhari', 528],
      ['muslim', 1083],
    ],
  },
  {
    id: 'fasting',
    titleRu: 'Пост и Рамадан',
    titleKy: 'Орозо жана Рамазан',
    titleEn: 'Fasting and Ramadan',
    icon: 'moon',
    wordsRu: ['=пост', '=поста', '=посту', '=постом', 'постящ', 'постит', 'рамадан'],
    wordsEn: ['fast', 'fasting', 'ramadan'],
    books: [
      { collection: 'bukhari', book: 30 },
      { collection: 'muslim', book: 13 },
      { collection: 'abudawud', book: 14 },
    ],
    known: [
      ['bukhari', 1904],
      ['bukhari', 38],
    ],
  },
  {
    id: 'patience',
    titleRu: 'Терпение',
    titleKy: 'Сабыр',
    titleEn: 'Patience',
    icon: 'shield',
    wordsRu: ['терпен', 'терпели', 'стойк'],
    // Not the bare stem: "the patient" is who is ill.
    wordsEn: ['patience', '=patiently', 'steadfast', 'persever'],
    books: [],
    known: [
      ['muslim', 7500],
      ['bukhari', 5642],
      ['bukhari', 1469],
    ],
  },
  {
    id: 'parents',
    titleRu: 'Родители и родственники',
    titleKy: 'Ата-эне жана туугандар',
    titleEn: 'Parents and kin',
    icon: 'users',
    // Not "father" and "mother": "from his father" stands in half of the chains.
    wordsRu: ['родител', 'родств', 'твоя мать', 'твой отец'],
    wordsEn: ['parents', 'kinship', 'relatives'],
    books: [{ collection: 'muslim', book: 45 }],
    known: [
      ['bukhari', 5971],
      ['bukhari', 5986],
      ['bukhari', 5973],
    ],
  },
  {
    id: 'repentance',
    titleRu: 'Покаяние и прощение',
    titleKy: 'Тообо жана кечирим',
    titleEn: 'Repentance and forgiveness',
    icon: 'feather',
    wordsRu: ['покая', 'прощени', 'простит', 'прощающ'],
    wordsEn: ['repent', 'forgive', 'forgiveness'],
    books: [
      { collection: 'muslim', book: 50 },
      { collection: 'muslim', book: 48 },
    ],
    known: [
      ['bukhari', 6309],
      ['bukhari', 6307],
      ['bukhari', 6306],
    ],
  },
  {
    id: 'supplication',
    titleRu: 'Мольба (дуа) и поминание',
    titleKy: 'Дуба жана зикир',
    titleEn: 'Supplication and remembrance',
    icon: 'star',
    wordsRu: ['мольб', 'взыва', 'поминани', 'поминай'],
    wordsEn: ['supplicat', 'invoke', 'remembrance', 'remember allah'],
    books: [
      { collection: 'bukhari', book: 80 },
      { collection: 'muslim', book: 48 },
    ],
    known: [
      ['bukhari', 6340],
      ['bukhari', 6407],
    ],
  },
  {
    id: 'charity',
    titleRu: 'Закят и милостыня',
    titleKy: 'Зекет жана садака',
    titleEn: 'Zakat and charity',
    icon: 'gift',
    wordsRu: ['закят', 'милостын', 'садак', 'расходу'],
    wordsEn: ['zakat', 'charity', 'alms', 'spend'],
    books: [
      { collection: 'bukhari', book: 24 },
      { collection: 'muslim', book: 12 },
      { collection: 'abudawud', book: 9 },
    ],
    known: [
      ['bukhari', 1442],
      ['bukhari', 1410],
      ['muslim', 6592],
    ],
  },
  {
    id: 'knowledge',
    titleRu: 'Знание',
    titleKy: 'Илим',
    titleEn: 'Knowledge',
    icon: 'book',
    wordsRu: ['знани', 'мудрост', '=знают', 'обучени'],
    wordsEn: ['knowledge', 'wisdom', 'learn'],
    books: [
      { collection: 'bukhari', book: 3 },
      { collection: 'muslim', book: 47 },
      { collection: 'abudawud', book: 26 },
    ],
    known: [
      ['bukhari', 5027],
      ['bukhari', 71],
    ],
  },
  {
    id: 'manners',
    titleRu: 'Нрав и благонравие',
    titleKy: 'Мүнөз жана адеп',
    titleEn: 'Character and manners',
    icon: 'smile',
    // Not the bare stem: "нравится" begins with it too.
    wordsRu: [
      'нравственн',
      '=нрав',
      '=нрава',
      '=нравом',
      'благонрав',
      'вежлив',
      'кротост',
      'мягкост',
    ],
    wordsEn: ['manners', '=character', 'kindness', 'gentle'],
    books: [
      { collection: 'bukhari', book: 78 },
      { collection: 'muslim', book: 45 },
      { collection: 'abudawud', book: 43 },
    ],
    known: [
      ['bukhari', 3559],
      ['bukhari', 13],
      ['bukhari', 6018],
    ],
  },
  {
    id: 'family',
    titleRu: 'Брак и семья',
    titleKy: 'Нике жана үй-бүлө',
    titleEn: 'Marriage and family',
    icon: 'home',
    wordsRu: ['=брак', 'брака', 'супруг', '=жена', '=жены', '=муж', '=мужа'],
    wordsEn: ['marriage', 'spouse', 'wife', 'husband'],
    books: [
      { collection: 'bukhari', book: 67 },
      { collection: 'muslim', book: 16 },
      { collection: 'abudawud', book: 12 },
    ],
    known: [
      ['bukhari', 5066],
      ['bukhari', 5090],
      ['bukhari', 5186],
    ],
  },
  {
    id: 'hajj',
    titleRu: 'Хадж и Кааба',
    titleKy: 'Ажылык жана Кааба',
    titleEn: 'Hajj and the Kaaba',
    icon: 'compass',
    wordsRu: ['хадж', 'паломни', 'кааб', 'заповедн'],
    wordsEn: ['hajj', 'pilgrim', 'kaaba', 'sacred mosque'],
    books: [
      { collection: 'bukhari', book: 25 },
      { collection: 'muslim', book: 15 },
      { collection: 'abudawud', book: 11 },
    ],
    known: [
      ['bukhari', 1521],
      ['bukhari', 1773],
    ],
  },
  {
    id: 'hereafter',
    titleRu: 'Смерть и Последний день',
    titleKy: 'Өлүм жана Кыямат күнү',
    titleEn: 'Death and the Last Day',
    icon: 'clock',
    wordsRu: ['смерт', 'воскресени', 'последн', 'судн'],
    wordsEn: ['death', 'resurrection', 'last day', 'judgment'],
    books: [
      { collection: 'muslim', book: 52 },
      { collection: 'bukhari', book: 81 },
    ],
    known: [
      ['bukhari', 6416],
      ['bukhari', 6514],
    ],
  },
  {
    id: 'paradise',
    titleRu: 'Рай',
    titleKy: 'Бейиш',
    titleEn: 'Paradise',
    icon: 'droplet',
    wordsRu: ['=рай', '=рая', '=раю', '=раем', 'райск', '=сады', 'садах'],
    wordsEn: ['paradise', 'garden'],
    books: [{ collection: 'muslim', book: 53 }],
    known: [
      ['bukhari', 3244],
      ['bukhari', 1896],
    ],
  },
];

/** The topic's name in the interface language. */
export function topicTitle(topic: SearchTopic, language: 'ru' | 'ky' | 'en'): string {
  return language === 'en' ? topic.titleEn : language === 'ky' ? topic.titleKy : topic.titleRu;
}
