import type { HadithCollection } from './hadithCollections';

/**
 * Adhkar — remembrance for the morning, the evening, sleep, waking and after
 * prayer.
 *
 * Nothing here is religious text. Each entry points at where its words are:
 * a range of ayahs (shown from the same Quran source as the Reader) or one
 * hadith by its number in the hadith-api editions, shown as published. Every
 * reference below was checked against the Russian and Arabic text of that
 * edition: the hadith really is the one the title says, and the count comes
 * from the hadith itself, not from habit.
 *
 * Only what these editions contain is listed. Well-known adhkar whose hadith is
 * missing from the Russian editions (several from Abu Dawud and at-Tirmidhi)
 * are left out rather than typed in from memory. Hadiths from Abu Dawud carry
 * their grades on screen, since scholars differ on some of them.
 */

export type AdhkarCategoryId = 'morning' | 'evening' | 'sleep' | 'waking' | 'prayer' | 'day';

export type DhikrSource =
  | { kind: 'quran'; surah: number; from: number; to: number }
  | { kind: 'hadith'; collection: HadithCollection['id']; book: number; number: number };

export interface Dhikr {
  id: string;
  titleRu: string;
  titleEn: string;
  /** How many times, from the hadith. */
  count: number;
  /** How the count is made up, when it is not a single phrase (e.g. 33 + 33 + 33 + 1). */
  countNoteRu?: string;
  countNoteEn?: string;
  source: DhikrSource;
  /** For Quran readings: the hadith that teaches reading them at this time. */
  basis?: { collection: HadithCollection['id']; book: number; number: number };
}

const AYAT_AL_KURSI: DhikrSource = { kind: 'quran', surah: 2, from: 255, to: 255 };

/** The three protecting surahs, read three times morning and evening (Abu Dawud 5082). */
const QULS_MORNING_EVENING: Dhikr[] = [
  {
    id: 'ikhlas',
    titleRu: 'Сура аль-Ихлас',
    titleEn: 'Surah Al-Ikhlas',
    count: 3,
    source: { kind: 'quran', surah: 112, from: 1, to: 4 },
    basis: { collection: 'abudawud', book: 43, number: 5082 },
  },
  {
    id: 'falaq',
    titleRu: 'Сура аль-Фаляк',
    titleEn: 'Surah Al-Falaq',
    count: 3,
    source: { kind: 'quran', surah: 113, from: 1, to: 5 },
    basis: { collection: 'abudawud', book: 43, number: 5082 },
  },
  {
    id: 'nas',
    titleRu: 'Сура ан-Нас',
    titleEn: 'Surah An-Nas',
    count: 3,
    source: { kind: 'quran', surah: 114, from: 1, to: 6 },
    basis: { collection: 'abudawud', book: 43, number: 5082 },
  },
];

const MORNING_EVENING: Dhikr[] = [
  ...QULS_MORNING_EVENING,
  {
    id: 'sayyid-istighfar',
    titleRu: 'Сайид аль-истигфар',
    titleEn: 'Sayyid al-Istighfar',
    count: 1,
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6306 },
  },
  {
    id: 'afini',
    titleRu: '«Аллахумма, ‘афи-ни фи бадани…»',
    titleEn: '“Allahumma, ‘afini fi badani…”',
    count: 3,
    source: { kind: 'hadith', collection: 'abudawud', book: 43, number: 5090 },
  },
];

