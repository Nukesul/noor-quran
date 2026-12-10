import assert from 'node:assert/strict';
import { test } from 'node:test';

import { LONG_ITEM_WORDS, stepsFor } from '../services/study/steps.ts';

test('a short item is one step: the whole, which is rated', () => {
  assert.deepEqual(stepsFor(1), [{ parts: [0], whole: true }]);
});

test('a long item is learned part by part, joined, and only the last step is the whole', () => {
  assert.deepEqual(stepsFor(3), [
    { parts: [0], whole: false },
    { parts: [1], whole: false },
    { parts: [0, 1], whole: false },
    { parts: [2], whole: false },
    { parts: [0, 1, 2], whole: true },
  ]);
});

test('the long-item threshold is in words', () => {
  assert.equal(typeof LONG_ITEM_WORDS, 'number');
});
