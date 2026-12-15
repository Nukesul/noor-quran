import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DEFAULT_PRAYER_SETTINGS,
  adhkarPeriod,
  dayTimes,
  nextPrayer,
  type Place,
} from '../services/prayer/prayerTimes.ts';

const MAEBASHI: Place = { latitude: 36.3895, longitude: 139.0634, name: 'Маэбаси' };
const tokyo = (date: Date) =>
  date.toLocaleTimeString('ru-RU', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit' });
// 2026-12-15 09:44 in Tokyo.
const NOW = new Date('2026-12-15T00:44:00Z');

test('Maebashi on 15 December, Muslim World League, Hanafi Asr — as 1Muslim shows', () => {
  const times = dayTimes(MAEBASHI, NOW, DEFAULT_PRAYER_SETTINGS);
  assert.equal(tokyo(times.dhuhr), '11:40');
  assert.equal(tokyo(times.asr), '14:51');
});

test('the standard Asr comes earlier than the Hanafi one', () => {
  const hanafi = dayTimes(MAEBASHI, NOW, DEFAULT_PRAYER_SETTINGS).asr;
  const standard = dayTimes(MAEBASHI, NOW, { ...DEFAULT_PRAYER_SETTINGS, asr: 'standard' }).asr;
  assert.ok(standard.getTime() < hanafi.getTime());
});

test('the next prayer at 09:44 is Dhuhr, in 1 h 56 min', () => {
  const next = nextPrayer(MAEBASHI, NOW, DEFAULT_PRAYER_SETTINGS);
  assert.equal(next.name, 'dhuhr');
  assert.equal(Math.round((next.at.getTime() - NOW.getTime()) / 60000), 116);
});

test('after Isha the next prayer is tomorrow’s Fajr, and sunrise is never "next prayer"', () => {
  const late = new Date('2026-12-15T13:00:00Z'); // 22:00 Tokyo
  const next = nextPrayer(MAEBASHI, late, DEFAULT_PRAYER_SETTINGS);
  assert.equal(next.name, 'fajr');
  assert.ok(next.at.getTime() > late.getTime());
  const beforeSunrise = new Date('2026-12-14T21:00:00Z'); // 06:00 Tokyo, after Fajr
  assert.equal(nextPrayer(MAEBASHI, beforeSunrise, DEFAULT_PRAYER_SETTINGS).name, 'dhuhr');
});

test('adhkar follow the prayers: morning after Fajr, evening after Asr, sleep after Isha', () => {
  const at = (iso: string) => adhkarPeriod(MAEBASHI, new Date(iso), DEFAULT_PRAYER_SETTINGS);
  assert.equal(at('2026-12-14T20:30:00Z'), 'morning'); // 05:30
  assert.equal(at('2026-12-15T03:00:00Z'), 'day'); // 12:00
  assert.equal(at('2026-12-15T06:00:00Z'), 'evening'); // 15:00
  assert.equal(at('2026-12-15T10:00:00Z'), 'sleep'); // 19:00
  assert.equal(at('2026-12-14T19:00:00Z'), 'sleep'); // 04:00, before Fajr
});
