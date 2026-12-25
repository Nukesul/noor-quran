import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { normalize, toTerm } from '../services/search/normalize.ts';
import { mend, slips } from '../services/search/typos.ts';

test('slips: a letter changed, missed, added, two swapped', () => {
  assert.equal(slips('терпение', 'терпение', 2), 0);
  assert.equal(slips('тирпение', 'терпение', 2), 1);
  assert.equal(slips('терпние', 'терпение', 2), 1);
  assert.equal(slips('тепрение', 'терпение', 2), 1);
  assert.equal(slips('рай', 'терпение', 2), 3);
});

test('slips: a letter that neither sounds nor stands near makes another word', () => {
  assert.equal(slips('намас', 'намаз', 1), 1);
  assert.equal(slips('шорты', 'шорте', 1), 1);
  assert.equal(slips('длинн', 'джинн', 1), 2);
  assert.equal(slips('коробка', 'коронка', 1), 2);
});

const texts = Array.from({ length: 114 }, (_, i) => {
  const surah = JSON.parse(readFileSync(`data/quran/s/${i + 1}.json`, 'utf8')) as { k: string[] };
  return normalize(surah.k.join(' '));
});
/** Every word of the texts, with how often it is met. */
const known = new Map<string, number>();
for (const word of texts.join(' ').split(/[\s|]+/)) {
  if (word) known.set(word, (known.get(word) ?? 0) + 1);
}
const fix = (query: string) => mend(query, known, (word) => toTerm(word)?.value ?? word);

test('a mistyped word becomes the word of the translation', () => {
  assert.equal(fix('тирпение'), 'терпение');
  assert.match(fix('милостиня'), /^милостын/);
  assert.match(fix('пакаяние'), /^покаяни/);
});

test('a right word the translation only has with another ending or another beginning stays', () => {
  for (const query of [
    'нравится',
    'находилась',
    'продавать',
    'поведение',
    'прочитать',
    'поднимать',
  ]) {
    assert.equal(fix(query), query);
  }
});

test('a right word, a short one and a name nobody knows stay as they are', () => {
  for (const query of ['терпение', 'молитвой', 'рай', 'муса и море', 'الصبر', 'электричество']) {
    assert.equal(fix(query), query);
  }
});
