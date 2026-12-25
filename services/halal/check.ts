/**
 * Reads the ingredients of a product against a plain list of words: what is
 * forbidden by name, and what cannot be told from the package. It never says
 * "halal": the most it says is that nothing forbidden was found in this text.
 *
 * The list was put together from commonly published ones and has not been
 * approved by a scholar yet (LIST_APPROVED) — the screen says so.
 *
 * Pure and import-free, so tests can load it directly.
 */

export const LIST_APPROVED = false;

/** `minor`: an additive that does not say what it is made from. Nearly every package has one. */
export type Status = 'forbidden' | 'doubtful' | 'minor';

interface Words3 {
  ru: string;
  ky: string;
  en: string;
}

interface Rule {
  id: string;
  status: Status;
  title: Words3;
  why: Words3;
  /**
   * "=word": that whole word; other words: the start of one; Japanese and Chinese:
   * anywhere. "~word": a whole word, and only in a Kyrgyz text (сыра is beer there
   * and "of cheese" in Russian).
   */
  words: string;
  /** E-numbers, without the E. */
  e?: string;
  /** How it stands on a package, for the eye: Russian, English, Japanese with its reading. */
  look: readonly [string, string, string];
  /** The doubt is about animals only: a vegan mark on the package settles it. */
  animal?: true;
  /** Said right next to it, this settles or softens the matter. */
  unless?: { words: string; then: 'skip' | 'doubtful' };
}

/** "Made from soya": an additive whose source is named, and it is a plant. */
const FROM_PLANTS =
  'растительн соев соя подсолнеч рапс өсүмдүк soy sunflower vegetable plant rapeseed 大豆 植物 ひまわり なたね';
const FROM_FISH = 'рыб балык fish 魚';
const OTHER_MEAT =
  'индей курин куриц говя конин тоок уй жылкы turkey chicken beef 鶏 チキン ビーフ 牛 ターキー';

const SOURCE: Words3 = {
  ru: 'Бывает растительным и животным. По составу не видно, каким: спросите производителя.',
  ky: 'Өсүмдүктөн да, малдан да алынат. Курамынан кайсынысы экени көрүнбөйт: өндүрүүчүдөн сураңыз.',
  en: 'Can come from plants or animals. The package does not say which: ask the maker.',
};
const SLAUGHTER: Words3 = {
  ru: 'Дозволено, если животное забито по шариату. По составу этого не видно.',
  ky: 'Мал шарият боюнча союлса уруксат. Курамынан бул көрүнбөйт.',
  en: 'Allowed if the animal was slaughtered by the rules. The package does not show that.',
};

