import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  alignedTimings,
  firstLetterCue,
  firstSyllableCue,
  quranWords,
  wordTranslits,
} from '../services/study/words.ts';

test('pause marks standing alone join the word before them', () => {
  assert.deepEqual(quranWords('ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ'), [
    'ٱلْقَيُّومُ ۚ',
    'لَا',
    'تَأْخُذُهُۥ',
  ]);
});

test('a lone ayah-end or sajdah mark is not a word either', () => {
  assert.equal(quranWords('قُلْ هُوَ ٱللَّهُ أَحَدٌ ۩').length, 4);
});

test('timings are used only when they cover exactly the same words', () => {
  const words = ['a', 'b', 'c'];
  assert.deepEqual(alignedTimings(words, [0, 1, 10, 90, 1, 2, 100, 190, 2, 3, 200, 290]), [
    [10, 90],
    [100, 190],
    [200, 290],
  ]);
  assert.equal(alignedTimings(words, [0, 1, 10, 90, 1, 2, 100, 190]), null);
});

test('a segment spanning two words gives both words its range', () => {
  assert.deepEqual(alignedTimings(['a', 'b'], [0, 2, 10, 90]), [
    [10, 90],
    [10, 90],
  ]);
});

test('the cue is the first letter with its marks', () => {
  // Joined to what is hidden after it: قـ, not a ق standing alone.
  assert.equal(firstLetterCue('قُلْ'), 'قُ\u200d');
});

test('after the article the cue reaches the first letter of the word itself', () => {
  assert.equal(firstLetterCue('ٱللَّهُ'), 'ٱللَّ\u200d');
  assert.equal(firstLetterCue('ٱلرَّحْمَٰنِ'), 'ٱلرَّ');
  assert.equal(firstLetterCue('وَٱلْأَرْضِ'), 'وَ');
  assert.equal(firstLetterCue('الحمد'), 'الح\u200d');
});

test('word transliteration only when the counts agree', () => {
  assert.deepEqual(wordTranslits('Qul huwa Allahu ahadun', 4), ['Qul', 'huwa', 'Allahu', 'ahadun']);
  assert.equal(wordTranslits('Allahu alssamadu', 3), null);
});

test('the cue in letters one knows goes past the article, to the first vowel', () => {
  assert.equal(firstSyllableCue(' лиллаахи'), ' ли');
  assert.equal(firstSyllableCue('л-ааламиин'), 'л-а');
  assert.equal(firstSyllableCue('Ал-хамду'), 'Ал-ха');
  assert.equal(firstSyllableCue('р-рахмаани'), 'р-ра');
  assert.equal(firstSyllableCue(' lillahi'), ' li');
});
