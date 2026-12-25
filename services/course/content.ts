/**
 * The reading course: letters, marks, tajweed rules and the lesson order.
 *
 * Letters, mark names and rule descriptions are alphabet and tajweed facts,
 * written here. No Quran word or ayah is written here: examples are found in
 * the source text (data/course/ayahs.json) by services/course/examples.ts.
 *
 * Self-contained (no runtime imports) so node:test can load it directly.
 */

export type Lang = 'ru' | 'ky' | 'en';
export type Localized = Record<Lang, string>;

export interface Letter {
  char: string;
  name: Localized;
  /** How it sounds: by a word one knows, or by what the mouth does. No terms. */
  sound: Localized;
  /** False for the six letters that never join the letter after them. */
  joinsForward: boolean;
}

const L = (
  char: string,
  ru: string,
  ky: string,
  en: string,
  soundRu: string,
  soundKy: string,
  soundEn: string,
  joinsForward = true,
): Letter => ({
  char,
  name: { ru, ky, en },
  sound: { ru: soundRu, ky: soundKy, en: soundEn },
  joinsForward,
});

export const LETTERS: Letter[] = [
  L(
    'ا',
    'Алиф',
    'Алиф',
    'Alif',
    'долгое «аа»; в начале слова бывает «а», «и» или «у»',
    'узун «аа»; сөздүн башында «а», «и» же «у» болот',
    'a long “aa”; at the start of a word “a”, “i” or “u”',
    false,
  ),
  L('ب', 'Ба', 'Ба', 'Bā', '«б», как в слове «брат»', '«б», «бала» сөзүндөгүдөй', '“b” as in book'),
  L('ت', 'Та', 'Та', 'Tā', '«т», как в слове «там»', '«т», «темир» сөзүндөгүдөй', '“t” as in tea'),
  L(
    'ث',
    'Са',
    'Са',
    'Thā',
    'кончик языка между зубами, и скажите «с»',
    'тилдин учун тиштердин арасына коюп «с» деңиз',
    '“th” as in think',
  ),
  L(
    'ج',
    'Джим',
    'Жим',
    'Jīm',
    '«дж», как в слове «джинсы»',
    '«ж», «жол» сөзүндөгүдөй',
    '“j” as in jam',
  ),
  L(
    'ح',
    'Ха',
    'Ха',
    'Ḥā',
    '«х» шёпотом из горла: так дышат на стекло',
    'тамактан чыккан шыбыр «х»: айнекке дем бүркөндөй',
    'a whispered “h” from the throat, as when fogging a glass',
  ),
  L(
    'خ',
    'Хо',
    'Хо',
    'Khā',
    'хриплое «х», как в слове «храп»',
    'кырылдаган «х», «хан» сөзүндөгүдөй',
    'a rough “kh”, as in Scottish loch',
  ),
  L(
    'د',
    'Даль',
    'Дал',
    'Dāl',
    '«д», как в слове «дело»',
    '«д», «дептер» сөзүндөгүдөй',
    '“d” as in door',
    false,
  ),
  L(
    'ذ',
    'Заль',
    'Зал',
    'Dhāl',
    'кончик языка между зубами, и скажите «з»',
    'тилдин учун тиштердин арасына коюп «з» деңиз',
    '“th” as in this',
    false,
  ),
  L(
    'ر',
    'Ро',
    'Ро',
    'Rā',
    '«р», как в слове «рыба»',
    '«р», «ырыс» сөзүндөгүдөй',
    'a rolled “r”',
    false,
  ),
  L(
    'ز',
    'Зайн',
    'Зайн',
    'Zāy',
    '«з», как в слове «зима»',
    '«з», «зер» сөзүндөгүдөй',
    '“z” as in zoo',
    false,
  ),
  L(
    'س',
    'Син',
    'Син',
    'Sīn',
    '«с», как в слове «семь»',
    '«с», «сен» сөзүндөгүдөй',
    '“s” as in sun',
  ),
  L(
    'ش',
    'Шин',
    'Шин',
    'Shīn',
    '«ш», как в слове «шар»',
    '«ш», «шаар» сөзүндөгүдөй',
    '“sh” as in ship',
  ),
  L(
    'ص',
    'Сод',
    'Сод',
    'Ṣād',
    'толстое «с»: язык поднят назад, рот полный',
    'жоон «с»: тилдин түбү көтөрүлөт, ооз толуп чыгат',
    'a heavy “s”: the back of the tongue is raised',
  ),
  L(
    'ض',
    'Дод',
    'Дод',
    'Ḍād',
    'толстое «д»: край языка у коренных зубов',
    'жоон «д»: тилдин капталы азуу тиштерге тиет',
    'a heavy “d”: the side of the tongue meets the molars',
  ),
  L(
    'ط',
    'То',
    'То',
    'Ṭā',
    'толстое «т»: язык поднят назад, рот полный',
    'жоон «т»: тилдин түбү көтөрүлөт, ооз толуп чыгат',
    'a heavy “t”: the back of the tongue is raised',
  ),
  L(
    'ظ',
    'Зо',
    'Зо',
    'Ẓā',
    'толстое «з», кончик языка между зубами',
    'жоон «з», тилдин учу тиштердин арасында',
    'a heavy “th” as in this',
  ),
  L(
    'ع',
    'Айн',
    'Айн',
    'ʿAyn',
    'сжатое горло и голос; русскими буквами пишем «ъ»',
    'тамак кысылып чыккан үн; кириллицада «ъ» деп жазабыз',
    'a voice from a tightened throat',
  ),
  L(
    'غ',
    'Гойн',
    'Гойн',
    'Ghayn',
    'мягкое картавое «г», будто полощете горло',
    'жумшак кырылдаган «г», «агай» сөзүндөгүдөй',
    'like a French “r”, as when gargling',
  ),
  L(
    'ف',
    'Фа',
    'Фа',
    'Fā',
    '«ф», как в слове «флаг»',
    '«ф», «ферма» сөзүндөгүдөй',
    '“f” as in fish',
  ),
  L(
    'ق',
    'Коф',
    'Коф',
    'Qāf',
    'глубокое «к» у самого корня языка',
    'терең «к», «кыз» сөзүндөгүдөй',
    'a deep “k” from the root of the tongue',
  ),
  L(
    'ك',
    'Каф',
    'Каф',
    'Kāf',
    'лёгкое «к», как в слове «кино»',
    'жеңил «к», «көл» сөзүндөгүдөй',
    '“k” as in key',
  ),
  L(
    'ل',
    'Лям',
    'Лам',
    'Lām',
    'лёгкое «л», как в слове «лес»',
    'жеңил «л», «бел» сөзүндөгүдөй',
    'a light “l” as in leaf',
  ),
  L(
    'م',
    'Мим',
    'Мим',
    'Mīm',
    '«м», как в слове «мама»',
    '«м», «мал» сөзүндөгүдөй',
    '“m” as in moon',
  ),
  L(
    'ن',
    'Нун',
    'Нун',
    'Nūn',
    '«н», как в слове «нос»',
    '«н», «нан» сөзүндөгүдөй',
    '“n” as in nose',
  ),
  L(
    'ه',
    'Хэ',
    'Хэ',
    'Hā',
    'лёгкое «х», как вздох: «ах»',
    'жеңил «х», үшкүргөндөй: «ах»',
    'a light “h”, like a sigh',
  ),
  L(
    'و',
    'Вав',
    'Вав',
    'Wāw',
    '«в» круглыми губами; бывает долгим «уу»',
    'эринди тегеректеп айткан «в»; кээде узун «уу»',
    '“w” as in water; sometimes a long “oo”',
    false,
  ),
  L(
    'ي',
    'Йа',
    'Йа',
    'Yā',
    '«й», как в слове «йод»; бывает долгим «ии»',
    '«й», «ай» сөзүндөгүдөй; кээде узун «ии»',
    '“y” as in yes; sometimes a long “ee”',
  ),
];