export const RULES: readonly Rule[] = [
  {
    id: 'pork',
    look: [
      'свинина, сало, шпик, лярд',
      'pork, lard, swine',
      '豚肉（ぶたにく）、豚脂（とんし）、ラード、ポーク',
    ],
    status: 'forbidden',
    title: { ru: 'Свинина или её жир', ky: 'Чочко эти же майы', en: 'Pork or its fat' },
    why: {
      ru: 'Запрещена прямо в Коране (2:173).',
      ky: 'Куранда түз тыюу салынган (2:173).',
      en: 'Forbidden in the Quran by name (2:173).',
    },
    words:
      'свин =сало =сала шпик лярд чочко доңуз pork =pig =pigs swine porcine =lard ' +
      'schwein =porc cerdo maiale domuz 豚 豚肉 豚脂 豚骨 背脂 ブタ ポーク ラード とんこつ トンコツ チャーシュー 叉焼 猪 豬',
  },
  {
    id: 'ham',
    look: ['ветчина, бекон, грудинка', 'ham, bacon', 'ハム、ベーコン'],
    status: 'forbidden',
    title: { ru: 'Ветчина, бекон', ky: 'Ветчина, бекон', en: 'Ham, bacon' },
    why: {
      ru: 'Обычно это свинина.',
      ky: 'Адатта бул чочко эти.',
      en: 'Usually pork.',
    },
    words:
      'бекон ветчин хамон прошутто грудинк корейк бужен карбонад панчетт пепперони чоризо =шпек ' +
      'bacon =ham gammon jamon jambon schinken prosciutto pancetta pepperoni chorizo ' +
      'ベーコン ハム 生ハム パンチェッタ ペパロニ チョリソー',
    unless: { words: OTHER_MEAT, then: 'doubtful' },
  },
  {
    id: 'drink',
    look: [
      'вино, пиво, коньяк, ром, ликёр',
      'wine, beer, rum, liqueur',
      '酒（さけ）、ワイン、みりん、リキュール',
    ],
    status: 'forbidden',
    title: { ru: 'Спиртной напиток', ky: 'Спирт ичимдиги', en: 'Alcoholic drink' },
    why: {
      ru: 'Опьяняющее запрещено (Коран 5:90).',
      ky: 'Мас кылуучу нерсеге тыюу салынган (Куран 5:90).',
      en: 'Intoxicants are forbidden (Quran 5:90).',
    },
    words:
      '=вино =вина =вином винн коньяк бренди =ром ромов виски водк ликер =пиво =пива пивн шампанск ' +
      'саке мирин арак =джин =джина текил самогон настойк вермут портвейн =сидр =сидра ~сыра ~сырасы =шарап ' +
      'cognac tequila vermouth =vin =wein =vino rotwein =şarap =bier rhum =wine =wines =beer =rum brandy whisky whiskey vodka liqueur =sake mirin champagne =gin ' +
      '酒 ワイン ビール みりん 味醂 ブランデー ウイスキー ウィスキー リキュール ウォッカ シャンパン 焼酎',
  },
  {
    id: 'blood',
    look: ['кровь', 'blood', '血液（けつえき）'],
    status: 'forbidden',
    title: { ru: 'Кровь', ky: 'Кан', en: 'Blood' },
    why: {
      ru: 'Запрещена прямо в Коране (2:173).',
      ky: 'Куранда түз тыюу салынган (2:173).',
      en: 'Forbidden in the Quran by name (2:173).',
    },
    words: '=кровь =крови кровян =кан blood 血',
  },
  {
    id: 'hops',
    look: ['хмель', 'hops', 'ホップ'],
    status: 'doubtful',
    title: {
      ru: 'Хмель: возможно, это пиво',
      ky: 'Хмель: бул сыра болушу мүмкүн',
      en: 'Hops: this may be beer',
    },
    why: {
      ru: 'Хмель кладут почти только в пиво. Посмотрите на упаковке, есть ли в напитке градусы.',
      ky: 'Хмель дээрлик сырага гана кошулат. Суусундуктун градусу бар-жогун таңгактан караңыз.',
      en: 'Hops go into beer and hardly anything else. Look on the package for alcohol.',
    },
    words: 'хмел =hop =hops =hopfen houblon ホップ',
  },
  {
    id: 'alcohol',
    look: ['спирт, этанол', 'alcohol, ethanol', 'アルコール、酒精（しゅせい）'],
    status: 'doubtful',
    title: { ru: 'Спирт в составе', ky: 'Курамындагы спирт', en: 'Alcohol as an ingredient' },
    why: {
      ru: 'О спирте, добавленном как консервант или растворитель, учёные расходятся.',
      ky: 'Консервант же эриткич катары кошулган спирт жөнүндө аалымдардын пикири ар башка.',
      en: 'Scholars differ about alcohol added as a preservative or a solvent.',
    },
    words:
      'спирт этанол алкогол alcohol ethanol alkohol alkol =alcool =cider アルコール 酒精 エタノール みりん風 甘酒 酒種 ビール酵母 пивные-дрожжи brewer',
    e: '1510',
  },
  {
    id: 'winevinegar',
    look: ['винный уксус', 'wine vinegar', 'ワインビネガー'],
    status: 'doubtful',
    title: { ru: 'Винный уксус', ky: 'Шарап уксусу', en: 'Wine vinegar' },
    why: {
      ru: 'Многие учёные его разрешают, но о намеренно сделанном из вина мнения расходятся.',
      ky: 'Көп аалымдар уруксат берет, бирок шараптан атайын жасалганы жөнүндө пикирлер ар башка.',
      en: 'Many scholars allow it, but they differ when it is made from wine on purpose.',
    },
    words: 'винный-уксус уксус-винный wine-vinegar ワインビネガー ワインヴィネガー',
  },
  {
    id: 'gelatin',
    look: ['желатин, коллаген, E441', 'gelatine, collagen', 'ゼラチン、コラーゲン'],
    status: 'doubtful',
    title: { ru: 'Желатин', ky: 'Желатин', en: 'Gelatine' },
    why: {
      ru: 'Часто делают из свиньи. Без указания источника сказать нельзя.',
      ky: 'Көбүнчө чочкодон жасалат. Булагы жазылбаса, айтууга болбойт.',
      en: 'Often made from pigs. Unless the source is named, there is no telling.',
    },
    animal: true,
    words: 'желатин коллаген gelatin jelatin gélatin collagen ゼラチン コラーゲン 明胶 明膠',
    e: '441',
    unless: { words: FROM_FISH, then: 'skip' },
  },
  {
    id: 'meat',
    look: [
      'мясо, курица, бульон, животный жир',
      'meat, chicken, broth, animal fat',
      '肉（にく）、鶏肉（とりにく）、牛脂（ぎゅうし）',
    ],
    status: 'doubtful',
    title: { ru: 'Мясо или жир животного', ky: 'Эт же мал майы', en: 'Meat or animal fat' },
    why: SLAUGHTER,
    animal: true,
    words:
      'мяс говя говяж телят баран курин куриц индей утин =утка конин кролик крольч колбас сосиск сарделек сарделк ' +
      'салями сервелат паштет бульон животн жылкы =казы =чучук =эт =эти тоок =уй-эти койдун ' +
      'meat beef veal chicken turkey lamb mutton poultry sausage salami tallow broth animal fleisch viande carne ' +
      '肉 牛脂 サラミ ビーフ 鶏 チキン ターキー ソーセージ ウインナー ウィンナー ブイヨン コンソメ 動物 ヘット',
  },
  {
    id: 'emulsifier',
    look: ['эмульгатор, E471–E495', 'emulsifier', '乳化剤（にゅうかざい）'],
    status: 'minor',
    title: { ru: 'Эмульгатор', ky: 'Эмульгатор', en: 'Emulsifier' },
    why: SOURCE,
    animal: true,
    words:
      'эмульгатор моно-и-диглицерид диглицерид emulsifier emulgator émulsifiant emülgatör diglyceride 乳化剤 脂肪酸エステル',
    e:
      '430 431 432 433 434 435 436 470 470a 470b 471 472 472a 472b 472c 472d 472e 472f 473 474 475 476 477 478 ' +
      '479b 481 482 483 491 492 493 494 495',
    unless: { words: FROM_PLANTS, then: 'skip' },
  },
  {
    id: 'shortening',
    look: ['маргарин, кулинарный жир', 'shortening, margarine', 'ショートニング、マーガリン'],
    status: 'doubtful',
    title: { ru: 'Шортенинг, маргарин', ky: 'Шортенинг, маргарин', en: 'Shortening, margarine' },
    why: {
      ru: 'В них бывает животный жир, в том числе свиной.',
      ky: 'Аларда малдын, анын ичинде чочконун майы болушу мүмкүн.',
      en: 'May hold animal fat, lard included.',
    },
    animal: true,
    words:
      'шортенинг маргарин кулинарный-жир shortening margarine ショートニング マーガリン ファットスプレッド 加工油脂',
    unless: { words: FROM_PLANTS, then: 'skip' },
  },
  {
    id: 'glycerin',
    look: [
      'глицерин, стеарат, E422, E570',
      'glycerine, stearate',
      'グリセリン、ステアリン酸（さん）',
    ],
    status: 'minor',
    title: {
      ru: 'Глицерин, стеариновая кислота',
      ky: 'Глицерин, стеарин кислотасы',
      en: 'Glycerine, stearic acid',
    },
    why: SOURCE,
    animal: true,
    words:
      'глицерин стеарин стеарат glycerin glycerol stearic stearate グリセリン ステアリン ステアロイル',
    e: '422 570 572',
    unless: { words: FROM_PLANTS, then: 'skip' },
  },
  {
    id: 'rennet',
    look: ['сыр, сычужный фермент', 'cheese, rennet', 'チーズ、レンネット'],
    status: 'minor',
    title: { ru: 'Сыр, сычужный фермент', ky: 'Сыр, ылыткыч фермент', en: 'Cheese, rennet' },
    why: {
      ru: 'Фермент для сыра бывает микробным и животным. По составу часто не видно.',
      ky: 'Сыр уютуучу фермент микробдук да, малдан да болот. Курамынан көбүнчө көрүнбөйт.',
      en: 'The enzyme may be microbial or from an animal. Often the package does not say.',
    },
    animal: true,
    words: '=сыр =сыра =сырный сырн сычуж пепсин cheese rennet pepsin チーズ レンネット',
    unless: { words: 'микробн микроб microbial 微生物', then: 'skip' },
  },
  {
    id: 'insects',
    look: [
      'кармин, шеллак, E120, E904',
      'carmine, shellac',
      'コチニール色素（しきそ）、シェラック',
    ],
    status: 'doubtful',
    title: { ru: 'Кармин, шеллак', ky: 'Кармин, шеллак', en: 'Carmine, shellac' },
    why: {
      ru: 'Получают из насекомых. Учёные расходятся.',
      ky: 'Курт-кумурскадан алынат. Аалымдардын пикири ар башка.',
      en: 'Made from insects. Scholars differ.',
    },
    animal: true,
    words:
      'кармин кошенил шеллак carmine cochineal shellac コチニール カルミン シェラック ラック色素',
    e: '120 904',
  },
  {
    id: 'cysteine',
    look: ['цистеин, E920', 'cysteine', 'システイン'],
    status: 'doubtful',
    title: { ru: 'Цистеин', ky: 'Цистеин', en: 'Cysteine' },
    why: {
      ru: 'Бывает из пера, щетины или волос, бывает синтетическим.',
      ky: 'Канаттан, кылдан же чачтан алынат, синтетикалыгы да болот.',
      en: 'May come from feathers, bristle or hair, or be synthetic.',
    },
    animal: true,
    words: 'цистеин цистин cystein cystin システイン シスチン',
    e: '910 920 921',
  },
  {
    id: 'nucleotides',
    look: [
      'E627, E631, E635, гидролизат белка',
      'E627, E631, hydrolysed protein',
      'たん白加水分解物（たんぱくかすいぶんかいぶつ）',
    ],
    status: 'minor',
    title: {
      ru: 'Усилители вкуса, белковый гидролизат',
      ky: 'Даам күчөткүч, белок гидролизаты',
      en: 'Flavour enhancers, hydrolysed protein',
    },
    why: SOURCE,
    animal: true,
    words:
      'гуанилат инозинат рибонуклеотид гидролизат guanylate inosinate ribonucleotide hydrolyzed-protein hydrolysed-protein ' +
      'グアニル酸 イノシン酸 リボヌクレオチド たん白加水分解物 たんぱく加水分解物 蛋白加水分解物',
    e: '542 627 631 635 640 1105',
    unless: { words: FROM_PLANTS, then: 'skip' },
  },
  {
    id: 'flavour',
    look: ['ароматизатор', 'flavouring', '香料（こうりょう）'],
    status: 'minor',
    title: { ru: 'Ароматизатор', ky: 'Жыт бергич', en: 'Flavouring' },
    why: {
      ru: 'Бывает на спирте или с животным сырьём. На упаковке этого не пишут.',
      ky: 'Спиртте же малдан алынган сырьёдон болушу мүмкүн. Таңгакта жазылбайт.',
      en: 'May be made with alcohol or animal matter. The package does not say.',
    },
    words:
      'ароматизатор экстракт-ванили flavour flavor =aroma arôme vanilla-extract 香料 バニラエキス',
  },
];