const SLEEP: Dhikr[] = [
  {
    id: 'kursi-sleep',
    titleRu: 'Аят аль-Курси',
    titleEn: 'Ayat al-Kursi',
    count: 1,
    source: AYAT_AL_KURSI,
    basis: { collection: 'bukhari', book: 59, number: 3275 },
  },
  {
    id: 'baqara-end',
    titleRu: 'Два последних аята суры аль-Бакара',
    titleEn: 'The last two ayahs of Al-Baqarah',
    count: 1,
    source: { kind: 'quran', surah: 2, from: 285, to: 286 },
    basis: { collection: 'bukhari', book: 66, number: 5009 },
  },
  {
    id: 'quls-sleep',
    titleRu: 'Три последние суры, подув в ладони',
    titleEn: 'The last three surahs, into the palms',
    count: 3,
    source: { kind: 'hadith', collection: 'bukhari', book: 66, number: 5017 },
  },
  {
    id: 'bismika-amutu',
    titleRu: '«С именем Твоим я умираю и оживаю»',
    titleEn: '“In Your name I die and live”',
    count: 1,
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6312 },
  },
  {
    id: 'bismika-rabbi',
    titleRu: '«С именем Твоим, Господи, я лёг на бок…»',
    titleEn: '“In Your name, my Lord, I lie down…”',
    count: 1,
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6320 },
  },
];

const WAKING: Dhikr[] = [
  {
    id: 'ahyana',
    titleRu: '«Хвала Аллаху, Который оживил нас…»',
    titleEn: '“Praise be to Allah who gave us life…”',
    count: 1,
    // The same hadith as before sleep: its second half is what is said on waking.
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6312 },
  },
];

const PRAYER: Dhikr[] = [
  {
    id: 'istighfar-salam',
    titleRu: 'Истигфар и «Аллахумма Анта-с-Салям»',
    titleEn: 'Istighfar and “Allahumma Anta s-Salam”',
    count: 1,
    countNoteRu: 'истигфар 3 раза, затем мольба',
    countNoteEn: 'istighfar 3 times, then the supplication',
    source: { kind: 'hadith', collection: 'muslim', book: 5, number: 1334 },
  },
  {
    id: 'la-ilaha-after-salam',
    titleRu: '«Нет божества, кроме Аллаха…» после таслима',
    titleEn: '“There is no god but Allah…” after the salam',
    count: 1,
    source: { kind: 'hadith', collection: 'muslim', book: 5, number: 1338 },
  },
  {
    id: 'tasbih-33',
    titleRu: 'Тасбих, тахмид, такбир',
    titleEn: 'Tasbih, tahmid, takbir',
    count: 100,
    countNoteRu: '33 + 33 + 33 + 1',
    countNoteEn: '33 + 33 + 33 + 1',
    source: { kind: 'hadith', collection: 'muslim', book: 5, number: 1352 },
  },
];

const DAY: Dhikr[] = [
  {
    id: 'subhanallah-100',
    titleRu: '«Субхана-Ллахи ва би-хамди-хи»',
    titleEn: '“Subhana-llahi wa bi-hamdihi”',
    count: 100,
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6405 },
  },
  {
    id: 'tahlil-100',
    titleRu: '«Ля иляха илля-Ллаху вахда-ху…»',
    titleEn: '“La ilaha illa-llahu wahdahu…”',
    count: 100,
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6403 },
  },
];

export interface AdhkarCategory {
  id: AdhkarCategoryId;
  icon: 'sunrise' | 'sunset' | 'moon' | 'sun' | 'clock' | 'repeat';
  items: readonly Dhikr[];
}

export const ADHKAR_CATEGORIES: readonly AdhkarCategory[] = [
  { id: 'morning', icon: 'sunrise', items: MORNING_EVENING },
  { id: 'evening', icon: 'sunset', items: MORNING_EVENING },
  { id: 'sleep', icon: 'moon', items: SLEEP },
  { id: 'waking', icon: 'sun', items: WAKING },
  { id: 'prayer', icon: 'clock', items: PRAYER },
  { id: 'day', icon: 'repeat', items: DAY },
];

/** Which list fits the hour: morning until midday, evening from late afternoon, sleep at night. */
export function categoryForHour(hour: number): AdhkarCategoryId {
  if (hour >= 4 && hour < 12) return 'morning';
  if (hour >= 15 && hour < 21) return 'evening';
  if (hour >= 21 || hour < 4) return 'sleep';
  return 'day';
}