export type MarkId =
  | 'fatha'
  | 'kasra'
  | 'damma'
  | 'sukun'
  | 'shadda'
  | 'fathatan'
  | 'kasratan'
  | 'dammatan'
  | 'smallAlif'
  | 'maddah';

export interface Mark {
  id: MarkId;
  /** The mark as it appears in the text. */
  char: string;
  name: Localized;
  what: Localized;
  /** The mark on a letter, and how that is read. */
  sample: string;
  reads: Localized;
}

export const MARKS: Mark[] = [
  {
    id: 'fatha',
    char: 'َ',
    name: { ru: 'Фатха', ky: 'Фатха', en: 'Fatha' },
    what: {
      ru: 'чёрточка над буквой — читается «а»',
      ky: 'тамганын үстүндөгү сызыкча — «а» деп окулат',
      en: 'a stroke above — reads “a”',
    },
    sample: 'بَ',
    reads: { ru: 'ба', ky: 'ба', en: 'ba' },
  },
  {
    id: 'kasra',
    char: 'ِ',
    name: { ru: 'Кясра', ky: 'Кясра', en: 'Kasra' },
    what: {
      ru: 'чёрточка под буквой — читается «и»',
      ky: 'тамганын астындагы сызыкча — «и» деп окулат',
      en: 'a stroke below — reads “i”',
    },
    sample: 'بِ',
    reads: { ru: 'би', ky: 'би', en: 'bi' },
  },
  {
    id: 'damma',
    char: 'ُ',
    name: { ru: 'Дамма', ky: 'Дамма', en: 'Damma' },
    what: {
      ru: 'запятая над буквой — читается «у»',
      ky: 'тамганын үстүндөгү үтүр — «у» деп окулат',
      en: 'a little waw above — reads “u”',
    },
    sample: 'بُ',
    reads: { ru: 'бу', ky: 'бу', en: 'bu' },
  },
  {
    id: 'sukun',
    char: 'ْ',
    name: { ru: 'Сукун', ky: 'Сукун', en: 'Sukun' },
    what: {
      ru: 'кружок над буквой — буква без гласной',
      ky: 'тамганын үстүндөгү тегерек — үнсүз тамга',
      en: 'a small circle — the letter has no vowel',
    },
    sample: 'أَبْ',
    reads: { ru: 'аб', ky: 'аб', en: 'ab' },
  },
  {
    id: 'shadda',
    char: 'ّ',
    name: { ru: 'Шадда', ky: 'Шадда', en: 'Shadda' },
    what: {
      ru: 'знак «w» над буквой — буква удваивается',
      ky: '«w» белгиси — тамга эки эсе окулат',
      en: 'the “w” sign — the letter is doubled',
    },
    sample: 'أَبَّ',
    reads: { ru: 'абба', ky: 'абба', en: 'abba' },
  },
  {
    id: 'fathatan',
    char: 'ً',
    name: { ru: 'Танвин фатха', ky: 'Танвин фатха', en: 'Tanwin fatha' },
    what: {
      ru: 'две чёрточки над буквой — «ан»',
      ky: 'үстүндө эки сызыкча — «ан»',
      en: 'two strokes above — “an”',
    },
    sample: 'بً',
    reads: { ru: 'бан', ky: 'бан', en: 'ban' },
  },
  {
    id: 'kasratan',
    char: 'ٍ',
    name: { ru: 'Танвин кясра', ky: 'Танвин кясра', en: 'Tanwin kasra' },
    what: {
      ru: 'две чёрточки под буквой — «ин»',
      ky: 'астында эки сызыкча — «ин»',
      en: 'two strokes below — “in”',
    },
    sample: 'بٍ',
    reads: { ru: 'бин', ky: 'бин', en: 'bin' },
  },
  {
    id: 'dammatan',
    char: 'ٌ',
    name: { ru: 'Танвин дамма', ky: 'Танвин дамма', en: 'Tanwin damma' },
    what: {
      ru: 'двойная дамма над буквой — «ун»',
      ky: 'үстүндө кош дамма — «ун»',
      en: 'double damma — “un”',
    },
    sample: 'بٌ',
    reads: { ru: 'бун', ky: 'бун', en: 'bun' },
  },
  {
    id: 'smallAlif',
    char: 'ٰ',
    name: { ru: 'Маленький алиф', ky: 'Кичине алиф', en: 'Small alif' },
    what: {
      ru: 'маленький алиф над буквой — долгое «а», хотя большого алифа нет',
      ky: 'үстүндөгү кичине алиф — чоң алиф жок болсо да узун «а»',
      en: 'a small alif above — a long “a” without a written alif',
    },
    sample: 'بَٰ',
    reads: { ru: 'баа', ky: 'баа', en: 'baa' },
  },
  {
    id: 'maddah',
    char: 'ٓ',
    name: { ru: 'Мадда', ky: 'Мадда', en: 'Maddah' },
    what: {
      ru: 'волна над буквой — гласная тянется дольше обычного',
      ky: 'үстүндөгү толкун — үндүү кадимкиден узунураак созулат',
      en: 'a wave above — the vowel is held longer than usual',
    },
    sample: 'مَآ',
    reads: { ru: 'мааа', ky: 'мааа', en: 'maaa' },
  },
];