/** Look like something on the list, and are not. */
const HARMLESS =
  'виннокаменн винная-кислот винной-кислот винный-камен спиртовой-уксус уксус-спиртов spirit-vinegar ' +
  'sugar-alcohol cetyl-alcohol cetearyl-alcohol stearyl-alcohol blood-orange ginger-beer root-beer ' +
  'cider-vinegar сидровый-уксус made-in-turkey product-of-turkey кокосовое-мяс coconut-meat ' +
  '酒石酸 糖アルコール 果肉 魚肉 大豆肉 鶏卵 猪口';

/**
 * "Without pork", "pork-free", 豚肉不使用: said of this very word. "Without
 * additives" next to bacon says nothing about the bacon.
 */
const DENIED_BEFORE =
  /(?:не содержит|(?<!\p{L})(?:без|no|non|without)|ノン)(?:\s+\p{L}+\s+(?:и|или|or|and))?[\s-]*$/u;
const DENIED_AFTER =
  /^[\s-]*(?:free(?!\p{L})|жок(?!\p{L})|(?:肉|類|由来|成分)*[はを]?(?:不使用|不含|フリー|使用していま|含まれていま|含みませ))/u;

/** "alc. 4,5% vol", "алк. 5 % об.", "アルコール分5%": the strength of a drink. */
const STRENGTH =
  /(?:(?:алк|alc|alk)\p{L}*\.?|アルコール分)[\s:]*(\d+(?:[.,]\d+)?)\s*(?:%|°)|(\d+(?:[.,]\d+)?)\s*(?:%|°)\s*(?:об(?!\p{L})|vol(?!\p{L})|alc)/gu;
