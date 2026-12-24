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

export type Status = 'forbidden' | 'doubtful';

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
  /** "=word": that whole word; other words: the start of one; Japanese and Chinese: anywhere. */
  words: string;
  /** E-numbers, without the E. */
  e?: string;
  /** Said right next to it, this settles or softens the matter. */
  unless?: { words: string; then: 'skip' | 'doubtful' };
}

/** "Made from soya": an additive whose source is named, and it is a plant. */
const FROM_PLANTS =
  'растительн соев соя подсолнеч рапс өсүмдүк soy sunflower vegetable plant rapeseed 大豆 植物 ひまわり なたね';
const FROM_FISH = 'рыб балык fish 魚';
const OTHER_MEAT =
  'индей курин куриц говя тоок уй turkey chicken beef 鶏 チキン ビーフ 牛 ターキー';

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
    status: 'forbidden',
    title: { ru: 'Свинина', ky: 'Чочко эти', en: 'Pork' },
    why: {
      ru: 'Запрещена прямо в Коране (2:173).',
      ky: 'Куранда түз тыюу салынган (2:173).',
      en: 'Forbidden in the Quran by name (2:173).',
    },
    words:
      'свин =сало =сала шпик лярд чочко доңуз pork =pig =pigs swine porcine =lard ' +
      'schwein =porc cerdo maiale domuz 豚 豚肉 豚脂 豚骨 ポーク ラード とんこつ トンコツ チャーシュー 叉焼 猪 豬',
  },
  {
    id: 'ham',
    status: 'forbidden',
    title: { ru: 'Ветчина, бекон', ky: 'Ветчина, бекон', en: 'Ham, bacon' },
    why: {
      ru: 'Обычно это свинина.',
      ky: 'Адатта бул чочко эти.',
      en: 'Usually pork.',
    },
    words: 'бекон ветчин хамон прошутто bacon =ham jamon prosciutto ベーコン ハム 生ハム',
    unless: { words: OTHER_MEAT, then: 'doubtful' },
  },
  {
    id: 'drink',
    status: 'forbidden',
    title: { ru: 'Спиртной напиток', ky: 'Спирт ичимдиги', en: 'Alcoholic drink' },
    why: {
      ru: 'Опьяняющее запрещено (Коран 5:90).',
      ky: 'Мас кылуучу нерсеге тыюу салынган (Куран 5:90).',
      en: 'Intoxicants are forbidden (Quran 5:90).',
    },
    words:
      '=вино =вина =вином винн коньяк бренди =ром ромов виски водк ликер =пиво =пива пивн шампанск ' +
      'саке мирин арак =шарап =wine =wines =beer =rum brandy whisky whiskey vodka liqueur =sake mirin champagne =gin ' +
      '酒 ワイン ビール みりん 味醂 ブランデー ウイスキー ウィスキー リキュール ウォッカ シャンパン 焼酎',
  },
  {
    id: 'blood',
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
    id: 'alcohol',
    status: 'doubtful',
    title: { ru: 'Спирт в составе', ky: 'Курамындагы спирт', en: 'Alcohol as an ingredient' },
    why: {
      ru: 'О спирте, добавленном как консервант или растворитель, учёные расходятся.',
      ky: 'Консервант же эриткич катары кошулган спирт жөнүндө аалымдардын пикири ар башка.',
      en: 'Scholars differ about alcohol added as a preservative or a solvent.',
    },
    words:
      'спирт этанол алкогол alcohol ethanol alkohol アルコール 酒精 エタノール みりん風 甘酒 酒種 ビール酵母 пивные-дрожжи brewer',
    e: '1510',
  },
  {
    id: 'winevinegar',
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
    status: 'doubtful',
    title: { ru: 'Желатин', ky: 'Желатин', en: 'Gelatine' },
    why: {
      ru: 'Часто делают из свиньи. Без указания источника сказать нельзя.',
      ky: 'Көбүнчө чочкодон жасалат. Булагы жазылбаса, айтууга болбойт.',
      en: 'Often made from pigs. Unless the source is named, there is no telling.',
    },
    words: 'желатин коллаген gelatin jelatin collagen ゼラチン コラーゲン 明胶 明膠',
    e: '441',
    unless: { words: FROM_FISH, then: 'skip' },
  },
  {
    id: 'meat',
    status: 'doubtful',
    title: { ru: 'Мясо или жир животного', ky: 'Эт же мал майы', en: 'Meat or animal fat' },
    why: SLAUGHTER,
    words:
      'мяс говя говяж телят баран курин куриц индей колбас сосиск бульон животн =эт =эти тоок =уй-эти койдун ' +
      'meat beef veal chicken turkey lamb mutton poultry sausage tallow broth animal ' +
      '肉 牛脂 ビーフ 鶏 チキン ターキー ソーセージ ウインナー ウィンナー ブイヨン コンソメ 動物 ヘット',
  },
  {
    id: 'emulsifier',
    status: 'doubtful',
    title: { ru: 'Эмульгатор', ky: 'Эмульгатор', en: 'Emulsifier' },
    why: SOURCE,
    words: 'эмульгатор моно-и-диглицерид диглицерид emulsifier diglyceride 乳化剤 脂肪酸エステル',
    e:
      '430 431 432 433 434 435 436 470 470a 470b 471 472 472a 472b 472c 472d 472e 472f 473 474 475 476 477 478 ' +
      '479b 481 482 483 491 492 493 494 495',
    unless: { words: FROM_PLANTS, then: 'skip' },
  },
  {
    id: 'shortening',
    status: 'doubtful',
    title: { ru: 'Шортенинг, маргарин', ky: 'Шортенинг, маргарин', en: 'Shortening, margarine' },
    why: {
      ru: 'В них бывает животный жир, в том числе свиной.',
      ky: 'Аларда малдын, анын ичинде чочконун майы болушу мүмкүн.',
      en: 'May hold animal fat, lard included.',
    },
    words:
      'шортенинг маргарин кулинарный-жир shortening margarine ショートニング マーガリン ファットスプレッド 加工油脂',
    unless: { words: FROM_PLANTS, then: 'skip' },
  },
  {
    id: 'glycerin',
    status: 'doubtful',
    title: {
      ru: 'Глицерин, стеариновая кислота',
      ky: 'Глицерин, стеарин кислотасы',
      en: 'Glycerine, stearic acid',
    },
    why: SOURCE,
    words: 'глицерин стеарин стеарат glycerin glycerol stearic stearate グリセリン ステアリン',
    e: '422 570 572',
    unless: { words: FROM_PLANTS, then: 'skip' },
  },
  {
    id: 'rennet',
    status: 'doubtful',
    title: { ru: 'Сыр, сычужный фермент', ky: 'Сыр, ылыткыч фермент', en: 'Cheese, rennet' },
    why: {
      ru: 'Фермент для сыра бывает микробным и животным. По составу часто не видно.',
      ky: 'Сыр уютуучу фермент микробдук да, малдан да болот. Курамынан көбүнчө көрүнбөйт.',
      en: 'The enzyme may be microbial or from an animal. Often the package does not say.',
    },
    words: '=сыр =сыра =сырный сырн сычуж пепсин cheese rennet pepsin チーズ レンネット',
    unless: { words: 'микробн микроб microbial 微生物', then: 'skip' },
  },
  {
    id: 'insects',
    status: 'doubtful',
    title: { ru: 'Кармин, шеллак', ky: 'Кармин, шеллак', en: 'Carmine, shellac' },
    why: {
      ru: 'Получают из насекомых. Учёные расходятся.',
      ky: 'Курт-кумурскадан алынат. Аалымдардын пикири ар башка.',
      en: 'Made from insects. Scholars differ.',
    },
    words:
      'кармин кошенил шеллак carmine cochineal shellac コチニール カルミン シェラック ラック色素',
    e: '120 904',
  },
  {
    id: 'cysteine',
    status: 'doubtful',
    title: { ru: 'Цистеин', ky: 'Цистеин', en: 'Cysteine' },
    why: {
      ru: 'Бывает из пера, щетины или волос, бывает синтетическим.',
      ky: 'Канаттан, кылдан же чачтан алынат, синтетикалыгы да болот.',
      en: 'May come from feathers, bristle or hair, or be synthetic.',
    },
    words: 'цистеин цистин cystein cystin システイン シスチン',
    e: '910 920 921',
  },
  {
    id: 'nucleotides',
    status: 'doubtful',
    title: {
      ru: 'Усилители вкуса, белковый гидролизат',
      ky: 'Даам күчөткүч, белок гидролизаты',
      en: 'Flavour enhancers, hydrolysed protein',
    },
    why: SOURCE,
    words:
      'гуанилат инозинат рибонуклеотид гидролизат guanylate inosinate ribonucleotide hydrolyzed-protein hydrolysed-protein ' +
      'グアニル酸 イノシン酸 リボヌクレオチド たん白加水分解物 たんぱく加水分解物 蛋白加水分解物',
    e: '542 627 631 635 640 1105',
    unless: { words: FROM_PLANTS, then: 'skip' },
  },
  {
    id: 'flavour',
    status: 'doubtful',
    title: { ru: 'Ароматизатор', ky: 'Жыт бергич', en: 'Flavouring' },
    why: {
      ru: 'Бывает на спирте или с животным сырьём. На упаковке этого не пишут.',
      ky: 'Спиртте же малдан алынган сырьёдон болушу мүмкүн. Таңгакта жазылбайт.',
      en: 'May be made with alcohol or animal matter. The package does not say.',
    },
    words: 'ароматизатор экстракт-ванили flavour flavor vanilla-extract 香料 バニラエキス',
  },
];

