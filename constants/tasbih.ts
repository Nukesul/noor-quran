import type { HadithCollection } from './hadithCollections';
import type { SpokenWords } from './spokenWords';

/**
 * The tasbih's phrases and the supplications of the prophets.
 *
 * The tasbih has to work offline and instantly, so its short phrases are kept
 * here — but none is typed from memory. Each one is a verbatim slice of the
 * hadith it cites:
 *  - `arabic` is cut from the Arabic text of `arabicRef` (or `ref`);
 *  - `translitRu` and `meaningRu` are cut from the Russian text of `ref`;
 *  - the Kyrgyz and English are the app's own plain words (see `SpokenWords`);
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

export interface TasbihDhikr extends SpokenWords {
  id: string;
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
    translitEn: 'Subhan Allah',
    meaningEn: 'Glory be to Allah',
    meaningKy: 'Аллах бардык кемчиликтен аруу',
    target: 33,
    ref: MUSLIM_1352,
    arabicRef: { collection: 'bukhari', book: 80, number: 6405 },
  },
  {
    id: 'alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    translitRu: 'аль-хамду ли-Лляхи',
    meaningRu: 'Хвала Аллаху',
    translitEn: 'Al-hamdu lillah',
    meaningEn: 'All praise is for Allah',
    meaningKy: 'Аллахка мактоо болсун',
    target: 33,
    ref: MUSLIM_1352,
    arabicRef: { collection: 'bukhari', book: 80, number: 6312 },
  },
  {
    id: 'allahu-akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    translitRu: 'Аллаху Акбар',
    meaningRu: 'Аллах велик',
    translitEn: 'Allahu akbar',
    meaningEn: 'Allah is the Greatest',
    meaningKy: 'Аллах эң улуу',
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
    translitEn:
      'La ilaha illa-llahu wahdahu la sharika lah, lahu-l-mulku wa lahu-l-hamdu, wa huwa ‘ala kulli shay’in qadir',
    meaningEn:
      'There is no god worthy of worship but Allah alone, He has no partner. His is the dominion and His is the praise, and He has power over all things',
    meaningKy:
      'Жалгыз Аллахтан башка сыйынууга татыктуу эч ким жок, Анын шериги жок. Бийлик Аныкы, мактоо Ага, Ал бардык нерсеге кудуреттүү',
    target: 100,
    ref: { collection: 'bukhari', book: 80, number: 6403 },
  },
  {
    id: 'subhanallahi-wa-bihamdihi',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    translitRu: 'Субхана-Ллахи ва би-хамди-хи',
    meaningRu: 'Пречист Аллах и хвала Ему',
    translitEn: 'Subhana-llahi wa bihamdih',
    meaningEn: 'Glory and praise be to Allah',
    meaningKy: 'Аллах аруу, Ага мактоо болсун',
    target: 100,
    ref: { collection: 'bukhari', book: 80, number: 6405 },
  },
  {
    id: 'hawqala',
    arabic: 'لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ',
    translitRu: 'Ля хауля ва ля куввата илля би-Ллях',
    meaningRu: 'Нет силы и способности изменить что-либо ни у кого, кроме как от Аллаха',
    translitEn: 'La hawla wa la quwwata illa billah',
    meaningEn: 'There is no power and no strength except with Allah',
    meaningKy: 'Аллахтан башка күч да, кубат да жок',
    target: null,
    ref: { collection: 'bukhari', book: 80, number: 6409 },
  },
  {
    id: 'istighfar',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    translitRu: 'Астагфиру-Ллаха',
    meaningRu: 'Прошу Аллаха о прощении',
    translitEn: 'Astaghfiru-llah',
    meaningEn: 'I ask Allah for forgiveness',
    meaningKy: 'Аллахтан кечирим сураймын',
    target: null,
    ref: { collection: 'muslim', book: 5, number: 1334 },
  },
];

export interface ProphetDua {
  id: string;
  prophetRu: string;
  prophetKy: string;
  prophetEn: string;
  surah: number;
  from: number;
  to: number;
  /**
   * How many words of the first ayah come before the supplication itself and
   * only tell of it: «and he called in the darkness…». They are shown paler.
   */
  says?: number;
}

/** In the order of the prophets. Whole ayahs: the Quran is never cut mid-ayah. */
export const PROPHET_DUAS: readonly ProphetDua[] = [
  {
    id: 'adam',
    prophetRu: 'Адам',
    prophetKy: 'Адам',
    prophetEn: 'Adam',
    surah: 7,
    from: 23,
    to: 23,
    says: 1,
  },
  { id: 'nuh', prophetRu: 'Нух', prophetKy: 'Нух', prophetEn: 'Nuh', surah: 71, from: 28, to: 28 },
  {
    id: 'ibrahim',
    prophetRu: 'Ибрахим',
    prophetKy: 'Ибрахим',
    prophetEn: 'Ibrahim',
    surah: 14,
    from: 40,
    to: 41,
  },
  {
    id: 'yusuf',
    prophetRu: 'Юсуф',
    prophetKy: 'Юсуф',
    prophetEn: 'Yusuf',
    surah: 12,
    from: 101,
    to: 101,
  },
  {
    id: 'ayyub',
    prophetRu: 'Айюб',
    prophetKy: 'Аюб',
    prophetEn: 'Ayyub',
    surah: 21,
    from: 83,
    to: 83,
    says: 4,
  },
  {
    id: 'musa-chest',
    prophetRu: 'Муса',
    prophetKy: 'Муса',
    prophetEn: 'Musa',
    surah: 20,
    from: 25,
    to: 28,
    says: 1,
  },
  {
    id: 'musa-need',
    prophetRu: 'Муса',
    prophetKy: 'Муса',
    prophetEn: 'Musa',
    surah: 28,
    from: 24,
    to: 24,
    says: 7,
  },
  {
    id: 'sulayman',
    prophetRu: 'Сулейман',
    prophetKy: 'Сулайман',
    prophetEn: 'Sulayman',
    surah: 27,
    from: 19,
    to: 19,
    says: 5,
  },
  {
    id: 'yunus',
    prophetRu: 'Юнус',
    prophetKy: 'Юнус',
    prophetEn: 'Yunus',
    surah: 21,
    from: 87,
    to: 87,
    says: 14,
  },
  {
    id: 'zakariya',
    prophetRu: 'Закария',
    prophetKy: 'Закария',
    prophetEn: 'Zakariya',
    surah: 21,
    from: 89,
    to: 89,
    says: 4,
  },
];