/** Less than this is no drink that intoxicates, but it is not nothing either. */
const DRINK_FROM = 1.2;

export interface Finding {
  id: string;
  status: Status;
  title: Words3;
  why: Words3;
  /** The words of the package, as they were read. */
  found: string[];
  /** It is named next to "without": the reader has to look for themselves. */
  denied: boolean;
}

export type Verdict =
  | 'empty'
  /** Something forbidden is named. */
  | 'forbidden'
  /** Nothing forbidden, but something that cannot be told. */
  | 'doubtful'
  /** Nothing forbidden is named, and the package is said to have a halal mark. */
  | 'marked'
  /** Only additives that do not say what they are made from. */
  | 'minor'
  /** Nothing on the list was found. This is not "halal". */
  | 'clear'
  /** Too little to be the ingredients of anything. */
  | 'short'
  /** A script the list has no words in. */
  | 'unread';

/** Where in `text` something was found. */
export interface Mark {
  start: number;
  end: number;
  status: Status;
}

export interface Check {
  verdict: Verdict;
  findings: Finding[];
  /** The text the marks are counted in: as it was given, if reading it did not change its length. */
  text: string;
  marks: Mark[];
}

/** What an open base knows of a product besides its ingredients. */
export interface Known {
  /** Marked as vegan on the package. */
  vegan?: boolean;
  /** Filed under alcoholic drinks. */
  alcoholic?: boolean;
  /** Part of its ingredients is written in a language the list has no words in. */
  foreign?: boolean;
  /** Its package has a halal mark, says the base. */
  marked?: boolean;
  /** These are all its ingredients, however few. */
  complete?: boolean;
}