/** Look like something on the list, and are not. */
const HARMLESS =
  'виннокаменн винная-кислот винной-кислот винный-камен спиртовой-уксус уксус-спиртов spirit-vinegar ' +
  'sugar-alcohol cetyl-alcohol cetearyl-alcohol stearyl-alcohol blood-orange ginger-beer root-beer ' +
  'made-in-turkey product-of-turkey кокосовое-мяс coconut-meat ' +
  '酒石酸 糖アルコール 果肉 魚肉 大豆肉 鶏卵 猪口';

/**
 * "Without pork", "pork-free", 豚肉不使用: said of this very word. "Without
 * additives" next to bacon says nothing about the bacon.
 */
const DENIED_BEFORE =
  /(?:не содержит|(?<!\p{L})(?:без|no|non|without)|ノン)(?:\s+\p{L}+\s+(?:и|или|or|and))?[\s-]*$/u;
const DENIED_AFTER =
  /^[\s-]*(?:free(?!\p{L})|жок(?!\p{L})|(?:肉|類|由来|成分)*[はを]?(?:不使用|不含|フリー|使用していま|含まれていま|含みませ))/u;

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
  /** Nothing on the list was found. This is not "halal". */
  | 'clear'
  /** Too little to be the ingredients of anything. */
  | 'short'
  /** A script the list has no words in. */
  | 'unread';

