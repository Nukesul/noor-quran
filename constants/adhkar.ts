import type { HadithCollection } from './hadithCollections';
import type { SpokenWords } from './spokenWords';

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
  /** Kyrgyz label: a plain name of the dhikr, never a retelling of its words. */
  titleKy?: string;
  titleEn: string;
  /** How many times, from the hadith. */
  count: number;
  /** How the count is made up, when it is not a single phrase (e.g. 33 + 33 + 33 + 1). */
  countNoteRu?: string;
  countNoteEn?: string;
  source: DhikrSource;
  /** For Quran readings: the hadith that teaches reading them at this time. */
  basis?: { collection: HadithCollection['id']; book: number; number: number };
  /**
   * For a hadith source: just the words to say, a verbatim slice of that hadith
   * in Arabic and Russian (see `SpokenWords` for the other languages).
   * The whole hadith stays one tap away. Checked by `npm run verify:dhikr`.
   */
  words?: SpokenWords;
}

const AYAT_AL_KURSI: DhikrSource = { kind: 'quran', surah: 2, from: 255, to: 255 };

/** The three protecting surahs, read three times morning and evening (Abu Dawud 5082). */
const QULS_MORNING_EVENING: Dhikr[] = [
  {
    id: 'ikhlas',
    titleRu: 'Сура аль-Ихлас',
    titleKy: 'Ыклас сүрөсү',
    titleEn: 'Surah Al-Ikhlas',
    count: 3,
    source: { kind: 'quran', surah: 112, from: 1, to: 4 },
    basis: { collection: 'abudawud', book: 43, number: 5082 },
  },
  {
    id: 'falaq',
    titleRu: 'Сура аль-Фаляк',
    titleKy: 'Фалак сүрөсү',
    titleEn: 'Surah Al-Falaq',
    count: 3,
    source: { kind: 'quran', surah: 113, from: 1, to: 5 },
    basis: { collection: 'abudawud', book: 43, number: 5082 },
  },
  {
    id: 'nas',
    titleRu: 'Сура ан-Нас',
    titleKy: 'Нас сүрөсү',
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
    words: {
      arabic:
        'اللَّهُمَّ أَنْتَ رَبِّي، لاَ إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَىَّ وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ',
      translitRu:
        'Аллахумма, Анта Рабби, ля иляха илля Анта, халякта-ни ва ана ‘абду-Кя, ва ана ‘аля ‘ахди-Кя ва ва‘ди-кя ма-стата‘ту. А‘узу би-Кя мин шарри ма сана‘ту, абуу ля-Кя би-ни‘мати-Кя ‘аляййа, ва абуу ля-Кя би-занби, фа-гфир ли, фа-инна-ху ля йагфиру-з-зунуба илля Анта',
      meaningRu:
        'О Аллах, Ты — Господь мой, нет божества, достойного поклонения, кроме Тебя. Ты сотворил меня, и я — Твой раб, и я придерживаюсь завета, данного Тебе по мере своих сил, и я верю в Твоё обещание. Я прибегаю к Твоей защите от зла того, что я сделал. Я признаю милости, оказанные Тобою мне, и признаю грех свой, так прости же меня, ибо, поистине, никто не прощает грехов, кроме Тебя!',
      translitEn:
        'Allahumma Anta Rabbi, la ilaha illa Ant, khalaqtani wa ana ‘abduk, wa ana ‘ala ‘ahdika wa wa‘dika ma-stata‘t. A‘udhu bika min sharri ma sana‘t, abu’u laka bini‘matika ‘alayya, wa abu’u laka bidhanbi, faghfir li, fa-innahu la yaghfiru-dh-dhunuba illa Ant',
      meaningKy:
        'Аллахым, Сен менин Раббимсиң, Сенден башка сыйынууга татыктуу эч ким жок. Мени Сен жараттың, мен Сенин кулуңмун. Күчүм жеткенче Сага берген убадамда турам, Сенин убадаңа ишенем. Кылган иштеримдин жамандыгынан Сенин коргооңду сураймын. Мага берген жакшылыгыңды моюнга алам, күнөөмдү да моюнга алам. Мени кечир, анткени күнөөлөрдү Сенден башка эч ким кечирбейт',
      meaningEn:
        'O Allah, You are my Lord, there is no god worthy of worship but You. You created me and I am Your servant. I hold to my covenant with You as best I can, and I trust Your promise. I seek refuge with You from the evil of what I have done. I acknowledge Your favour to me, and I acknowledge my sin. Forgive me, for no one forgives sins but You',
    },
  },
  {
    id: 'subhan-morning-evening',
    titleRu: '«Субхана-Ллахи ва би-хамди-хи»',
    titleEn: '“Subhana-llahi wa bi-hamdihi”',
    count: 100,
    source: { kind: 'hadith', collection: 'muslim', book: 48, number: 6843 },
    words: {
      arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
      translitRu: 'Субхана-Ллахи ва би-хамди-хи',
      meaningRu: 'Пречист Аллах и хвала Ему',
      translitEn: 'Subhana-llahi wa bihamdih',
      meaningKy: 'Аллах аруу, Ага мактоо болсун',
      meaningEn: 'Glory and praise be to Allah',
    },
  },
  {
    id: 'afini',
    titleRu: '«Аллахумма, ‘афи-ни фи бадани…»',
    titleEn: '“Allahumma, ‘afini fi badani…”',
    count: 3,
    source: { kind: 'hadith', collection: 'abudawud', book: 43, number: 5090 },
    words: {
      arabic:
        'اللَّهُمَّ عَافِنِي فِي بَدَنِي اللَّهُمَّ عَافِنِي فِي سَمْعِي اللَّهُمَّ عَافِنِي فِي بَصَرِي لاَ إِلَهَ إِلاَّ أَنْتَ',
      translitRu:
        'Аллахумма, ‘афи-ни фи бадани, Аллахумма, ‘афи-ни фи сам‘и, Аллахумма, ‘афи-ни фи басари, ля иляха илля Анта!',
      meaningRu:
        'О Аллах, избавь (от недостатков) моё тело, о Аллах, избавь (от недостатков) мой слух, о Аллах, избавь (от недостатков) моё зрение, (ибо) нет бога, достойного поклонения, кроме Тебя!',
      translitEn:
        'Allahumma ‘afini fi badani, Allahumma ‘afini fi sam‘i, Allahumma ‘afini fi basari, la ilaha illa Ant',
      meaningKy:
        'Аллахым, денеме саламаттык бер. Аллахым, кулагыма саламаттык бер. Аллахым, көзүмө саламаттык бер. Сенден башка сыйынууга татыктуу эч ким жок',
      meaningEn:
        'O Allah, keep my body well. O Allah, keep my hearing well. O Allah, keep my sight well. There is no god worthy of worship but You',
    },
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
    titleKy: 'Бакара сүрөсүнүн акыркы эки аяты',
    titleEn: 'The last two ayahs of Al-Baqarah',
    count: 1,
    source: { kind: 'quran', surah: 2, from: 285, to: 286 },
    basis: { collection: 'bukhari', book: 66, number: 5009 },
  },
  {
    id: 'quls-sleep',
    titleRu: 'Три последние суры, подув в ладони',
    titleKy: 'Акыркы үч сүрө, алаканга үйлөп',
    titleEn: 'The last three surahs, into the palms',
    count: 3,
    source: { kind: 'hadith', collection: 'bukhari', book: 66, number: 5017 },
  },
  {
    id: 'bismika-amutu',
    titleRu: '«С именем Твоим я умираю и оживаю»',
    titleKy: 'Уктаар алдындагы дуба',
    titleEn: '“In Your name I die and live”',
    count: 1,
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6312 },
    words: {
      arabic: 'بِاسْمِكَ أَمُوتُ وَأَحْيَا',
      translitRu: 'Би-сми-кя, амуту ва ахйа',
      meaningRu: 'С именем Твоим я умираю и возвращаюсь к жизни',
      translitEn: 'Bismika amutu wa ahya',
      meaningKy: 'Сенин атың менен өлөм жана тирилем',
      meaningEn: 'In Your name I die and I live',
    },
  },
  {
    id: 'bismika-rabbi',
    titleRu: '«С именем Твоим, Господи, я лёг на бок…»',
    titleKy: 'Капталга жатканда айтылуучу дуба',
    titleEn: '“In Your name, my Lord, I lie down…”',
    count: 1,
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6320 },
    words: {
      arabic:
        'بِاسْمِكَ رَبِّ وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، إِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ',
      translitRu:
        'Би-сми-Кя, Рабби, вада‘ту джанби ва би-Кя арфа‘у-ху, фа ин амсакта нафси, фа-рхам-ха, ва ин арсальта-ха, фа-хфаз-ха би-ма тахфазу би-хи ‘ибада-Кя-с-салихин!',
      meaningRu:
        'С именем Твоим, Господь мой, я улёгся на бок, и с именем Твоим я поднимусь. Если Ты заберёшь душу мою, то помилуй её, а если отпустишь, то защити её посредством того, чем защищаешь Ты Своих праведных рабов!',
      translitEn:
        'Bismika Rabbi wada‘tu janbi, wa bika arfa‘uh. In amsakta nafsi farhamha, wa in arsaltaha fahfazha bima tahfazu bihi ‘ibadaka-s-salihin',
      meaningKy:
        'Раббим, Сенин атың менен капталыма жаттым, Сенин атың менен турам. Жанымды алсаң, ага ырайым кыл. Кайра берсең, жакшы пенделериңди сактаганыңдай сакта',
      meaningEn:
        'In Your name, my Lord, I lay down on my side, and in Your name I rise. If You keep my soul, have mercy on it, and if You send it back, guard it as You guard Your righteous servants',
    },
  },
];

