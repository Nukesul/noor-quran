import type { HadithCollection } from './hadithCollections';

/**
 * The tasbih's phrases and the supplications of the prophets.
 *
 * The tasbih has to work offline and instantly, so its short phrases are kept
 * here — but none is typed from memory. Each one is a verbatim slice of the
 * hadith it cites:
 *  - `arabic` is cut from the Arabic text of `arabicRef` (or `ref`);
 *  - `translitRu` and `meaningRu` are cut from the Russian text of `ref`;
 *  - `target` is the number that hadith gives, or null where it gives none.
 * `npm run verify:dhikr` checks all of it against the hadith-api editions.
 *
 * The prophets' supplications are Quran ayahs and are shown from the same
 * source as the Reader; only their references live here.
 */

export interface HadithRef {
  collection: HadithCollection['id'];
  book: number;
  number: number;
}

export interface TasbihDhikr {
  id: string;
  arabic: string;
  translitRu: string;
  meaningRu: string;
  target: number | null;
  ref: HadithRef;
  /** Where the Arabic words stand verbatim, when the `ref` hadith describes them instead. */
  arabicRef?: HadithRef;
}

const MUSLIM_1352: HadithRef = { collection: 'muslim', book: 5, number: 1352 };

export const TASBIH: readonly TasbihDhikr[] = [
  {
    id: 'subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    translitRu: 'Субхан-Аллах',
    meaningRu: 'Слава Аллаху',
    target: 33,
    ref: MUSLIM_1352,
    arabicRef: { collection: 'bukhari', book: 80, number: 6405 },
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    translitRu: 'аль-хамду ли-Лляхи',
    meaningRu: 'Хвала Аллаху',
    target: 33,
    ref: MUSLIM_1352,
    arabicRef: { collection: 'bukhari', book: 80, number: 6312 },
  },
  {
    id: 'allahu-akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    translitRu: 'Аллаху Акбар',
    meaningRu: 'Аллах велик',
    target: 33,
    ref: MUSLIM_1352,
    arabicRef: { collection: 'bukhari', book: 80, number: 6409 },
  },
  {
    id: 'tahlil',
    arabic:
      'لاَ إِلَهَ إِلاَّ اللَّهُ، وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهْوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ',
    translitRu:
      'Ля иляха илля-Ллаху вахда-ху ля шарикя ля-ху, ля-ху-ль-мульку, ва ля-ху-ль-хамду ва хуа ‘аля кулли шай‘ин кадир',
    meaningRu:
      'Нет бога, достойного поклонения, кроме одного лишь Аллаха, у Которого нет сотоварища, Ему принадлежит власть, Ему хвала, и Он всё может',
    target: 100,
    ref: { collection: 'bukhari', book: 80, number: 6403 },
  },
  {
    id: 'subhanallahi-wa-bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    translitRu: 'Субхана-Ллахи ва би-хамди-хи',
    meaningRu: 'Пречист Аллах и хвала Ему',
    target: 100,
    ref: { collection: 'bukhari', book: 80, number: 6405 },
  },
  {
    id: 'hawqala',
    arabic: 'لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ',
    translitRu: 'Ля хауля ва ля куввата илля би-Ллях',
    meaningRu: 'Нет силы и способности изменить что-либо ни у кого, кроме как от Аллаха',
    target: null,
    ref: { collection: 'bukhari', book: 80, number: 6409 },
  },
  {
    id: 'istighfar',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    translitRu: 'Астагфиру-Ллаха',
    meaningRu: 'Прошу Аллаха о прощении',
    target: null,
    ref: { collection: 'muslim', book: 5, number: 1334 },
  },
];

export interface ProphetDua {
  id: string;
  prophetRu: string;
  prophetEn: string;
  surah: number;
  from: number;
  to: number;
}

/** In the order of the prophets. Whole ayahs: the Quran is never cut mid-ayah. */
export const PROPHET_DUAS: readonly ProphetDua[] = [
  { id: 'adam', prophetRu: 'Адам', prophetEn: 'Adam', surah: 7, from: 23, to: 23 },
  { id: 'nuh', prophetRu: 'Нух', prophetEn: 'Nuh', surah: 71, from: 28, to: 28 },
  { id: 'ibrahim', prophetRu: 'Ибрахим', prophetEn: 'Ibrahim', surah: 14, from: 40, to: 41 },
  { id: 'yusuf', prophetRu: 'Юсуф', prophetEn: 'Yusuf', surah: 12, from: 101, to: 101 },
  { id: 'ayyub', prophetRu: 'Айюб', prophetEn: 'Ayyub', surah: 21, from: 83, to: 83 },
  { id: 'musa-chest', prophetRu: 'Муса', prophetEn: 'Musa', surah: 20, from: 25, to: 28 },
  { id: 'musa-need', prophetRu: 'Муса', prophetEn: 'Musa', surah: 28, from: 24, to: 24 },
  { id: 'sulayman', prophetRu: 'Сулейман', prophetEn: 'Sulayman', surah: 27, from: 19, to: 19 },
  { id: 'yunus', prophetRu: 'Юнус', prophetEn: 'Yunus', surah: 21, from: 87, to: 87 },
  { id: 'zakariya', prophetRu: 'Закария', prophetEn: 'Zakariya', surah: 21, from: 89, to: 89 },
];
