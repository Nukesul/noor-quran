import assert from 'node:assert/strict';
import { test } from 'node:test';

import { countdown, duration } from '../features/prayer/format.ts';

const t = (key: string, v: Record<string, string | number> = {}) =>
  `${key}:${Object.entries(v)
    .map(([k, x]) => `${k}=${x}`)
    .join(',')}`;
const at = (h: number, m: number) => new Date(2026, 11, 17, h, m);

test('whole hours drop the «0 min»', () => {
  assert.equal(countdown(at(15, 30), at(16, 30), t as never), 'prayer.inWholeHours:h=1');
  assert.equal(duration(at(15, 30), at(16, 30), t as never), 'dial.h:h=1');
});

test('hours and minutes, and minutes alone', () => {
  assert.equal(countdown(at(15, 30), at(17, 15), t as never), 'prayer.inHours:h=1,m=45');
  assert.equal(duration(at(16, 0), at(16, 49), t as never), 'dial.m:m=49');
});