/** Rules as named in quran-tajweed (data/course/tajweed-source.json). */
export type RuleId =
  | 'madd_2'
  | 'hamzat_wasl'
  | 'lam_shamsiyyah'
  | 'silent'
  | 'qalqalah'
  | 'ghunnah'
  | 'idghaam_ghunnah'
  | 'idghaam_no_ghunnah'
  | 'ikhfa'
  | 'iqlab'
  | 'ikhfa_shafawi'
  | 'idghaam_shafawi'
  | 'madd_munfasil'
  | 'madd_muttasil'
  | 'madd_6'
  | 'madd_246';

export interface Rule {
  id: RuleId;
  name: Localized;
  what: Localized;
  /** Colour of the rule in the text. */
  color: string;
}

export const RULES: Rule[] = [
  {
    id: 'madd_2',
    color: '#B07A2A',
    name: { ru: 'Естественное удлинение', ky: 'Табигый созуу', en: 'Natural madd' },
    what: {
      ru: 'алиф после фатхи, вав после даммы, йа после кясры — гласная тянется на два счёта',
      ky: 'фатхадан кийин алиф, даммадан кийин вав, кясрадан кийин йа — үндүү эки эсе созулат',
      en: 'alif after fatha, waw after damma, ya after kasra — the vowel is held for two counts',
    },
  },
  {
    id: 'hamzat_wasl',
    color: '#8A8A8A',
    name: { ru: 'Хамзат-васль', ky: 'Хамзат-васл', en: 'Hamzat al-wasl' },
    what: {
      ru: 'алиф с маленькой «с» наверху — читается только в начале чтения, в середине пропускается',
      ky: 'үстүндө кичине «с» бар алиф — окуунун башында гана окулат, ортодо түшүп калат',
      en: 'alif with a small sad on top — read only when you start from it, skipped in the middle',
    },
  },
  {
    id: 'lam_shamsiyyah',
    color: '#8A8A8A',
    name: { ru: 'Солнечная лям', ky: 'Күн лам', en: 'Sun lam' },
    what: {
      ru: 'лям артикля «аль» не читается, следующая буква удваивается',
      ky: '«аль» артиклинин ламы окулбайт, кийинки тамга эки эсе окулат',
      en: 'the lam of “al” is silent and the next letter is doubled',
    },
  },
  {
    id: 'silent',
    color: '#8A8A8A',
    name: { ru: 'Непроизносимая буква', ky: 'Окулбаган тамга', en: 'Silent letter' },
    what: {
      ru: 'буква с маленьким кружком-нулём наверху пишется, но не читается',
      ky: 'үстүндө кичине нөл бар тамга жазылат, бирок окулбайт',
      en: 'a letter with a small zero on top is written but not read',
    },
  },
  {
    id: 'qalqalah',
    color: '#3F7FB8',
    name: { ru: 'Калькаля', ky: 'Калкала', en: 'Qalqalah' },
    what: {
      ru: 'буквы ق ط ب ج د с сукуном произносятся с лёгким отскоком',
      ky: 'сукундуу ق ط ب ج د тамгалары жеңил секирүү менен окулат',
      en: 'ق ط ب ج د with sukun get a light bounce',
    },
  },
  {
    id: 'ghunnah',
    color: '#3E8E5A',
    name: { ru: 'Гунна', ky: 'Гунна', en: 'Ghunnah' },
    what: {
      ru: 'нун или мим с шаддой — носовой звук на два счёта',
      ky: 'шаддалуу нун же мим — эки эсе мурун үнү',
      en: 'nun or mim with shadda — a nasal sound for two counts',
    },
  },
  {
    id: 'idghaam_ghunnah',
    color: '#3E8E5A',
    name: { ru: 'Идгам с гунной', ky: 'Гуннасы бар идгам', en: 'Idgham with ghunnah' },
    what: {
      ru: 'нун с сукуном или танвин перед ي ن م و сливаются со следующей буквой с носовым звуком',
      ky: 'сукундуу нун же танвин ي ن م و алдында кийинки тамга менен мурун үнү аркылуу кошулат',
      en: 'nun sakinah or tanwin before ي ن م و merges into it with a nasal sound',
    },
  },
  {
    id: 'idghaam_no_ghunnah',
    color: '#6F8F3E',
    name: { ru: 'Идгам без гунны', ky: 'Гуннасыз идгам', en: 'Idgham without ghunnah' },
    what: {
      ru: 'нун с сукуном или танвин перед ل ر полностью переходят в эту букву',
      ky: 'сукундуу нун же танвин ل ر алдында толугу менен ошол тамгага айланат',
      en: 'nun sakinah or tanwin before ل ر turns fully into it',
    },
  },
  {
    id: 'ikhfa',
    color: '#9A4F9A',
    name: { ru: 'Ихфа', ky: 'Ихфа', en: 'Ikhfa' },
    what: {
      ru: 'нун с сукуном или танвин перед 15 буквами читаются скрыто, через нос',
      ky: 'сукундуу нун же танвин 15 тамганын алдында мурун аркылуу жашырын окулат',
      en: 'nun sakinah or tanwin before 15 letters is hidden, through the nose',
    },
  },
  {
    id: 'iqlab',
    color: '#C0504D',
    name: { ru: 'Икляб', ky: 'Иклаб', en: 'Iqlab' },
    what: {
      ru: 'нун с сукуном или танвин перед ب читаются как «м» с гунной (над ним маленький мим)',
      ky: 'сукундуу нун же танвин ب алдында гуннасы менен «м» болуп окулат (үстүндө кичине мим)',
      en: 'nun sakinah or tanwin before ب becomes “m” with ghunnah (small mim above)',
    },
  },
  {
    id: 'ikhfa_shafawi',
    color: '#9A4F9A',
    name: { ru: 'Ихфа шафави', ky: 'Ихфа шафави', en: 'Ikhfa shafawi' },
    what: {
      ru: 'мим с сукуном перед ب — губы слегка сомкнуты, с гунной',
      ky: 'сукундуу мим ب алдында — эриндер жеңил жабылып, гунна менен',
      en: 'mim sakinah before ب — lips lightly closed, with ghunnah',
    },
  },
  {
    id: 'idghaam_shafawi',
    color: '#3E8E5A',
    name: { ru: 'Идгам шафави', ky: 'Идгам шафави', en: 'Idgham shafawi' },
    what: {
      ru: 'мим с сукуном перед мимом — сливаются в одну «м» с гунной',
      ky: 'сукундуу мим мимдин алдында — гунна менен бир «м» болуп кошулат',
      en: 'mim sakinah before mim — they merge into one “m” with ghunnah',
    },
  },
  {
    id: 'madd_munfasil',
    color: '#B0402A',
    name: { ru: 'Мадд мунфасиль', ky: 'Мадд мунфасил', en: 'Madd munfasil' },
    what: {
      ru: 'долгая гласная в конце слова, а хамза в начале следующего — тянется на 4–5 счётов',
      ky: 'узун үндүү сөздүн аягында, хамза кийинки сөздүн башында — 4–5 эсе созулат',
      en: 'a long vowel at a word’s end before a hamza in the next word — 4–5 counts',
    },
  },
  {
    id: 'madd_muttasil',
    color: '#B0402A',
    name: { ru: 'Мадд муттасиль', ky: 'Мадд муттасил', en: 'Madd muttasil' },
    what: {
      ru: 'долгая гласная и хамза в одном слове — тянется на 4–5 счётов',
      ky: 'узун үндүү менен хамза бир сөздө — 4–5 эсе созулат',
      en: 'a long vowel and a hamza in one word — 4–5 counts',
    },
  },
  {
    id: 'madd_6',
    color: '#7A1F1F',
    name: { ru: 'Мадд лязим', ky: 'Мадд лазим', en: 'Madd lazim' },
    what: {
      ru: 'долгая гласная перед сукуном или шаддой в том же слове — тянется на 6 счётов',
      ky: 'ошол эле сөздө сукун же шаддадан мурунку узун үндүү — 6 эсе созулат',
      en: 'a long vowel before a sukun or shadda in the same word — 6 counts',
    },
  },
  {
    id: 'madd_246',
    color: '#B07A2A',
    name: { ru: 'Удлинение при остановке', ky: 'Токтоодогу созуу', en: 'Madd at a stop' },
    what: {
      ru: 'остановка на слове после долгой гласной — можно тянуть на 2, 4 или 6 счётов',
      ky: 'узун үндүүдөн кийинки сөзгө токтоодо — 2, 4 же 6 эсе созууга болот',
      en: 'stopping after a long vowel — 2, 4 or 6 counts',
    },
  },
];

