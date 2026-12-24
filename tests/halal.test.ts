import assert from 'node:assert/strict';
import { test } from 'node:test';

import { barcodeOf, checkIngredients, RULES } from '../services/halal/check.ts';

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

test('every rule says what it is and why, in three languages', () => {
  for (const { id, title, why } of RULES) {
    for (const language of ['ru', 'ky', 'en'] as const) {
      assert.ok(title[language] && why[language], id);
    }
  }
});
