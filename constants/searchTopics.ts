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
}

export const SEARCH_TOPICS: readonly SearchTopic[] = [
  {
    id: 'intention',
    titleRu: 'Намерение и искренность',
    titleEn: 'Intention and sincerity',
    icon: 'heart',
    wordsRu: ['намерени', 'искренн', 'лицемер'],
    wordsEn: ['intention', 'sincere', 'hypocrit'],
    books: [{ collection: 'bukhari', book: 1 }],
  },
  {
    id: 'prayer',
    titleRu: 'Молитва',
    titleEn: 'Prayer',
    icon: 'sun',
    wordsRu: ['молитв', 'намаз', 'поклон'],
    wordsEn: ['prayer', 'pray', 'prostrat'],
    books: [
      { collection: 'bukhari', book: 8 },
      { collection: 'muslim', book: 4 },
      { collection: 'abudawud', book: 2 },
    ],
  },
  {
    id: 'fasting',
    titleRu: 'Пост и Рамадан',
    titleEn: 'Fasting and Ramadan',
    icon: 'moon',
    wordsRu: ['=пост', '=поста', '=посту', '=постом', 'постящ', 'постит', 'рамадан'],
    wordsEn: ['fast', 'fasting', 'ramadan'],
    books: [
      { collection: 'bukhari', book: 30 },
      { collection: 'muslim', book: 13 },
      { collection: 'abudawud', book: 14 },
    ],
  },
  {
    id: 'patience',
    titleRu: 'Терпение',
    titleEn: 'Patience',
    icon: 'shield',
    wordsRu: ['терпен', 'терпели', 'стойк'],
    wordsEn: ['patien', 'steadfast', 'persever'],
    books: [],
  },
  {
    id: 'parents',
    titleRu: 'Родители и родственники',
    titleEn: 'Parents and kin',
    icon: 'users',
    wordsRu: ['родител', '=мать', '=матери', '=отец', '=отца', 'родственн'],
    wordsEn: ['parents', 'mother', 'father', 'kinship', 'relatives'],
    books: [{ collection: 'muslim', book: 45 }],
  },
  {
    id: 'repentance',
    titleRu: 'Покаяние и прощение',
    titleEn: 'Repentance and forgiveness',
    icon: 'feather',
    wordsRu: ['покая', 'прощени', 'простит', 'прощающ'],
    wordsEn: ['repent', 'forgive', 'forgiveness'],
    books: [
      { collection: 'muslim', book: 50 },
      { collection: 'muslim', book: 48 },
    ],
  },
  {
    id: 'supplication',
    titleRu: 'Мольба (дуа) и поминание',
    titleEn: 'Supplication and remembrance',
    icon: 'star',
    wordsRu: ['мольб', 'взыва', 'поминани', 'поминай'],
    wordsEn: ['supplicat', 'invoke', 'remembrance', 'remember allah'],
    books: [
      { collection: 'bukhari', book: 80 },
      { collection: 'muslim', book: 48 },
    ],
  },
  {
    id: 'charity',
    titleRu: 'Закят и милостыня',
    titleEn: 'Zakat and charity',
    icon: 'gift',
    wordsRu: ['закят', 'милостын', 'садак', 'расходу'],
    wordsEn: ['zakat', 'charity', 'alms', 'spend'],
    books: [
      { collection: 'bukhari', book: 24 },
      { collection: 'muslim', book: 12 },
      { collection: 'abudawud', book: 9 },
    ],
  },
  {
    id: 'knowledge',
    titleRu: 'Знание',
    titleEn: 'Knowledge',
    icon: 'book',
    wordsRu: ['знани', 'мудрост', '=знают', 'обучени'],
    wordsEn: ['knowledge', 'wisdom', 'learn'],
    books: [
      { collection: 'bukhari', book: 3 },
      { collection: 'muslim', book: 47 },
      { collection: 'abudawud', book: 26 },
    ],
  },
  {
    id: 'manners',
    titleRu: 'Нрав и благонравие',
    titleEn: 'Character and manners',
    icon: 'smile',
    wordsRu: ['нрав', 'благонрав', 'вежлив', 'доброт', 'кротост'],
    wordsEn: ['manners', 'character', 'kindness', 'gentle'],
    books: [
      { collection: 'bukhari', book: 78 },
      { collection: 'muslim', book: 45 },
      { collection: 'abudawud', book: 43 },
    ],
  },
  {
    id: 'family',
    titleRu: 'Брак и семья',
    titleEn: 'Marriage and family',
    icon: 'home',
    wordsRu: ['=брак', 'брака', 'супруг', '=жена', '=жены', '=муж', '=мужа'],
    wordsEn: ['marriage', 'spouse', 'wife', 'husband'],
    books: [
      { collection: 'bukhari', book: 67 },
      { collection: 'muslim', book: 16 },
      { collection: 'abudawud', book: 12 },
    ],
  },
  {
    id: 'hajj',
    titleRu: 'Хадж и Кааба',
    titleEn: 'Hajj and the Kaaba',
    icon: 'compass',
    wordsRu: ['хадж', 'паломни', 'кааб', 'заповедн'],
    wordsEn: ['hajj', 'pilgrim', 'kaaba', 'sacred mosque'],
    books: [
      { collection: 'bukhari', book: 25 },
      { collection: 'muslim', book: 15 },
      { collection: 'abudawud', book: 11 },
    ],
  },
  {
    id: 'hereafter',
    titleRu: 'Смерть и Последний день',
    titleEn: 'Death and the Last Day',
    icon: 'clock',
    wordsRu: ['смерт', 'воскресени', 'последн', 'судн'],
    wordsEn: ['death', 'resurrection', 'last day', 'judgment'],
    books: [
      { collection: 'muslim', book: 52 },
      { collection: 'bukhari', book: 81 },
    ],
  },
  {
    id: 'paradise',
    titleRu: 'Рай',
    titleEn: 'Paradise',
    icon: 'droplet',
    wordsRu: ['=рай', '=рая', '=раю', '=раем', 'райск', '=сады', 'садах'],
    wordsEn: ['paradise', 'garden'],
    books: [{ collection: 'muslim', book: 53 }],
  },
];