export type Lesson =
  | { id: string; unit: number; kind: 'letters'; letters: string[] }
  | { id: string; unit: number; kind: 'mark'; mark: MarkId }
  | { id: string; unit: number; kind: 'rule'; rules: RuleId[] }
  | { id: string; unit: number; kind: 'read'; surah: number; from: number; to: number };

export interface Unit {
  title: Localized;
}

export const UNITS: Unit[] = [
  { title: { ru: 'Буквы', ky: 'Тамгалар', en: 'Letters' } },
  { title: { ru: 'Огласовки', ky: 'Үндүү белгилер', en: 'Vowel marks' } },
  {
    title: { ru: 'Сукун, шадда, танвин', ky: 'Сукун, шадда, танвин', en: 'Sukun, shadda, tanwin' },
  },
  { title: { ru: 'Долгие гласные', ky: 'Узун үндүүлөр', en: 'Long vowels' } },
  { title: { ru: 'Артикль «аль»', ky: '«Аль» артикли', en: 'The article “al”' } },
  { title: { ru: 'Читаем «Аль-Фатиху»', ky: '«Аль-Фатиханы» окуйбуз', en: 'Reading Al-Fatiha' } },
  { title: { ru: 'Таджвид: нун и мим', ky: 'Тажвид: нун жана мим', en: 'Tajweed: nun and mim' } },
  {
    title: {
      ru: 'Таджвид: калькаля и мадды',
      ky: 'Тажвид: калкала жана маддар',
      en: 'Tajweed: qalqalah and madd',
    },
  },
  { title: { ru: 'Короткие суры', ky: 'Кыска суралар', en: 'Short surahs' } },
];

