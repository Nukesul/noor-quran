import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import {
  isArabicText,
  nameOf,
  partsFromSegments,
  pasted,
  splitIntoParts,
  tokenize,
} from '../services/memo/parts.ts';

const quran = Array.from({ length: 114 }, (_, i) => {
  const { u } = JSON.parse(readFileSync(`data/quran/s/${i + 1}.json`, 'utf8')) as { u: string[] };
  return u;
}).flat();

const DUA = 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي';

test('every ayah is taken for Arabic, however many marks it has', () => {
  assert.deepEqual(
    quran.filter((ayah) => !isArabicText(ayah)),
    [],
  );
  assert.ok(isArabicText(DUA));
  for (const other of [
    'О Аллах, Ты Прощающий, любишь прощать',
    'Аллахым, Сен кечиримдүүсүң',
    'Allahumma innaka afuwwun',
    '— 2:255',
    '',
  ]) {
    assert.equal(isArabicText(other), false, other);
  }
});

test('an ayah is cut into parts one can hold in mind, and no word is lost', () => {
  for (const ayah of quran) {
    const parts = splitIntoParts(ayah);
    // Seven, and a tail of one or two that is not worth a round of its own.
    assert.ok(Math.max(...parts.map((part) => part.length)) <= 9, ayah);
    assert.equal(parts.flat().join(' '), tokenize(ayah).join(' '));
  }
  const throne = partsFromSegments([quran[261]]);
  assert.equal(throne.flatMap(({ words }) => words).join(' '), tokenize(quran[261]).join(' '));
  assert.ok(throne.length > 5);
});

test('a text without a name is called by its first words, readable ones if there are any', () => {
  assert.equal(nameOf(DUA, 'О Аллах, Ты Прощающий, любишь прощать.'), 'О Аллах, Ты Прощающий…');
  assert.equal(nameOf(DUA, ' '), 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ…');
  assert.equal(nameOf('Дуа перед сном', 'что-то'), 'Дуа перед сном');
});

test('a dua copied with its meaning falls into the two fields', () => {
  const meaning = 'О Аллах, Ты Прощающий, любишь прощать, прости же меня.';
  assert.deepEqual(pasted(`${DUA}\r\n\r\n${meaning}\r\n— Тирмизи, 3513`), {
    text: DUA,
    translation: `${meaning}\n— Тирмизи, 3513`,
  });
  // In one language nothing is taken apart, and line breaks stay.
  assert.deepEqual(pasted(` ${meaning}\nАминь `), { text: `${meaning}\nАминь`, translation: '' });
  assert.deepEqual(pasted(DUA), { text: DUA, translation: '' });
  assert.deepEqual(pasted(' \n '), { text: '', translation: '' });
});
