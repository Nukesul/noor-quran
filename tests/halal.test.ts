import assert from 'node:assert/strict';
import { test } from 'node:test';

import { barcodeOf, checkIngredients, RULES } from '../services/halal/check.ts';
import { read } from '../services/halal/product.ts';

const ids = (text: string) =>
  checkIngredients(text)
    .findings.map((item) => item.id)
    .sort();
const verdict = (text: string) => checkIngredients(text).verdict;

test('what is forbidden is found in every language of the list', () => {
  for (const text of [
    'мука, сахар, свиной жир, соль',
    'ун, кант, чочконун майы, туз',
    'flour, sugar, lard, salt',
    '小麦粉、砂糖、ラード、食塩',
    '小麦粉、砂糖、豚肉、食塩',
    'しょうゆ、みりん、砂糖',
    '醤油、清酒、砂糖',
    'соль, вода, белое вино',
    'мука, ром, сахар',
  ]) {
    assert.equal(verdict(text), 'forbidden', text);
  }
});

test('half-width kana is read like the full one', () => {
  assert.deepEqual(ids('砂糖､ｾﾞﾗﾁﾝ､水'), ['gelatin']);
});

test('what cannot be told is doubtful', () => {
  assert.deepEqual(ids('砂糖、ショートニング/乳化剤、香料'), [
    'emulsifier',
    'flavour',
    'shortening',
  ]);
  assert.deepEqual(ids('вода, желатин, сахар'), ['gelatin']);
  assert.deepEqual(ids('мука, вода, Е471, E-120, E472e'), ['emulsifier', 'insects']);
  assert.equal(verdict('вода, желатин, сахар'), 'doubtful');
  assert.deepEqual(ids('鶏肉、塩、水'), ['meat']);
  // Pork is said once, not a second time as "some meat".
  assert.deepEqual(ids('豚肉、塩、水'), ['pork']);
});

test('a source named next to it settles it, and only it', () => {
  assert.equal(verdict('sugar, cocoa, emulsifiers: lecithins (SOYA), vanillin'), 'clear');
  assert.equal(verdict('砂糖、水、乳化剤（大豆由来）、塩'), 'clear');
  assert.deepEqual(ids('соль, эмульгатор (соевый лецитин, E471), вода'), ['emulsifier']);
  assert.equal(verdict('вода, рыбный желатин, сахар'), 'clear');
  // Pork gelatine is pork, whatever else it is.
  assert.equal(verdict('вода, желатин (свиной), сахар'), 'forbidden');
});

test('look-alikes are left alone', () => {
  for (const text of [
    'виноград, сахар, вода',
    'сок, винная кислота, вода',
    'спиртовой уксус, соль, вода',
    '果肉、砂糖、酒石酸',
    '鶏卵、牛乳、砂糖',
    'ginger, sugar, blood orange',
    'салат, соль, масло',
    'мука, ромашка, сахар',
    'hamburger bun, champignon, water',
  ]) {
    assert.deepEqual(ids(text), [], text);
  }
  assert.deepEqual(ids('соль, винный уксус, вода'), ['winevinegar']);
  assert.deepEqual(ids('みりん風調味料、水、塩'), ['alcohol']);
});

test('"without" is never taken for a proof, nor for a crime', () => {
  const [found] = checkIngredients('вода, не содержит свинины, соль').findings;
  assert.equal(found.status, 'doubtful');
  assert.equal(found.denied, true);
  // Said once plainly, it is there.
  assert.equal(verdict('без свинины, свинина, соль'), 'forbidden');
  assert.equal(verdict('豚肉不使用、水、塩'), 'doubtful');
  assert.equal(verdict('water, alcohol-free wine, salt'), 'forbidden');
  // "Without" said of something else changes nothing.
  assert.equal(verdict('無添加ベーコン、水、塩'), 'forbidden');
  assert.equal(verdict('non-gmo pork, water, salt'), 'forbidden');
});

test('turkey ham is not pork, but its slaughter is not known', () => {
  assert.equal(verdict('ветчина из индейки, соль, вода'), 'doubtful');
  assert.equal(verdict('ветчина, соль, вода'), 'forbidden');
});

test('nothing is concluded from too little, or from a script the list cannot read', () => {
  assert.equal(verdict('  123 '), 'empty');
  assert.equal(verdict('Сникерс'), 'short');
  assert.equal(verdict('밀가루, 설탕, 소금, 물'), 'unread');
  assert.equal(verdict('мука, вода, соль'), 'clear');
});

test('a barcode is told from ingredients, and a slip of the finger is seen', () => {
  assert.deepEqual(barcodeOf('3017620422003'), { code: '3017620422003', valid: true });
  assert.deepEqual(barcodeOf('4 901777 018888')?.code, '4901777018888');
  assert.equal(barcodeOf('3017620422004')?.valid, false);
  assert.equal(barcodeOf('E471'), null);
});

test('an additive with no source named is told apart from a real doubt', () => {
  assert.equal(verdict('мука, сахар, эмульгатор, ароматизатор'), 'minor');
  assert.equal(verdict('小麦粉、砂糖、乳化剤、香料'), 'minor');
  // One real doubt among them, and the whole is doubtful.
  assert.equal(verdict('мука, эмульгатор, желатин'), 'doubtful');
  assert.equal(checkIngredients('мука, эмульгатор, желатин').findings[0].id, 'gelatin');
});

