import type { HadithCollection } from '../hadithCollections';
import type { SpokenWords } from '../spokenWords';

/**
 * Words said in the prayer, each a verbatim slice of the hadith it cites:
 * Arabic from the Arabic text, transliteration and meaning from the Russian
 * text of the same hadith (hadith-api editions). Checked by `npm run
 * verify:dhikr`. The Kyrgyz and English are the app's own plain words.
 */
export type PrayerWordId =
  | 'takbir'
  | 'sana'
  | 'taawwudh'
  | 'ruku'
  | 'sujud'
  | 'samia'
  | 'rabbana'
  | 'tahiyyat'
  | 'shahada'
  | 'salawat'
  | 'dua'
  | 'salam';

export interface PrayerWords extends SpokenWords {
  source: { collection: HadithCollection['id']; book: number; number: number };
}

export const PRAYER_WORDS: Record<PrayerWordId, PrayerWords> = {
  takbir: {
    arabic: 'اللَّهُ أَكْبَرُ',
    translitRu: 'Аллаху акбар',
    meaningRu: 'Аллах велик',
    translitEn: 'Allahu akbar',
    meaningKy: 'Аллах эң улуу',
    meaningEn: 'Allah is the Greatest',
    source: { collection: 'abudawud', book: 2, number: 730 },
  },
  sana: {
    arabic:
      'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلاَ إِلَهَ غَيْرُكَ',
    translitRu:
      'Субханака-Ллахумма, ва бихамдика, ва табарака-смука, ва та‘аля джаддука, ва ля иляха гъайрука',
    meaningRu:
      'Слава Тебе, о Аллах, и хвала Тебе, благословенно имя Твоё, превыше всего величие Твоё и нет божества достойного поклонения, кроме Тебя',
    translitEn:
      'Subhanaka-llahumma wa bihamdik, wa tabaraka-smuk, wa ta‘ala jadduk, wa la ilaha ghayruk',
    meaningKy:
      'Аллахым, Сен аруусуң, Сага мактоо болсун. Сенин атың берекелүү, улуулугуң бийик, Сенден башка сыйынууга татыктуу эч ким жок',
    meaningEn:
      'Glory and praise be to You, O Allah. Blessed is Your name, exalted is Your majesty, and there is no god worthy of worship but You',
    source: { collection: 'abudawud', book: 2, number: 776 },
  },
  taawwudh: {
    arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
    translitRu: 'А‘узу би-Лляхи мин-аш-шайтани-р-раджим',
    meaningRu: 'Прибегаю к защите Аллаха от проклятого шайтана',
    translitEn: 'A‘udhu billahi mina-sh-shaytani-r-rajim',
    meaningKy: 'Куулган шайтандан Аллахтын коргоосун сураймын',
    meaningEn: 'I seek refuge with Allah from the cursed Satan',
    source: { collection: 'bukhari', book: 78, number: 6115 },
  },
  ruku: {
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
    translitRu: 'Субхана Раббийа-ль-‘Азым',
    meaningRu: 'Пречист Господь мой Великий',
    translitEn: 'Subhana Rabbiya-l-‘Azim',
    meaningKy: 'Улуу Раббим бардык кемчиликтен аруу',
    meaningEn: 'Glory be to my Lord, the Great',
    source: { collection: 'abudawud', book: 2, number: 871 },
  },
  sujud: {
    arabic: 'سُبْحَانَ رَبِّيَ الأَعْلَى',
    translitRu: 'Субхана Раббийа-ль-А‘ля',
    meaningRu: 'Пречист Господь мой Высочайший',
    translitEn: 'Subhana Rabbiya-l-A‘la',
    meaningKy: 'Эң бийик Раббим бардык кемчиликтен аруу',
    meaningEn: 'Glory be to my Lord, the Most High',
    source: { collection: 'abudawud', book: 2, number: 871 },
  },
  samia: {
    arabic: 'سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ',
    translitRu: 'Cами‘а-Ллаху ли-ман хамидах',
    meaningRu: 'Да услышит Аллах тех, кто воздал Ему хвалу',
    translitEn: 'Sami‘a-llahu liman hamidah',
    meaningKy: 'Аллах Өзүн мактаган адамды угат',
    meaningEn: 'Allah hears the one who praises Him',
    source: { collection: 'bukhari', book: 10, number: 689 },
  },
  rabbana: {
    arabic: 'رَبَّنَا وَلَكَ الْحَمْدُ',
    translitRu: 'Раббана, ва лякаль хамд',
    meaningRu: 'Господь наш, хвала Тебе',
    translitEn: 'Rabbana wa laka-l-hamd',
    meaningKy: 'Раббибиз, мактоо Сага болсун',
    meaningEn: 'Our Lord, all praise is Yours',
    source: { collection: 'bukhari', book: 10, number: 689 },
  },
  tahiyyat: {
    arabic:
      'التَّحِيَّاتُ لِلَّهِ، وَالصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلاَمُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ، السَّلاَمُ عَلَيْنَا وَعَلَى عِبَادِ اللَّهِ الصَّالِحِينَ',
    translitRu:
      'Ат-тахиййату ли-Лляхи, ва-с-саляввату ва-т-таййибату, ас-саляму ‘аляй-кя, аййу-ха-н-наби, ва рахмату-Ллахи ва баракяту-ху, ас-саляму ‘аляй-на ва ‘аля ‘ибади-Лляхи-с-салихин',
    meaningRu:
      'Приветствия, молитвы и (всё) благое Аллаху, мир тебе, о пророк, милость Аллаха и благословения Его, мир нам и всем праведным рабам Аллаха',
    translitEn:
      'At-tahiyyatu lillahi wa-s-salawatu wa-t-tayyibat, as-salamu ‘alayka ayyuha-n-Nabiyyu wa rahmatu-llahi wa barakatuh, as-salamu ‘alayna wa ‘ala ‘ibadi-llahi-s-salihin',
    meaningKy:
      'Бардык салам, намаз жана жакшы иштер Аллахка арналат. О Пайгамбар, сага салам, Аллахтын ырайымы жана берекеси болсун. Бизге жана Аллахтын жакшы пенделерине салам болсун',
    meaningEn:
      'All greetings, prayers and good things are for Allah. Peace be upon you, O Prophet, and the mercy of Allah and His blessings. Peace be upon us and upon the righteous servants of Allah',
    source: { collection: 'bukhari', book: 10, number: 831 },
  },
  shahada: {
    arabic:
      'أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    translitRu: 'Ашхаду алля иляха илля-Ллаху ва ашхаду анна Мухаммадан ‘абду-ху ва расулю-ху',
    meaningRu:
      'Свидетельствую, что нет истинного бога, кроме Аллаха, и свидетельствую, что Мухаммад — Его раб и Его посланник',
    translitEn: 'Ashhadu an la ilaha illa-llah, wa ashhadu anna Muhammadan ‘abduhu wa rasuluh',
    meaningKy:
      'Аллахтан башка сыйынууга татыктуу эч ким жок деп күбөлүк берем, Мухаммад Анын кулу жана элчиси деп күбөлүк берем',
    meaningEn:
      'I bear witness that there is no god worthy of worship but Allah, and I bear witness that Muhammad is His servant and His Messenger',
    source: { collection: 'bukhari', book: 10, number: 831 },
  },
  salawat: {
    arabic:
      'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ، وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ، وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ',
    translitRu:
      'Аллахумма, салли ‘аля Мухаммадин ва ‘аля али Мухаммадин кя-ма салляйта ‘аля Ибрахима ва ‘аля али Ибрахима, инна-кя Хамидун, Маджид! Аллахумма, барик ‘аля Мухаммадин ва ‘аля али Мухаммадин кя-ма баракта ‘аля Ибрахима ва ‘аля али Ибрахима, инна-кя Хамидун, Маджид',
    meaningRu:
      'О Аллах, благослови Мухаммада и семейство Мухаммада, как благословил Ты семейство Ибрахима, поистине, Ты — Достойный похвалы, Славный! О Аллах, пошли благословения Мухаммаду и семейству Мухаммада, как послал Ты их семейству Ибрахима, поистине, Ты — Достойный похвалы, Славный!',
    translitEn:
      'Allahumma salli ‘ala Muhammadin wa ‘ala ali Muhammad, kama sallayta ‘ala Ibrahima wa ‘ala ali Ibrahim, innaka Hamidun Majid. Allahumma barik ‘ala Muhammadin wa ‘ala ali Muhammad, kama barakta ‘ala Ibrahima wa ‘ala ali Ibrahim, innaka Hamidun Majid',
    meaningKy:
      'Аллахым, Ибрахимге жана Ибрахимдин үй-бүлөсүнө ырайым кылганыңдай, Мухаммадга жана Мухаммаддын үй-бүлөсүнө ырайым кыл. Чынында, Сен мактоого татыктуусуң, даңктуусуң. Аллахым, Ибрахимге жана Ибрахимдин үй-бүлөсүнө береке бергениңдей, Мухаммадга жана Мухаммаддын үй-бүлөсүнө береке бер. Чынында, Сен мактоого татыктуусуң, даңктуусуң',
    meaningEn:
      'O Allah, send Your grace upon Muhammad and the family of Muhammad, as You sent it upon Ibrahim and the family of Ibrahim. You are Worthy of praise, Glorious. O Allah, bless Muhammad and the family of Muhammad, as You blessed Ibrahim and the family of Ibrahim. You are Worthy of praise, Glorious',
    source: { collection: 'bukhari', book: 60, number: 3370 },
  },
  dua: {
    arabic:
      'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ، وَارْحَمْنِي، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ',
    translitRu:
      'Аллахумма, инни залямту нафси зульман кясиран, ва ля йагфиру-з-зунуба илля Анта, фа-гфир ли магфиратан мин ‘инди-кя ва-рхам-ни, инна-кя Анта-ль-Гафуру-р-Рахиму',
    meaningRu:
      'О Аллах, я был сильно несправедлив по отношению к себе, и никто не прощает грехов, кроме Тебя. Даруй мне прощение от Тебя и будь милостив ко мне, ибо Ты — Прощающий, Милостивый',
    translitEn:
      'Allahumma inni zalamtu nafsi zulman kathiran, wa la yaghfiru-dh-dhunuba illa Ant, faghfir li maghfiratan min ‘indik, warhamni, innaka Anta-l-Ghafuru-r-Rahim',
    meaningKy:
      'Аллахым, мен өзүмө көп зулум кылдым, күнөөлөрдү Сенден башка эч ким кечирбейт. Мени Өз кечиримиң менен кечир жана мага ырайым кыл. Чынында, Сен Кечиримдүүсүң, Ырайымдуусуң',
    meaningEn:
      'O Allah, I have greatly wronged myself, and no one forgives sins but You. Grant me forgiveness from You and have mercy on me. You are the Forgiving, the Merciful',
    source: { collection: 'bukhari', book: 80, number: 6326 },
  },
  salam: {
    arabic: 'السَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
    translitRu: 'Ассаляму аляйкум ва рахмату-Ллах',
    meaningRu: 'Мир вам и милость Аллаха',
    translitEn: 'As-salamu ‘alaykum wa rahmatu-llah',
    meaningKy: 'Силерге салам жана Аллахтын ырайымы болсун',
    meaningEn: 'Peace be upon you and the mercy of Allah',
    source: { collection: 'abudawud', book: 2, number: 996 },
  },
};
