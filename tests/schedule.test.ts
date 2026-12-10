import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isDue, nextProgress } from '../services/hifz/schedule.ts';

test('"again" keeps the item due today', () => {
  const after = nextProgress({ stage: 2, dueDay: 90, lastRatedDay: 80 }, 'forgot', 100);
  assert.equal(after.dueDay, 100);
  assert.equal(after.stage, 0);
  assert.equal(isDue(after, 100), true);
});

test('"remember" moves the next review out: tomorrow, 3 days, a week, then 14 and 30', () => {
  let p = nextProgress(undefined, 'know', 100);
  const gaps = [p.dueDay - 100];
  for (let i = 0; i < 4; i += 1) {
    p = nextProgress(p, 'know', 100);
    gaps.push(p.dueDay - 100);
  }
  assert.deepEqual(gaps, [1, 3, 7, 14, 30]);
});

test('an item remembered today is not due again today', () => {
  assert.equal(isDue(nextProgress(undefined, 'know', 100), 100), false);
});

test('remembered after "again" on the same day: tomorrow, not further', () => {
  const again = nextProgress({ stage: 2, dueDay: 100, lastRatedDay: 93 }, 'forgot', 100);
  assert.equal(nextProgress(again, 'know', 100).dueDay, 101);
});
