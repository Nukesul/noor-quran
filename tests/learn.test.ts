import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clipsOf, isClosed, pauseAfter, ratingFromHints } from '../services/study/learn.ts';

const words = (segment: number, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ segment, index: from + i }));
const times: [number, number][] = [
  [0, 500],
  [500, 900],
  [900, 1600],
];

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