test('the strength of a drink is read off its label', () => {
  assert.equal(verdict('вода, солод, алк. 4,5% об.'), 'forbidden');
  assert.equal(verdict('water, malt, alc. 5% vol'), 'forbidden');
  assert.equal(verdict('水、麦芽、アルコール分5%'), 'forbidden');
  assert.equal(verdict('вода, солод, алк. 0,5% об.'), 'doubtful');
  assert.equal(verdict('какао 70 %, сахар, жир 3,2 %'), 'clear');
  assert.deepEqual(ids('вода, солод, хмель'), ['hops']);
});

test('"сыра" is beer in Kyrgyz and "of cheese" in Russian', () => {
  assert.equal(verdict('суу, сыра, туз, көк чөп'), 'forbidden');
  assert.deepEqual(ids('мука, 20 г сыра, соль'), ['rennet']);
});

test('what was found is marked where it stands', () => {
  const given = 'Мука, Свиной жир, соль';
  const { text, marks } = checkIngredients(given);
  assert.equal(text, given);
  assert.deepEqual(
    marks.map(({ start, end }) => text.slice(start, end)),
    ['Свиной'],
  );
  // Half-width kana grows shorter when it is read, and the marks follow what is shown.
  const kana = checkIngredients('砂糖､ｾﾞﾗﾁﾝ､水');
  assert.deepEqual(
    kana.marks.map(({ start, end }) => kana.text.slice(start, end)),
    ['ゼラチン'],
  );
});

test('an E-number asked about alone has an answer', () => {
  assert.equal(verdict('E471'), 'minor');
  assert.equal(verdict('Е120'), 'doubtful');
  assert.equal(verdict('E330'), 'clear');
});

test('what the open base knows besides the ingredients counts too', () => {
  // A vegan mark settles gelatine, not wine.
  assert.equal(checkIngredients('вода, желатин, сахар', { vegan: true }).verdict, 'clear');
  assert.equal(checkIngredients('вода, вино, сахар', { vegan: true }).verdict, 'forbidden');
  assert.equal(checkIngredients('', { alcoholic: true }).verdict, 'forbidden');
  assert.equal(checkIngredients('апельсиновый сок', { complete: true }).verdict, 'clear');
  assert.equal(checkIngredients('вода, желатин, сахар', { marked: true }).verdict, 'marked');
  // A mark does not whitewash what is named.
  assert.equal(checkIngredients('вода, свинина, соль', { marked: true }).verdict, 'forbidden');
});

test('a product written in another language is read by its English names', () => {
  const german = read(
    {
      product_name: 'Salami',
      lang: 'de',
      ingredients_lc: 'de',
      ingredients_text: 'Schweinefleisch, Speisesalz',
      ingredients_tags: ['en:pork-meat', 'en:meat', 'en:salt'],
    },
    'ru',
  );
  assert.ok(german.kind === 'found');
  assert.equal(german.product.ingredients, 'pork meat, meat, salt');
  assert.equal(german.product.known.foreign, false);
  assert.equal(
    checkIngredients(german.product.ingredients, german.product.known).verdict,
    'forbidden',
  );

  // One name the base does not know, and nothing is promised.
  const italian = read(
    {
      product_name: 'Orsetti',
      ingredients_lc: 'it',
      ingredients_text: 'zucchero, gelatine',
      ingredients_tags: ['en:sugar', 'it:gelatine'],
    },
    'ky',
  );
  assert.ok(italian.kind === 'found');
  assert.equal(
    checkIngredients(italian.product.ingredients, italian.product.known).verdict,
    'unread',
  );
});

test('a product without ingredients is said to have none, unless enough is known', () => {
  assert.equal(read({ product_name: 'Чай' }, 'ru').kind, 'noIngredients');
  const beer = read({ product_name: 'Beer', categories_tags: ['en:alcoholic-beverages'] }, 'ru');
  assert.ok(beer.kind === 'found' && beer.product.known.alcoholic);
  const marked = read({ product_name: 'Sausage', labels_tags: ['en:halal'] }, 'ru');
  assert.ok(marked.kind === 'found' && marked.product.known.marked);
  // The name in the language of the app comes first.
  const named = read(
    { product_name: 'Milk', product_name_ru: 'Молоко', ingredients_text_ru: 'молоко' },
    'ru',
  );
  assert.ok(named.kind === 'found' && named.product.name === 'Молоко');
});

test('every rule says what it is and why, in three languages, and how it stands on a package', () => {
  for (const { id, title, why, look, status } of RULES) {
    // The examples must be words the list itself finds.
    for (const example of look) {
      const found = checkIngredients(example).findings.find((item) => item.id === id);
      assert.ok(found, `${id}: ${example}`);
      assert.equal(found.status, status, `${id}: ${example}`);
    }
    for (const language of ['ru', 'ky', 'en'] as const) {
      assert.ok(title[language] && why[language], id);
    }
  }
});
