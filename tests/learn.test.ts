import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  clipsOf,
  isClosed,
  pathOf,
  pauseAfter,
  ratingFromHints,
  startOf,
} from '../services/study/learn.ts';

const words = (segment: number, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ segment, index: from + i }));
const times: [number, number][] = [
  [0, 500],
  [500, 900],
  [900, 1600],
];

const steps = (rounds: number, sound: boolean) =>
  pathOf(rounds, sound).map(({ round, step }) => `${round}:${step}`);

test('one item: hear, repeat, say with words closed, say by heart', () => {
  assert.deepEqual(steps(1, true), ['0:listen', '0:repeat', '0:hide', '0:recite']);
  assert.deepEqual(steps(1, false), ['0:read', '0:hide', '0:recite']);
});

test('a long item: each part, then the whole; by heart only once, at the end', () => {
  assert.deepEqual(steps(3, true), [
    ...['0:listen', '0:repeat', '0:hide'],
    ...['1:listen', '1:repeat', '1:hide'],
    ...['2:listen', '2:hide', '2:recite'],
  ]);
  for (const rounds of [1, 2, 5]) {
    for (const sound of [true, false]) {
      const path = pathOf(rounds, sound);
      assert.equal(path.filter(({ step }) => step === 'recite').length, 1);
      assert.equal(path[path.length - 1].step, 'recite');
      // Never more than four things to do with one part: what a head can hold.
      for (let round = 0; round < rounds; round++) {
        assert.ok(path.filter((item) => item.round === round).length <= 4);
      }
    }
  }
});

test('a new item begins at the start, a review by heart, a failed one at repeating', () => {
  const short = pathOf(1, true);
  assert.equal(startOf(short, 'new'), 0);
  assert.equal(short[startOf(short, 'again')].step, 'repeat');
  assert.equal(short[startOf(short, 'review')].step, 'recite');
  const long = pathOf(4, true);
  assert.deepEqual(long[startOf(long, 'again')], { round: 3, step: 'hide' });
  const silent = pathOf(1, false);
  assert.equal(silent[startOf(silent, 'again')].step, 'read');
});

test('words close little by little', () => {
  const closed = (level: 'all' | 'half' | 'letters') =>
    [0, 1, 2, 3].filter((index) => isClosed(level, index)).length;
  assert.deepEqual([closed('all'), closed('half'), closed('letters')], [0, 2, 4]);
});

test('a whole ayah plays whole, a part by the times of its words', () => {
  assert.deepEqual(clipsOf(words(0, 0, 2), [3], [times]), [{ ayah: 0 }]);
  assert.deepEqual(clipsOf(words(0, 1, 2), [3], [times]), [{ ayah: 0, fromMs: 500, toMs: 1600 }]);
});

test('without word times a part plays the whole ayah, never a wrong place', () => {
  assert.deepEqual(clipsOf(words(0, 1, 2), [3], [null]), [{ ayah: 0 }]);
});

test('several ayahs play one after another', () => {
  const both = [...words(0, 0, 2), ...words(1, 0, 1)];
  assert.deepEqual(clipsOf(both, [3, 2], [times, null]), [{ ayah: 0 }, { ayah: 1 }]);
});

test('the pause is longer than what was heard, within reason', () => {
  assert.ok(pauseAfter(5000) > 5000);
  assert.equal(pauseAfter(100), 1500);
  assert.equal(pauseAfter(120_000), 25_000);
});

test('hints asked for suggest the rating', () => {
  assert.deepEqual([0, 1, 2, 3].map(ratingFromHints), ['know', 'unsure', 'unsure', 'forgot']);
});
