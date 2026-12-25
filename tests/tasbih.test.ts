import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { PROPHET_DUAS } from '../constants/tasbih.ts';
import { quranWords } from '../services/study/words.ts';
import { increment, milestone, type TasbihCounts } from '../services/dhikr/tasbihLogic.ts';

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

test('a prophet’s supplication starts where he speaks, not where the story does', () => {
  for (const { id, surah, from, says = 0 } of PROPHET_DUAS) {
    const { u } = JSON.parse(readFileSync(`data/quran/s/${surah}.json`, 'utf8')) as { u: string[] };
    const words = quranWords(u[from - 1]).map((word) => word.replace(/\p{M}/gu, ''));
    // «Lord», «our Lord», «there is no», «I»: how every one of them begins.
    const starts = ['رب', 'ربنا', 'لآ', 'لا', 'أنى'];
    assert.ok(starts.includes(words[says]), `${id}: ${words[says]}`);
    for (const word of words.slice(0, says)) assert.ok(!starts.includes(word), `${id}: ${word}`);
  }
});
