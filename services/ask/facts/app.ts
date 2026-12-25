import type { Fact } from './types';

/** Learning, and the app itself: what is where. */
export const APP_FACTS: readonly Fact[] = [
  {
    id: 'learnQuran',
    q: [
      'Как научиться читать Коран?',
      'Куран окууну кантип үйрөнөм?',
      'How do I learn to read the Quran?',
    ],
    a: [
      'Начните с букв: раздел «Арабские буквы» учит узнавать, произносить и писать их, потом соединять в слова. Хватит десяти минут в день, а учитель в мечети поправит звуки. Лучший из вас тот, кто изучает Коран и учит ему других (Бухари, 5027).',
      'Тамгалардан баштаңыз: «Араб тамгалары» бөлүмү аларды таанууну, айтууну, жазууну, анан сөз кылып бириктирүүнү үйрөтөт. Күнүнө он мүнөт жетет, ал эми мечиттеги устат үндөрүңүздү оңдойт. Силердин эң жакшыңар — Куранды үйрөнүп, башкага үйрөткөнүңөр (Бухари, 5027).',
      'Start with the letters: the “Arabic letters” section teaches you to know, say and write them, then to join them into words. Ten minutes a day is enough, and a teacher at the mosque will correct your sounds. The best of you are those who learn the Quran and teach it (Bukhari, 5027).',
    ],
    asked: [
      'научиться|научится|учиться|учить|выучить|изуча*|начать|освоить|как читать|уметь|үйрөн*|үйрөт*|кантип оку*|learn*|study|start reading|how … read',
      'коран|корана|куран|куранды|куранча|арабск* букв*|арабски* алфавит*|алфавит|алифба*|буквы|читать по арабски|араб тамга*|арабча оку*|тамга*|quran|arabic letter*|arabic alphabet|arabic script',
    ],
    not: 'сур*|сүрө*|наизусть|жатта*|surah*|by heart|memori*',
    whole:
      'алиф ба|арабский алфавит|арабские буквы|араб тамгалары|араб алфавити|arabic alphabet|arabic letters|таджвид|тажвид|тажвит|tajweed|tajwid',
    open: 'course',
    next: ['memorize', 'quranNumbers'],
  },
  {
    id: 'memorize',
    q: ['Как выучить суру?', 'Сүрөнү кантип жаттайм?', 'How do I memorise a surah?'],
    a: [
      'По одному аяту: послушайте, повторите, потом скажите без подсказки, а завтра вспомните снова. «Учёба» ведёт по этим шагам и сама напоминает, что пора повторить. Начните с Аль-Фатихи и коротких сур в конце Корана.',
      'Бирден аят: угуңуз, кайталаңыз, анан карабай айтыңыз, эртеси кайра эстеңиз. «Окуу» бөлүмү ушул кадамдар менен алып барып, качан кайталоону өзү эскертет. Аль-Фатиха менен Курандын аягындагы кыска сүрөлөрдөн баштаңыз.',
      'One ayah at a time: listen, repeat, then say it without looking, and recall it again tomorrow. “Learn” leads you through these steps and reminds you when to review. Start with Al-Fatihah and the short surahs at the end of the Quran.',
    ],
    asked:
      'выучить … сур*|выучить наизусть|учить сур*|учить наизусть|заучива*|заучить|запомнить … сур*|запомнить … аят*|наизусть|хифз*|хафиз*|жатта*|memoris*|memoriz*|hifz|hafiz|by heart|learn … surah*',
    open: 'hifz',
    next: ['learnQuran', 'startPrayer'],
  },
  {
    id: 'mosque',
    q: ['Где ближайшая мечеть?', 'Жакынкы мечит кайда?', 'Where is the nearest mosque?'],
    a: [
      'Карты мечетей в приложении нет, но карта вашего телефона её знает: нажмите кнопку ниже. Время намаза и направление киблы для вашего города есть здесь.',
      'Колдонмодо мечиттердин картасы жок, бирок телефонуңуздун картасы билет: төмөнкү баскычты басыңыз. Шаарыңыздын намаз убактысы менен кыбыласы бул жерде бар.',
      'The app has no map of mosques, but your phone’s map knows them: tap the button below. Prayer times and the qibla for your city are here.',
    ],
    asked:
      'где … мечеть|где … мечети|ближайш* мечет*|найти мечеть|мечеть рядом|мечети рядом|мечеть … адрес|адрес мечети|мечит … кайда|мечит кайсы|жакынкы мечит*|мечит* тап*|жакын … мечит|намазкана*|where … mosque|nearest mosque|mosque near*|mosques near*|find … mosque',
    not: 'кроме мечети|мечиттен башка|besides',
    open: 'map',
    next: ['friday', 'fiveTimes'],
  },
  {
    id: 'appFont',
    q: ['Как увеличить буквы?', 'Тамгаларды кантип чоңойтом?', 'How do I make the letters bigger?'],
    a: [
      'Откройте любую суру и нажмите «Текст» внизу: там кнопки «−» и «+» для арабского текста и для перевода. Остальные надписи растут вместе с размером шрифта в настройках телефона.',
      'Каалаган сүрөнү ачып, ылдыйдагы «Текст» дегенди басыңыз: ал жерде араб тексти жана котормо үчүн «−» менен «+» баскычтары бар. Калган жазуулар телефондун жөндөөлөрүндөгү шрифт менен чогуу чоңоёт.',
      'Open any surah and tap “Text” at the bottom: there are “−” and “+” buttons for the Arabic and for the translation. All other text grows with the font size in your phone’s settings.',
    ],
    asked:
      'размер шрифта|шрифт*|увеличить … букв*|увеличить … текст|увеличить … шрифт|крупне* … текст|крупны* … шрифт|буквы … маленьк*|мелк* … текст|мелкие буквы|плохо вижу|не вижу буквы|тамга* … чоңойт*|тамга* … кичине*|жазуу* … чоңойт*|жазуу* … кичине*|шрифтти|font size|bigger text|larger text|bigger letters|bigger font|text size|letters bigger|text bigger|too small',
    open: 'quran',
    next: ['appLanguage'],
  },
  {
    id: 'appLanguage',
    q: ['Как сменить язык?', 'Тилди кантип алмаштырам?', 'How do I change the language?'],
    a: [
      'Откройте «Настройки», первый раздел — «Язык»: кыргызча, русский, English. Перевод Корана выбирают там же, чуть ниже.',
      '«Жөндөөлөр» бөлүмүн ачыңыз, биринчиси — «Тил»: кыргызча, русский, English. Курандын котормосу да ошол жерде, ылдыйраакта тандалат.',
      'Open “Settings”; the first section is “Language”: кыргызча, русский, English. The Quran translation is chosen there too, a little lower.',
    ],
    asked:
      'сменить язык|поменять язык|изменить язык|язык приложения|на кыргызск* язык*|на русск* язык*|перевод корана … сменить|сменить перевод|поменять перевод|тилди … алмаш*|тилди … өзгөрт*|тилин … алмаш*|тилин … өзгөрт*|колдонмо* … тил*|кыргызча кыл*|орусча кыл*|котормону … алмаш*|change … language|app language|change … translation|switch … language',
    not: 'намаз*|молит*|молиться|коран*|куран*|хадис*|pray*|quran|hadith*',
    open: 'settings',
    next: ['appFont'],
  },
  {
    id: 'appCity',
    q: ['Как сменить город?', 'Шаарды кантип алмаштырам?', 'How do I change my city?'],
    a: [
      'Откройте «Город и расчёт» и начните писать название: время намаза и кибла сразу посчитаются для него. Там же выбирают способ расчёта и мазхаб для Асра.',
      '«Шаар жана эсептөө» бөлүмүн ачып, шаардын атын жаза баштаңыз: намаз убактысы менен кыбыла ошол замат ага эсептелет. Эсептөө ыкмасы жана аср үчүн мазхаб да ошол жерде.',
      'Open “City and calculation” and start typing the name: prayer times and the qibla are worked out for it at once. The calculation method and the school for Asr are there too.',
    ],
    asked:
      'сменить город|поменять город|изменить город|другой город|мой город|выбрать город|неправильн* время намаза|неверн* время намаза|время намаза … неправильн*|время намаза … неверн*|время … не совпада*|шаарды … алмаш*|шаарды … өзгөрт*|шаарды … танда*|башка шаар*|намаз* … убакт* … туура эмес|убакыт* туура эмес|change … city|choose … city|wrong … prayer time*|prayer times … wrong|my city|different city',
    open: 'prayerSetup',
    next: ['appNotify'],
  },
  {
    id: 'appNotify',
    q: [
      'Как включить напоминание о намазе?',
      'Намаз эскертмесин кантип күйгүзөм?',
      'How do I turn on prayer reminders?',
    ],
    a: [
      'На экране «Сегодня» нажмите на нужный намаз и включите «Напоминание»: телефон сообщит, когда наступит время. Если не приходит, разрешите уведомления для Noor Quran в настройках телефона.',
      '«Бүгүн» экранында керектүү намазды басып, «Эскертүү» дегенди күйгүзүңүз: убакыт киргенде телефон билдирет. Келбесе, телефондун жөндөөлөрүнөн Noor Quran үчүн билдирмелерге уруксат бериңиз.',
      'On the “Today” screen tap a prayer and turn “Reminder” on: your phone will tell you when its time comes. If nothing arrives, allow notifications for Noor Quran in the phone’s settings.',
    ],
    asked:
      'включить … уведомлени*|включить … напоминани*|отключить … уведомлени*|отключить … напоминани*|выключить … уведомлени*|выключить … напоминани*|уведомлени* … не приход*|напоминани* … не приход*|не приход* … уведомлени*|не приход* … напоминани*|напоминани* о намазе|уведомлени* о намазе|звук азана|включить азан|эскертме*|эскертүү*|билдирме*|азан* … күйгүз*|reminder*|notification*|turn on … adhan|adhan sound',
    next: ['appCity', 'fajrHard'],
  },
  {
    id: 'appBookmarks',
    q: ['Где мои закладки?', 'Белгилерим кайда?', 'Where are my bookmarks?'],
    a: [
      'Кнопка ниже откроет их. Чтобы добавить новую, нажмите на аят при чтении и выберите «Добавить в закладки».',
      'Төмөнкү баскыч аларды ачат. Жаңысын кошуш үчүн окуп жатканда аятты басып, «Белгилерге кошуу» тандаңыз.',
      'The button below opens them. To add one, tap an ayah while reading and choose “Add to bookmarks”.',
    ],
    asked:
      'закладк*|сохраненн* аят*|сохранить аят|избранн* аят*|избранное|белгилерим*|белгилер кайда|кайда … белгилер|белгиленген*|белгиге кош*|сакталган аят*|аятты сакта*|bookmark*|saved ayah*|save … ayah|favourite*|favorite*',
    whole: 'белгилер|белги',
    open: 'bookmarks',
    next: ['appFont'],
  },
  {
    id: 'appUpdate',
    q: ['Как обновить приложение?', 'Колдонмону кантип жаңыртам?', 'How do I update the app?'],
    a: [
      'Когда выходит новая версия, на экране «Сегодня» появляется карточка с кнопкой «Обновить». Проверить самому: «Настройки», внизу «Проверить обновления». Прогресс сохраняется.',
      'Жаңы версия чыкканда «Бүгүн» экранында «Жаңыртуу» баскычы бар карта пайда болот. Өзүңүз текшерүү үчүн: «Жөндөөлөр», ылдыйда «Жаңыртууну текшерүү». Прогресс сакталат.',
      'When a new version is out, a card with an “Update” button appears on the “Today” screen. To check yourself: “Settings”, “Check for updates” at the bottom. Your progress stays.',
    ],
    asked:
      'обновить приложение|обновлени* приложени*|новая версия|новую версию|как обновить|как обновит*|скачать обновлени*|колдонмону … жаңырт*|жаңы версия*|жаңыртуу*|update … app|new version|app update|check … updates',
    open: 'settings',
    next: ['appOffline'],
  },
  {
    id: 'appOffline',
    q: ['Работает ли без интернета?', 'Интернетсиз иштейби?', 'Does it work offline?'],
    a: [
      'Да: Коран с переводом, время намаза, кибла и этот помощник работают без интернета. Он нужен для голоса чтеца, для хадисов и азкаров в первый раз, для проверки штрихкода и обновления. Голос для коротких сур можно скачать заранее в «Настройках».',
      'Ооба: Куран котормосу менен, намаз убактысы, кыбыла жана ушул жардамчы интернетсиз иштейт. Интернет кыраатчынын үнүнө, хадистер менен зикирлерди биринчи ачууга, штрихкодду текшерүүгө жана жаңыртууга керек. Кыска сүрөлөрдүн үнүн «Жөндөөлөрдөн» алдын ала жүктөп койсо болот.',
      'Yes: the Quran with its translation, prayer times, the qibla and this helper work offline. The internet is needed for the reciter’s voice, for hadiths and adhkar the first time, for checking a barcode and for updates. The voice for the short surahs can be downloaded ahead in “Settings”.',
    ],
    asked:
      'без интернета|офлайн*|оффлайн*|нужен ли интернет|нужен интернет|интернет нужен|интернетсиз*|интернет керек*|интернет жок*|offline|without internet|need … internet|no internet',
    open: 'settings',
    next: ['appUpdate'],
  },
];
