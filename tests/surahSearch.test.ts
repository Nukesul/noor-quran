import assert from 'node:assert/strict';
import { test } from 'node:test';

import { stemTerm } from '../services/search/normalize.ts';
import { findSurahs, foldName, type SurahNames } from '../services/search/surahs.ts';

const LIST: SurahNames[] = [
  { number: 1, names: ['Аль-Фатиха', 'Al-Fatihah', 'الفاتحة', 'Открывающая Коран'] },
  { number: 2, names: ['Аль-Бакара', 'Al-Baqarah', 'البقرة', 'Корова'] },
  { number: 18, names: ['Аль-Кахф', 'Al-Kahf', 'الكهف', 'Пещера'] },
  { number: 36, names: ['Ясин', 'Ya-Sin', 'يس', 'Йа Син'] },
  { number: 67, names: ['Аль-Мульк', 'Al-Mulk', 'الملك', 'Власть'] },
  { number: 112, names: ['Аль-Ихлас', 'Al-Ikhlas', 'الإخلاص', 'Искренность'] },
  { number: 114, names: ['Ан-Нас', 'An-Nas', 'الناس', 'Люди'] },
];

test('folds article, hyphens and case', () => {
  assert.equal(foldName('Аль-Фатиха'), 'фатиха');
  assert.equal(foldName('An-Nas'), 'nas');
  assert.equal(foldName('Ya-Sin'), 'yasin');
  assert.equal(foldName('الفاتحة'), 'فاتحه');
});

test('finds by name in any alphabet, with or without the article', () => {
  assert.deepEqual(findSurahs('фатиха', LIST), [1]);
  assert.deepEqual(findSurahs('Аль-Фатиха', LIST), [1]);
  assert.deepEqual(findSurahs('kahf', LIST), [18]);
  assert.deepEqual(findSurahs('ясин', LIST), [36]);
  assert.deepEqual(findSurahs('الكهف', LIST), [18]);
  assert.deepEqual(findSurahs('корова', LIST), [2]);
  assert.deepEqual(findSurahs('мулк', LIST), [67]);
});

test('finds by number, ignores noise', () => {
  assert.deepEqual(findSurahs('18', LIST), [18]);
  assert.deepEqual(findSurahs('0', LIST), []);
  assert.deepEqual(findSurahs('а', LIST), []);
  assert.deepEqual(findSurahs('терпение', LIST), []);
});

test('a topic word is a stem already and is not cut again', () => {
  assert.deepEqual(stemTerm('родител'), { value: 'родител', mode: 'prefix' });
  assert.deepEqual(stemTerm('=пост'), { value: 'пост', mode: 'exact' });
});