const LETTER_GROUPS = [
  ['ا', 'ب', 'ت', 'ث'],
  ['ج', 'ح', 'خ'],
  ['د', 'ذ', 'ر', 'ز'],
  ['س', 'ش', 'ص', 'ض'],
  ['ط', 'ظ', 'ع', 'غ'],
  ['ف', 'ق', 'ك', 'ل'],
  ['م', 'ن', 'ه', 'و', 'ي'],
];

/** Ayah counts of the surahs read in the course. */
const SURAH_AYAHS: Record<number, number> = {
  1: 7,
  78: 40,
  79: 46,
  80: 42,
  81: 29,
  82: 19,
  83: 36,
  84: 25,
  85: 22,
  86: 17,
  87: 19,
  88: 26,
  89: 30,
  90: 20,
  91: 15,
  92: 21,
  93: 11,
  94: 8,
  95: 8,
  96: 19,
  97: 5,
  98: 8,
  99: 8,
  100: 11,
  101: 11,
  102: 8,
  103: 3,
  104: 9,
  105: 5,
  106: 4,
  107: 7,
  108: 3,
  109: 6,
  110: 3,
  111: 5,
  112: 4,
  113: 5,
  114: 6,
};

/** Reading lessons of at most this many ayahs. */
const READ_CHUNK = 6;