const WAKING: Dhikr[] = [
  {
    id: 'ahyana',
    titleRu: '«Хвала Аллаху, Который оживил нас…»',
    titleKy: 'Ойгонгондо айтылуучу дуба',
    titleEn: '“Praise be to Allah who gave us life…”',
    count: 1,
    // The same hadith as before sleep: its second half is what is said on waking.
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6312 },
    words: {
      arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
      translitRu: 'Аль-хамду ли-Лляхи-ллязи ахйана ба‘да ма аматана ва илейхи-н-нушур',
      meaningRu:
        'Хвала Аллаху, Который вернул нас к жизни после того, как упокоил нас, и к Нему [мы вернёмся] после воскрешения',
      translitEn: 'Al-hamdu lillahi-lladhi ahyana ba‘da ma amatana wa ilayhi-n-nushur',
      meaningKy:
        'Бизди өлтүргөндөн кийин тирилткен Аллахка мактоо болсун. Кайра тирилип, Ага кайтабыз',
      meaningEn:
        'Praise be to Allah, who gave us life after causing us to die, and to Him is the return',
    },
  },
];

const PRAYER: Dhikr[] = [
  {
    id: 'istighfar-salam',
    titleRu: 'Истигфар и «Аллахумма Анта-с-Салям»',
    titleKy: 'Истигфар жана «Аллахумма Анта-с-Салям»',
    titleEn: 'Istighfar and “Allahumma Anta s-Salam”',
    count: 1,
    countNoteRu: 'истигфар 3 раза, затем мольба',
    countNoteEn: 'istighfar 3 times, then the supplication',
    source: { kind: 'hadith', collection: 'muslim', book: 5, number: 1334 },
    words: {
      arabic:
        'اللَّهُمَّ أَنْتَ السَّلاَمُ وَمِنْكَ السَّلاَمُ تَبَارَكْتَ ذَا الْجَلاَلِ وَالإِكْرَامِ',
      translitRu:
        'Аллахумма Анта-с-Саляму ва мин-кя-с-саляму, табаракта, йа За-ль-джаляли ва-ль-икрам!',
      meaningRu: 'О Аллах, Ты Мир, и от Тебя мир, благословен Ты, о Обладатель величия и щедрости!',
      translitEn: 'Allahumma Anta-s-Salamu wa minka-s-salam, tabarakta dha-l-jalali wa-l-ikram',
      meaningKy:
        'Аллахым, Сен Тынчтыксың, тынчтык Сенден. Сен берекелүүсүң, улуулуктун жана кең пейилдиктин Ээсисиң',
      meaningEn:
        'O Allah, You are Peace, and from You is peace. Blessed are You, Owner of majesty and honour',
    },
  },
  {
    id: 'la-ilaha-after-salam',
    titleRu: '«Нет божества, кроме Аллаха…» после таслима',
    titleKy: '«Ля иляха илля-Ллах…» саламдан кийин',
    titleEn: '“There is no god but Allah…” after the salam',
    count: 1,
    source: { kind: 'hadith', collection: 'muslim', book: 5, number: 1338 },
    words: {
      arabic:
        'لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ اللَّهُمَّ لاَ مَانِعَ لِمَا أَعْطَيْتَ وَلاَ مُعْطِيَ لِمَا مَنَعْتَ وَلاَ يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ',
      translitRu:
        'Ля иляха илля Ллаху вахдаху ля шарикя ля-ху, ля-ху ль-мульку, ва ля-ху ль-хамду ва хува ‘аля кулли шайъин кадир! Аллахумма, ля мани’а ли-ма а’тайта, ва ля му’тыйа лима мана’та ва ля йанфа’у за-ль-джадди мин-кя ль-джадд',
      meaningRu:
        'Нет божества, достойного поклонения, кроме Аллаха, у Которого нет сотоварища. Ему принадлежит владычество, Ему хвала, и Он всё может! О Аллах, никто не лишит того, что Ты даровал, и никто не дарует того, чего Ты лишил, и бесполезным перед Тобой окажется богатство обладающего богатством',
      translitEn:
        'La ilaha illa-llahu wahdahu la sharika lah, lahu-l-mulku wa lahu-l-hamdu, wa huwa ‘ala kulli shay’in qadir. Allahumma la mani‘a lima a‘tayt, wa la mu‘tiya lima mana‘t, wa la yanfa‘u dha-l-jaddi minka-l-jadd',
      meaningKy:
        'Жалгыз Аллахтан башка сыйынууга татыктуу эч ким жок, Анын шериги жок. Бийлик Аныкы, мактоо Ага, Ал бардык нерсеге кудуреттүү. Аллахым, Сен бергенди эч ким тоспойт, Сен бербегенди эч ким бере албайт, бай адамга байлыгы Сенин алдыңда пайда бербейт',
      meaningEn:
        'There is no god worthy of worship but Allah alone, He has no partner. His is the dominion and His is the praise, and He has power over all things. O Allah, no one can withhold what You give, no one can give what You withhold, and before You wealth does not help its owner',
    },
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
    words: {
      arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
      translitRu: 'Субхана-Ллахи ва би-хамди-хи',
      meaningRu: 'Пречист Аллах и хвала Ему',
      translitEn: 'Subhana-llahi wa bihamdih',
      meaningKy: 'Аллах аруу, Ага мактоо болсун',
      meaningEn: 'Glory and praise be to Allah',
    },
  },
  {
    id: 'tahlil-100',
    titleRu: '«Ля иляха илля-Ллаху вахда-ху…»',
    titleEn: '“La ilaha illa-llahu wahdahu…”',
    count: 100,
    source: { kind: 'hadith', collection: 'bukhari', book: 80, number: 6403 },
    words: {
      arabic:
        'لاَ إِلَهَ إِلاَّ اللَّهُ، وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهْوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ',
      translitRu:
        'Ля иляха илля-Ллаху вахда-ху ля шарикя ля-ху, ля-ху-ль-мульку, ва ля-ху-ль-хамду ва хуа ‘аля кулли шай‘ин кадир',
      meaningRu:
        'Нет бога, достойного поклонения, кроме одного лишь Аллаха, у Которого нет сотоварища, Ему принадлежит власть, Ему хвала, и Он всё может',
      translitEn:
        'La ilaha illa-llahu wahdahu la sharika lah, lahu-l-mulku wa lahu-l-hamdu, wa huwa ‘ala kulli shay’in qadir',
      meaningKy:
        'Жалгыз Аллахтан башка сыйынууга татыктуу эч ким жок, Анын шериги жок. Бийлик Аныкы, мактоо Ага, Ал бардык нерсеге кудуреттүү',
      meaningEn:
        'There is no god worthy of worship but Allah alone, He has no partner. His is the dominion and His is the praise, and He has power over all things',
    },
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