const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;
/** Letters outside Latin, Cyrillic and Japanese writing. */
const UNKNOWN_SCRIPT = /[\u0370-\u03ff\u0530-\u109f\u0e00-\u0eff\u1100-\u11ff\uac00-\ud7af]/;

/** One look for half-width kana, full-width letters, ё and capitals. */
export function plain(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\u2010-\u2015]/g, '-');
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Letters only Kyrgyz has, of the languages of the list. */
const KYRGYZ = /[ңүө]/;

/** A word of the list as a pattern that takes the whole word of the text. */
function pattern(raw: string): RegExp {
  const exact = /^[=~]/.test(raw);
  const word = escape(exact ? raw.slice(1) : raw).replace(/-/g, '[\\s-]+');
  if (CJK.test(raw)) return new RegExp(word, 'gu');
  return new RegExp(`(?<![\\p{L}])${word}${exact ? '(?![\\p{L}])' : '\\p{L}*'}`, 'gu');
}

const list = (words: string) => words.split(' ').filter(Boolean);

interface Needle {
  kyrgyz: boolean;
  test: RegExp;
  length: number;
  rule: Rule | null;
}

const needle = (word: string, rule: Rule | null): Needle => ({
  kyrgyz: word.startsWith('~'),
  test: pattern(word),
  length: word.length,
  rule,
});

/** The longest first, so "wine vinegar" is not read as wine, nor 果肉 as meat. */
const NEEDLES: readonly Needle[] = [
  ...list(HARMLESS).map((word) => needle(word, null)),
  ...RULES.flatMap((rule) => list(rule.words).map((word) => needle(word, rule))),
].sort((a, b) => b.length - a.length);

const ADDITIVES = new Map(
  RULES.flatMap((rule) => list(rule.e ?? '').map((number) => [number, rule] as const)),
);

const SOFTENED = new Map(
  RULES.filter((rule) => rule.unless).map((rule) => [
    rule.id,
    list(rule.unless!.words).map((word) => pattern(word)),
  ]),
);

const says = (tests: readonly RegExp[], text: string) =>
  tests.some((test) => text.search(test) >= 0);

const ruleOf = (id: string) => RULES.find((rule) => rule.id === id)!;
const RANK: Record<Status, number> = { forbidden: 2, doubtful: 1, minor: 0 };

