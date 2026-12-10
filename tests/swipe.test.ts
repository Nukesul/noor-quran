import assert from 'node:assert/strict';
import { test } from 'node:test';

import { firstUnfinished, swipeOutcome } from '../services/gestures/swipe.ts';

test('a short drag springs back', () => {
  assert.equal(swipeOutcome(60, 0.1, 400), 'back');
});

test('past a third of the width the card goes', () => {
  assert.equal(swipeOutcome(140, 0, 400), 'right');
  assert.equal(swipeOutcome(-140, 0, 400), 'left');
});

test('a quick flick goes even if short', () => {
  assert.equal(swipeOutcome(-50, -1.2, 400), 'left');
});

test('a flick against the drag does not go', () => {
  assert.equal(swipeOutcome(150, -1.2, 400), 'back');
});

test('the pager opens on the first unfinished card', () => {
  assert.equal(firstUnfinished([true, true, false, false]), 2);
  assert.equal(firstUnfinished([true, true]), 0);
  assert.equal(firstUnfinished([]), 0);
});
