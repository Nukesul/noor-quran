import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { cyrillicPieces, cyrillicReading } from '../services/quran/cyrillic.ts';
import { quranWords } from '../services/study/words.ts';

/** The ayahs as they ship with the app; the first of a surah without its basmala. */
function ayah(surah: number, number: number): string[] {
  const { u } = JSON.parse(readFileSync(`data/quran/s/${surah}.json`, 'utf8')) as { u: string[] };
  const words = quranWords(u[number - 1].replace(/^\ufeff/, ''));
  return number === 1 && surah !== 1 && surah !== 9 ? words.slice(4) : words;
}
const ky = (surah: number, number: number) => cyrillicReading(ayah(surah, number), 'ky');
const ru = (surah: number, number: number) => cyrillicReading(ayah(surah, number), 'ru');

test('the Fatiha, as every child learns it', () => {
  assert.equal(ky(1, 1), 'Бисмиллаахир-рахмаанир-рахиим');
  assert.equal(ky(1, 2), 'Ал-хамду лиллаахи раббил-ааламиин');
  assert.equal(ky(1, 5), 'Ийяака наъбуду ваъийяака настаъиин');
  assert.equal(ky(1, 6), 'Ихдинас-сыраатал-мустакыым');
  assert.equal(ky(1, 7), 'Сыраатал-лазиина анъамта алайхим гайрил-магдууби алайхим валад-дааллиин');
});

test('Russian softens the lam, but not in the name of Allah', () => {
  assert.equal(ru(1, 2), 'Аль-хамду лиллаахи раббиль-аалямиин');
  assert.equal(ru(112, 1), 'Куль хуваллааху ахад');
  assert.equal(ru(112, 3), 'Лям ялид валям юуляд');
});

test('the last vowel falls silent where one stops', () => {
  assert.equal(ky(112, 2), 'Аллаахус-самад');
  assert.equal(ky(101, 1), 'Ал-каариъах'); // ة at the end is a breath
  assert.equal(ky(110, 3).endsWith('тавваабаа'), true); // tanwin of fatha becomes a long a
});

test('tanwin and nun give way to the letter after them', () => {
  assert.match(ky(2, 5), /худам-мир-раббихим/); // hudan min rabbihim
  assert.match(ky(97, 3), /хайрум-мин/); // khayrun min
});

test('letters at the head of a surah are said by their names', () => {
  assert.equal(ky(2, 1), 'Алиф лаам миим');
  assert.equal(ky(36, 1), 'Яа сиин');
  assert.equal(ky(19, 1), 'Кааф хаа яа айн саад');
});

test('a part cut inside an ayah keeps the vowel the reciter says there', () => {
  const words = ayah(1, 2).slice(0, 2);
  assert.equal(cyrillicReading(words, 'ky', { open: true }), 'Ал-хамду лиллаахи');
  assert.equal(cyrillicReading(words, 'ky'), 'Ал-хамду лиллаах');
});

test('the reading comes apart word by word, each with what it gives to the one before', () => {
  assert.deepEqual(cyrillicPieces(ayah(1, 2), 'ky'), [
    'Ал-хамду',
    ' лиллаахи',
    ' рабби',
    'л-ааламиин',
  ]);
  assert.deepEqual(cyrillicPieces(ayah(1, 1), 'ky'), ['Бисми', 'ллаахи', 'р-рахмаани', 'р-рахиим']);
});

test('every word of the Quran has its own piece of the reading, and none is empty', () => {
  for (let surah = 1; surah <= 114; surah++) {
    const { u } = JSON.parse(readFileSync(`data/quran/s/${surah}.json`, 'utf8')) as { u: string[] };
    for (const [at, text] of u.entries()) {
      const words = quranWords(text.replace(/^\ufeff/, ''));
      const pieces = cyrillicPieces(words, 'ky');
      assert.equal(pieces.length, words.length, `${surah}:${at + 1}`);
      assert.ok(
        pieces.every((piece) => /\p{L}/u.test(piece)),
        `${surah}:${at + 1}`,
      );
    }
  }
});

test('every ayah of the Quran gives only Cyrillic letters', () => {
  let count = 0;
  for (let surah = 1; surah <= 114; surah++) {
    const { u } = JSON.parse(readFileSync(`data/quran/s/${surah}.json`, 'utf8')) as { u: string[] };
    for (const text of u) {
      const words = quranWords(text.replace(/^\ufeff/, ''));
      for (const language of ['ru', 'ky'] as const) {
        const line = cyrillicReading(words, language);
        assert.match(line, /^[А-Яа-я ,\-]+$/, `${surah}: ${line}`);
      }
      count++;
    }
  }
  assert.equal(count, 6236);
});