export function checkIngredients(given: string, known: Known = {}): Check {
  const own = given.trim();
  const whole = plain(own);
  const text = whole.length === own.length ? own : whole;
  if (!/\p{L}/u.test(whole) && !known.alcoholic && !known.marked)
    return { verdict: 'empty', findings: [], text, marks: [] };

  const found = new Map<string, Finding>();
  const marks: Mark[] = [];
  const kyrgyz = KYRGYZ.test(whole);

  /** `at`: where the word stands in `part`, and the part in the whole text. */
  const add = (rule: Rule, word: string, part: string, at: number, from: number) => {
    if (rule.animal && known.vegan) return;
    const softened = rule.unless && says(SOFTENED.get(rule.id)!, part) ? rule.unless.then : null;
    if (softened === 'skip') return;
    const denied =
      DENIED_BEFORE.test(part.slice(0, at)) || DENIED_AFTER.test(part.slice(at + word.length));
    const status =
      rule.status === 'forbidden' && (denied || softened === 'doubtful') ? 'doubtful' : rule.status;
    marks.push({ start: from + at, end: from + at + word.length, status });
    note(rule, word, status, denied);
  };
  const note = (rule: Rule, word: string, status: Status, denied: boolean) => {
    const before = found.get(rule.id);
    if (!before) {
      const { id, title, why } = rule;
      found.set(id, { id, status, title, why, found: word ? [word] : [], denied });
      return;
    }
    if (word && !before.found.includes(word)) before.found.push(word);
    // One clear mention outweighs any number of softened ones.
    if (RANK[status] > RANK[before.status]) before.status = status;
    before.denied = before.denied && denied;
  };

  if (known.alcoholic) note(ruleOf('drink'), '', 'forbidden', false);
  for (const match of whole.matchAll(STRENGTH)) {
    const strength = Number((match[1] ?? match[2]).replace(',', '.'));
    if (!(strength > 0)) continue;
    const rule = ruleOf(strength >= DRINK_FROM ? 'drink' : 'alcohol');
    marks.push({ start: match.index, end: match.index + match[0].length, status: rule.status });
    note(rule, match[0].trim(), rule.status, false);
  }

  let parts = 0;
  /** Parts that are an E-number and nothing else: whoever types "E330" asks about it alone. */
  let numbers = 0;
  for (const piece of whole.matchAll(/[^,、，;；。\n•・|/]+/g)) {
    const part = piece[0];
    if (!/[\p{L}\p{N}]/u.test(part)) continue;
    parts += 1;
    if (/^\s*[eе][\s-]?\d{3,4}[a-f]?\s*$/u.test(part)) numbers += 1;
    let rest = part;
    for (const { test, rule, kyrgyz: only } of NEEDLES) {
      if (only && !kyrgyz) continue;
      rest = rest.replace(test, (word: string, at: number) => {
        if (rule) add(rule, word, part, at, piece.index);
        return ' '.repeat(word.length);
      });
    }
    // E471, Е-471 with a Cyrillic letter, INS 471.
    for (const match of part.matchAll(/(?<![\p{L}\p{N}])(?:[eе]|ins)[\s-]?(\d{3,4}[a-f]?)/gu)) {
      const [word, number] = match;
      const rule = ADDITIVES.get(number) ?? ADDITIVES.get(number.replace(/[a-f]$/, ''));
      if (rule) add(rule, word.toUpperCase(), part, match.index, piece.index);
    }
  }

  const findings = [...found.values()].sort((a, b) => RANK[b.status] - RANK[a.status]);
  const worst = findings[0]?.status;
  const verdict: Verdict =
    worst === 'forbidden'
      ? 'forbidden'
      : known.marked
        ? 'marked'
        : known.foreign || UNKNOWN_SCRIPT.test(whole)
          ? 'unread'
          : (worst ?? (parts < 3 && parts !== numbers && !known.complete ? 'short' : 'clear'));
  marks.sort((a, b) => a.start - b.start);
  return { verdict, findings, text, marks };
}

/** The digits of a barcode, when that is what was typed; its last digit must fit. */
export function barcodeOf(text: string): { code: string; valid: boolean } | null {
  const code = text.normalize('NFKC').replace(/[\s-]/g, '');
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return null;
  const digits = [...code].map(Number);
  const check = digits.pop()!;
  const sum = digits
    .reverse()
    .reduce((total, digit, i) => total + digit * (i % 2 === 0 ? 3 : 1), 0);
  return { code, valid: (10 - (sum % 10)) % 10 === check };
}
