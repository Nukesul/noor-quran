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
  /** How it sounds, in a few words. */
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
    'опора для хамзы или долгое «а»',
    'хамзанын таянычы же узун «а»',
    'a seat for hamza or a long “a”',
    false,
  ),
  L('ب', 'Ба', 'Ба', 'Bā', '«б»', '«б»', '“b”'),
  L('ت', 'Та', 'Та', 'Tā', '«т»', '«т»', '“t”'),
  L(
    'ث',
    'Са',
    'Са',
    'Thā',
    'кончик языка между зубами, как th в think',
    'тилдин учу тиштердин ортосунда, think сөзүндөгү th',
    '“th” as in think',
  ),
  L('ج', 'Джим', 'Жим', 'Jīm', '«дж»', '«дж»', '“j”'),
  L(
    'ح',
    'Ха',
    'Ха',
    'Ḥā',
    'глухое «х» из середины горла, без хрипа',
    'тамактын ортосунан чыккан үнсүз «х», кырылдабай',
    'breathy “h” from the middle of the throat',
  ),
  L(
    'خ',
    'Хо',
    'Хо',
    'Khā',
    'хриплое «х» из глубины рта',
    'оозунун тереңинен чыккан кырылдаган «х»',
    'rough “kh” from the back of the mouth',
  ),
  L('د', 'Даль', 'Дал', 'Dāl', '«д»', '«д»', '“d”', false),
  L(
    'ذ',
    'Заль',
    'Зал',
    'Dhāl',
    'кончик языка между зубами, как th в this',
    'тилдин учу тиштердин ортосунда, this сөзүндөгү th',
    '“th” as in this',
    false,
  ),
  L('ر', 'Ро', 'Ро', 'Rā', 'раскатистое «р»', 'тилди титиретип «р»', 'rolled “r”', false),
  L('ز', 'Зайн', 'Зайн', 'Zāy', '«з»', '«з»', '“z”', false),
  L('س', 'Син', 'Син', 'Sīn', '«с»', '«с»', '“s”'),
  L('ش', 'Шин', 'Шин', 'Shīn', '«ш»', '«ш»', '“sh”'),
  L('ص', 'Сод', 'Сод', 'Ṣād', 'толстое твёрдое «с»', 'жоон катуу «с»', 'heavy “s”'),
  L(
    'ض',
    'Дод',
    'Дод',
    'Ḍād',
    'толстое «д» краем языка',
    'тилдин капталы менен жоон «д»',
    'heavy “d” with the side of the tongue',
  ),
  L('ط', 'То', 'То', 'Ṭā', 'толстое твёрдое «т»', 'жоон катуу «т»', 'heavy “t”'),
  L(
    'ظ',
    'Зо',
    'Зо',
    'Ẓā',
    'толстое th, как в this',
    'жоон th, this сөзүндөгүдөй',
    'heavy “th” as in this',
  ),
  L(
    'ع',
    'Айн',
    'Айн',
    'ʿAyn',
    'звук из середины горла с напряжением',
    'тамактын ортосунан чыңалып чыккан үн',
    'tight sound from the middle of the throat',
  ),
  L(
    'غ',
    'Гойн',
    'Гойн',
    'Ghayn',
    'картавое «г», как французское r',
    'француз r сыяктуу кырылдаган «г»',
    'like a French “r”',
  ),
  L('ف', 'Фа', 'Фа', 'Fā', '«ф»', '«ф»', '“f”'),
  L(
    'ق',
    'Коф',
    'Коф',
    'Qāf',
    'твёрдое «к» из глубины горла',
    'тамактын тереңинен катуу «к»',
    'deep “q” from the back of the throat',
  ),
  L('ك', 'Каф', 'Каф', 'Kāf', '«к»', '«к»', '“k”'),
  L('ل', 'Лям', 'Лам', 'Lām', '«л»', '«л»', '“l”'),
  L('م', 'Мим', 'Мим', 'Mīm', '«м»', '«м»', '“m”'),
  L('ن', 'Нун', 'Нун', 'Nūn', '«н»', '«н»', '“n”'),
  L(
    'ه',
    'Хэ',
    'Хэ',
    'Hā',
    'лёгкое «х», как выдох',
    'жеңил «х», дем чыгаргандай',
    'light “h”, like breathing out',
  ),
  L('و', 'Вав', 'Вав', 'Wāw', '«в» губами, как w', 'эрин менен «в», w сыяктуу', '“w”', false),
  L('ي', 'Йа', 'Йа', 'Yā', '«й»', '«й»', '“y”'),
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
