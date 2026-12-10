import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  increment,
  milestone,
  wrapIndex,
  type TasbihCounts,
} from '../services/dhikr/tasbihLogic.ts';

test('counting adds one to today and to the total', () => {
  const next = increment({}, 'subhanallah', 100);
  assert.deepEqual(next.subhanallah, { today: 1, day: 100, total: 1 });
});

test('a new day starts today from zero and keeps the total', () => {
  const before: TasbihCounts = { subhanallah: { today: 40, day: 99, total: 500 } };
  assert.deepEqual(increment(before, 'subhanallah', 100).subhanallah, {
    today: 1,
    day: 100,
    total: 501,
  });
});

test('forty quick counts give forty', () => {
  let counts: TasbihCounts = {};
  for (let i = 0; i < 40; i += 1) counts = increment(counts, 'x', 1);
  assert.equal(counts.x.today, 40);
});

test('reaching the target is a target milestone, 33 rounds are round milestones', () => {
  assert.equal(milestone(33, 33), 'target');
  assert.equal(milestone(66, 100), 'round');
  assert.equal(milestone(100, 100), 'target');
  assert.equal(milestone(34, 33), 'none');
  assert.equal(milestone(33, null), 'round');
  assert.equal(milestone(5, null), 'none');
});

test('swiping past either end of the list wraps round', () => {
  assert.equal(wrapIndex(0, -1, 5), 4);
  assert.equal(wrapIndex(4, 1, 5), 0);
  assert.equal(wrapIndex(2, 1, 5), 3);
});