export interface Check {
  verdict: Verdict;
  findings: Finding[];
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

/** A word of the list as a pattern that takes the whole word of the text. */
function pattern(raw: string): RegExp {
  const exact = raw.startsWith('=');
  const word = escape(exact ? raw.slice(1) : raw).replace(/-/g, '[\\s-]+');
  if (CJK.test(raw)) return new RegExp(word, 'gu');
  return new RegExp(`(?<![\\p{L}])${word}${exact ? '(?![\\p{L}])' : '\\p{L}*'}`, 'gu');
}

const list = (words: string) => words.split(' ').filter(Boolean);

interface Needle {
  test: RegExp;
  length: number;
  rule: Rule | null;
}

/** The longest first, so "wine vinegar" is not read as wine, nor 果肉 as meat. */
const NEEDLES: readonly Needle[] = [
  ...list(HARMLESS).map((word) => ({ test: pattern(word), length: word.length, rule: null })),
  ...RULES.flatMap((rule) =>
    list(rule.words).map((word) => ({ test: pattern(word), length: word.length, rule })),
  ),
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

export function checkIngredients(text: string): Check {
  const whole = plain(text).trim();
  if (!/\p{L}/u.test(whole)) return { verdict: 'empty', findings: [] };

  const parts = whole.split(/[,、，;；。\n•・|/]+/).filter((part) => /[\p{L}\p{N}]/u.test(part));
  const found = new Map<string, Finding>();

  const add = (rule: Rule, word: string, part: string, at: number) => {
    const softened = rule.unless && says(SOFTENED.get(rule.id)!, part) ? rule.unless.then : null;
    if (softened === 'skip') return;
    const denied =
      DENIED_BEFORE.test(part.slice(0, at)) || DENIED_AFTER.test(part.slice(at + word.length));
    const status = denied || softened === 'doubtful' ? 'doubtful' : rule.status;
    const before = found.get(rule.id);
    if (!before) {
      const { id, title, why } = rule;
      found.set(id, { id, status, title, why, found: [word], denied });
      return;
    }
    if (!before.found.includes(word)) before.found.push(word);
    // One clear mention outweighs any number of softened ones.
    if (status === 'forbidden') before.status = 'forbidden';
    before.denied = before.denied && denied;
  };

  for (const part of parts) {
    let rest = part;
    for (const { test, rule } of NEEDLES) {
      rest = rest.replace(test, (word: string, at: number) => {
        if (rule) add(rule, word, part, at);
        return ' '.repeat(word.length);
      });
    }
    // E471, Е-471 with a Cyrillic letter, INS 471.
    for (const match of part.matchAll(/(?<![\p{L}\p{N}])(?:[eе]|ins)[\s-]?(\d{3,4}[a-f]?)/gu)) {
      const [word, number] = match;
      const rule = ADDITIVES.get(number) ?? ADDITIVES.get(number.replace(/[a-f]$/, ''));
      if (rule) add(rule, word.toUpperCase(), part, match.index);
    }
  }

  const findings = [...found.values()].sort(
    (a, b) => Number(b.status === 'forbidden') - Number(a.status === 'forbidden'),
  );
  const verdict: Verdict = findings.some((item) => item.status === 'forbidden')
    ? 'forbidden'
    : UNKNOWN_SCRIPT.test(whole)
      ? 'unread'
      : findings.length > 0
        ? 'doubtful'
        : parts.length < 3
          ? 'short'
          : 'clear';
  return { verdict, findings };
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
