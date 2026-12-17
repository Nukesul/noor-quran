import assert from 'node:assert/strict';
import { test } from 'node:test';

import { moonPhase } from '../services/prayer/moon.ts';

test('new moon of 8 April 2024 is dark', () => {
  const moon = moonPhase(new Date('2024-04-08T18:21:00Z'));
  assert.ok(moon.lit < 0.02, `lit ${moon.lit}`);
});

test('full moon of 23 April 2024 is fully lit', () => {
  const moon = moonPhase(new Date('2024-04-23T23:49:00Z'));
  assert.ok(moon.lit > 0.98, `lit ${moon.lit}`);
});

test('first quarter of 15 April 2024 is half lit and waxing', () => {
  const moon = moonPhase(new Date('2024-04-15T19:13:00Z'));
  assert.ok(Math.abs(moon.lit - 0.5) < 0.08, `lit ${moon.lit}`);
  assert.equal(moon.waxing, true);
});

test('last quarter of 1 May 2024 is half lit and waning', () => {
  const moon = moonPhase(new Date('2024-05-01T11:27:00Z'));
  assert.ok(Math.abs(moon.lit - 0.5) < 0.08, `lit ${moon.lit}`);
  assert.equal(moon.waxing, false);
});
