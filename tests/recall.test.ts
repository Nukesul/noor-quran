import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  chooseWord,
  createRecall,
  pickOptions,
  ratingFromMistakes,
} from '../services/study/recall.ts';

const fixed = () => 0.42;

test('options hold the right word and real others, never the right word twice', () => {
  const options = pickOptions('هُوَ', ['قُلْ', 'هُوَ', 'هو', 'ٱللَّهُ', 'أَحَدٌ'], 3, fixed);
  assert.equal(options.length, 3);
  assert.ok(options.includes('هُوَ'));
  assert.equal(options.filter((word) => word.replace(/[ً-ٰٟ]/g, '') === 'هو').length, 1);
});

test('with too few other words, there are fewer options rather than invented ones', () => {
  assert.deepEqual(pickOptions('a', ['a', 'b'], 3, fixed).sort(), ['a', 'b']);
});

test('the given first word is shown; recall starts after it', () => {
  const state = createRecall(['w0', 'w1', 'w2'], 1);
  assert.equal(state.position, 1);
});

test('a right choice moves on, a wrong one counts', () => {
  let s = createRecall(['w0', 'w1', 'w2'], 1);
  s = chooseWord(s, 'w2');
  assert.equal(s.mistakes, 1);
  assert.equal(s.position, 1);
  s = chooseWord(s, 'w1');
  assert.equal(s.position, 2);
});

test('two misses at one place reveal the word and move on, both counted', () => {
  let s = createRecall(['w0', 'w1', 'w2'], 1);
  s = chooseWord(s, 'x');
  s = chooseWord(s, 'y');
  assert.equal(s.position, 2);
  assert.equal(s.mistakes, 2);
  assert.deepEqual(s.revealed, [1]);
});

test('finished after the last word', () => {
  let s = createRecall(['w0', 'w1'], 1);
  s = chooseWord(s, 'w1');
  assert.equal(s.done, true);
});

test('mistakes decide the schedule', () => {
  assert.equal(ratingFromMistakes(0), 'know');
  assert.equal(ratingFromMistakes(2), 'unsure');
  assert.equal(ratingFromMistakes(3), 'forgot');
});
