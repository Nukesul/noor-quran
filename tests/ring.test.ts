import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ringArcs } from '../services/hifz/ring.ts';

const today = 100;
const entry = (stage: number, dueDay: number) => ({ stage, dueDay, lastRatedDay: today - 1 });

test('a short surah gets one arc per ayah with its state', () => {
  const progress = {
    '1:1': entry(4, today + 30),
    '1:2': entry(1, today + 3),
    '1:3': entry(2, today),
  };
  const arcs = ringArcs(1, 7, progress, today);
  assert.equal(arcs.length, 7);
  assert.deepEqual(
    arcs.slice(0, 4).map((arc) => arc.state),
    ['learned', 'learning', 'due', 'new'],
  );
  assert.deepEqual(arcs[6], { from: 7, to: 7, state: 'new' });
});

test('due wins over learned', () => {
  const arcs = ringArcs(1, 1, { '1:1': entry(4, today - 2) }, today);
  assert.equal(arcs[0].state, 'due');
});

test('a long surah is grouped: at most 60 arcs, every ayah once', () => {
  const arcs = ringArcs(2, 286, {}, today);
  assert.ok(arcs.length <= 60);
  assert.equal(arcs[0].from, 1);
  assert.equal(arcs[arcs.length - 1].to, 286);
  for (let i = 1; i < arcs.length; i++) assert.equal(arcs[i].from, arcs[i - 1].to + 1);
});

test('a group takes the most urgent state inside it', () => {
  const learned = Object.fromEntries(
    Array.from({ length: 286 }, (_, i) => [`2:${i + 1}`, entry(4, today + 30)]),
  );
  const first = ringArcs(2, 286, learned, today)[0];
  assert.equal(first.state, 'learned');

  const mixed = { ...learned, [`2:${first.from}`]: undefined } as Record<string, never>;
  delete (mixed as Record<string, unknown>)[`2:${first.from}`];
  assert.equal(ringArcs(2, 286, mixed, today)[0].state, 'learning');

  const due = { ...learned, [`2:${first.to}`]: entry(3, today) };
  assert.equal(ringArcs(2, 286, due, today)[0].state, 'due');
});

test("the ring's learned rung is the schedule's mastered rung", async () => {
  const { MASTERED_STAGE } = await import('../services/hifz/schedule.ts');
  const { LEARNED_STAGE } = await import('../services/hifz/ring.ts');
  assert.equal(LEARNED_STAGE, MASTERED_STAGE);
});