function readLessons(unit: number, surah: number): Lesson[] {
  const total = SURAH_AYAHS[surah];
  // Even parts, so no lesson is a single leftover ayah.
  const size = Math.ceil(total / Math.ceil(total / READ_CHUNK));
  const lessons: Lesson[] = [];
  for (let from = 1; from <= total; from += size) {
    const to = Math.min(total, from + size - 1);
    lessons.push({ id: `read-${surah}-${from}`, unit, kind: 'read', surah, from, to });
  }
  return lessons;
}

export const LESSONS: Lesson[] = [
  ...LETTER_GROUPS.map((letters, index): Lesson => ({
    id: `letters-${index + 1}`,
    unit: 0,
    kind: 'letters',
    letters,
  })),
  ...(['fatha', 'kasra', 'damma'] as const).map((mark): Lesson => ({
    id: `mark-${mark}`,
    unit: 1,
    kind: 'mark',
    mark,
  })),
  ...(['sukun', 'shadda', 'fathatan', 'kasratan', 'dammatan'] as const).map((mark): Lesson => ({
    id: `mark-${mark}`,
    unit: 2,
    kind: 'mark',
    mark,
  })),
  { id: 'rule-madd_2', unit: 3, kind: 'rule', rules: ['madd_2'] },
  ...(['smallAlif', 'maddah'] as const).map((mark): Lesson => ({
    id: `mark-${mark}`,
    unit: 3,
    kind: 'mark',
    mark,
  })),
  { id: 'rule-wasl', unit: 4, kind: 'rule', rules: ['hamzat_wasl'] },
  { id: 'rule-sun', unit: 4, kind: 'rule', rules: ['lam_shamsiyyah'] },
  { id: 'rule-silent', unit: 4, kind: 'rule', rules: ['silent'] },
  ...readLessons(5, 1),
  { id: 'rule-ghunnah', unit: 6, kind: 'rule', rules: ['ghunnah'] },
  { id: 'rule-idgham', unit: 6, kind: 'rule', rules: ['idghaam_ghunnah', 'idghaam_no_ghunnah'] },
  { id: 'rule-ikhfa', unit: 6, kind: 'rule', rules: ['ikhfa'] },
  { id: 'rule-iqlab', unit: 6, kind: 'rule', rules: ['iqlab'] },
  { id: 'rule-shafawi', unit: 6, kind: 'rule', rules: ['ikhfa_shafawi', 'idghaam_shafawi'] },
  { id: 'rule-qalqalah', unit: 7, kind: 'rule', rules: ['qalqalah'] },
  { id: 'rule-madd-hamza', unit: 7, kind: 'rule', rules: ['madd_munfasil', 'madd_muttasil'] },
  { id: 'rule-madd-long', unit: 7, kind: 'rule', rules: ['madd_6', 'madd_246'] },
  // Juz 'Amma from the end, the usual order for learners.
  ...[
    114, 113, 112, 111, 110, 109, 108, 107, 106, 105, 104, 103, 102, 101, 100, 99, 98, 97, 96, 95,
    94, 93, 92, 91, 90, 89, 88, 87, 86, 85, 84, 83, 82, 81, 80, 79, 78,
  ].flatMap((surah) => readLessons(8, surah)),
];
