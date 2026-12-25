import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SURAH_INDEX } from '../constants/surahIndex.ts';
import { FACTS, factById, factsLike } from '../services/ask/facts/index.ts';
import { helpNumber } from '../services/ask/help.ts';
import { ayahsIn, hadithsIn, tokensOf } from '../services/ask/refs.ts';
import { understand } from '../services/ask/understand.ts';

const exists = (surah: number, ayah: number) =>
  ayah >= 1 && ayah <= (SURAH_INDEX[surah - 1]?.versesCount ?? 0);

test('every answer is one of a kind and leads only to answers that exist', () => {
  assert.equal(new Set(FACTS.map(({ id }) => id)).size, FACTS.length);
  for (const { id, next } of FACTS)
    for (const other of next ?? []) {
      assert.ok(factById(other), `${id} → ${other}`);
      assert.notEqual(other, id);
    }
});

test('an answer names the same places in every language, and they exist', () => {
  for (const { id, a } of FACTS) {
    const [ru, ky, en] = a.map((text) =>
      [
        ...ayahsIn(text).map(({ surah, ayah }) => `${surah}:${ayah}`),
        ...hadithsIn(text).map(({ collection, number }) => `${collection} ${number}`),
      ].sort(),
    );
    assert.deepEqual(ky, ru, `${id}: Kyrgyz`);
    assert.deepEqual(en, ru, `${id}: English`);
    for (const { surah, ayah } of ayahsIn(a[0]))
      assert.ok(exists(surah, ayah), `${id} ${surah}:${ayah}`);
    // A hadith whose book is not known here could not be opened.
    for (const text of a) {
      const written =
        text.match(/\((Бухари|Муслим|Абу Дауд|Bukhari|Muslim|Abu Dawud), \d+\)/g) ?? [];
      assert.equal(hadithsIn(text).length, written.length, `${id}: ${written}`);
    }
  }
});

test('an answer is short enough to be read, and long enough to be one', () => {
  for (const { id, a } of FACTS)
    for (const text of a)
      assert.ok(text.length >= 40 && text.length <= 320, `${id}: ${text.length}`);
});

test('its own question leads to each answer, in every language', () => {
  for (const { id, q } of FACTS)
    for (const question of q)
      assert.deepEqual(understand(question), { kind: 'fact', id }, question);
});

test('someone in trouble is heard before anything else', () => {
  for (const [text, id] of [
    ['можно ли читать намаз если хочу умереть', 'life'],
    ['муж бьет меня и не дает делать намаз', 'danger'],
    ['өлгүм келип жатат, намаз жардам береби', 'life'],
  ])
    assert.deepEqual(understand(text), { kind: 'fact', id }, text);
  for (const id of ['life', 'danger', 'forced']) assert.ok(factById(id)?.call, id);
});

test('help is called by the number of the country the phone is in', () => {
  assert.equal(helpNumber('life', 'Asia/Bishkek'), '103');
  assert.equal(helpNumber('danger', 'Asia/Bishkek'), '102');
  assert.equal(helpNumber('life', 'Asia/Tokyo'), '119');
  assert.equal(helpNumber('danger', 'Asia/Tokyo'), '110');
  assert.equal(helpNumber('life', 'Europe/Moscow'), '112');
  assert.equal(helpNumber('life', undefined), '112');
});

test('a place in brackets is one word that opens, whatever stands after it', () => {
  const tokens = tokensOf('Так сказано (2:255). И ещё (Бухари, 8), и (Абу Дауд, 864).');
  assert.deepEqual(
    tokens.map(({ text }) => text),
    ['Так', 'сказано', '(2:255).', 'И', 'ещё', '(Бухари, 8),', 'и', '(Абу Дауд, 864).'],
  );
  assert.deepEqual(tokens[2].ayah, { surah: 2, ayah: 255 });
  assert.deepEqual(tokens[5].hadith, { collection: 'bukhari', book: 2, number: 8 });
  assert.deepEqual(tokens[7].hadith, { collection: 'abudawud', book: 2, number: 864 });
});

test('questions are offered while one is being typed', () => {
  const ids = factsLike('омовен', 0, 4).map(({ id }) => id);
  assert.ok(ids.includes('wudu') && ids.length <= 4, ids.join());
  // First the one it is understood as, though its words are other ones; and it stands once.
  assert.equal(factsLike('никях', 0, 4)[0]?.id, 'nikah');
  const debts = factsLike('можно ли брать в долг', 0, 4).map(({ id }) => id);
  assert.equal(debts[0], 'debt');
  assert.equal(new Set(debts).size, debts.length);
  // Not to someone typing about something else, and never those about harm.
  assert.deepEqual(factsLike('как', 0, 4), []);
  assert.ok(factsLike('умереть', 0, 9).every(({ call }) => !call));
});
