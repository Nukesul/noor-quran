import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dialWindows, hourAtPoint, partOfDay } from '../services/prayer/dial.ts';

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

test('hourAtPoint: noon at the top, midnight at the bottom, 6 on the left', () => {
  assert.equal(Math.round(hourAtPoint(0, -100)), 12);
  assert.equal(Math.round(hourAtPoint(0, 100)) % 24, 0);
  assert.equal(Math.round(hourAtPoint(-100, 0)), 6);
  assert.equal(Math.round(hourAtPoint(100, 0)), 18);
});

test('partOfDay: the last time begun, Isha across midnight', () => {
  const hours = { fajr: 5.3, sunrise: 6.8, dhuhr: 11.7, asr: 14.85, maghrib: 16.5, isha: 18 };
  assert.equal(partOfDay(hours, 2), 'isha');
  assert.equal(partOfDay(hours, 5.5), 'fajr');
  assert.equal(partOfDay(hours, 9), 'sunrise');
  assert.equal(partOfDay(hours, 15), 'asr');
  assert.equal(partOfDay(hours, 23), 'isha');
});
