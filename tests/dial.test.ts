import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dialWindows, spreadLabels } from '../services/prayer/dial.ts';

const times = { fajr: 5.28, sunrise: 6.82, dhuhr: 11.68, asr: 14.85, maghrib: 16.5, isha: 17.97 };

test('each prayer is a window from its time to the end of its time', () => {
  const windows = dialWindows(times);
  assert.deepEqual(
    windows.map((w) => [w.prayer, w.from, w.to]),
    [
      ['fajr', 5.28, 6.82],
      ['dhuhr', 11.68, 14.85],
      ['asr', 14.85, 16.5],
      ['maghrib', 16.5, 17.97],
      ['isha', 17.97, 5.28],
    ],
  );
});

test('a window that crosses midnight has its middle in the night', () => {
  const isha = dialWindows(times).find((w) => w.prayer === 'isha')!;
  // 17.97 → 5.28 next day is 11.31 hours; the middle is 23.625.
  assert.ok(Math.abs(isha.mid - 23.625) < 1e-9);
});

test('labels too close together are pushed apart, the rest stay put', () => {
  const spread = spreadLabels([6, 13, 15.6, 16.2, 23.6], 1.5);
  assert.equal(spread[0], 6);
  assert.equal(spread[1], 13);
  assert.ok(spread[3] - spread[2] >= 1.5 - 1e-9);
  // Pushed symmetrically around their middle.
  assert.ok(Math.abs((spread[2] + spread[3]) / 2 - 15.9) < 1e-9);
  assert.equal(spread[4], 23.6);
});

test('labels already apart are unchanged', () => {
  assert.deepEqual(
    spreadLabels([6.05, 13.27, 15.68, 17.24, 23.63], 1.5),
    [6.05, 13.27, 15.68, 17.24, 23.63],
  );
});
