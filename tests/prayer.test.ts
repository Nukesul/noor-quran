import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DEFAULT_PRAYER_SETTINGS,
  adhkarPeriod,
  dayMoment,
  dayTimes,
  nextPrayer,
  type Place,
} from '../services/prayer/prayerTimes.ts';

// The phone is where the prayers are: "today" is read from its clock, and the
// machine running the tests may be elsewhere (GitHub's are on UTC).
process.env.TZ = 'Asia/Tokyo';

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

import {
  FORBIDDEN_MINUTES,
  forbiddenWindows,
  momentStatus,
  prayerWindows,
} from '../services/prayer/prayerTimes.ts';

test('each prayer’s time lasts until the next begins; Fajr ends at sunrise, Isha at tomorrow’s Fajr', () => {
  const windows = prayerWindows(MAEBASHI, NOW, DEFAULT_PRAYER_SETTINGS);
  assert.equal(tokyo(windows.fajr.end), '06:48');
  assert.equal(tokyo(windows.dhuhr.end), '14:51');
  assert.equal(tokyo(windows.asr.end), '16:30');
  assert.ok(windows.isha.end.getTime() > windows.isha.start.getTime());
  assert.equal(tokyo(windows.isha.end), '05:16');
});

test('three forbidden times: after sunrise, before Dhuhr (zenith), before sunset', () => {
  const [sunrise, zenith, sunset] = forbiddenWindows(MAEBASHI, NOW, DEFAULT_PRAYER_SETTINGS);
  assert.equal(tokyo(sunrise.start), '06:48');
  assert.equal(sunrise.end.getTime() - sunrise.start.getTime(), FORBIDDEN_MINUTES.sunrise * 60_000);
  assert.equal(tokyo(zenith.end), '11:40');
  assert.equal(tokyo(sunset.end), '16:30');
  assert.equal(sunset.kind, 'sunset');
});

test('the moment: inside a forbidden window, inside a prayer’s time, or between', () => {
  const at = (iso: string) => momentStatus(MAEBASHI, new Date(iso), DEFAULT_PRAYER_SETTINGS);
  const rising = at('2026-12-14T21:55:00Z'); // 06:55
  assert.equal(rising.kind, 'forbidden');
  const duha = at('2026-12-15T00:44:00Z'); // 09:44
  assert.equal(duha.kind, 'between');
  const asr = at('2026-12-15T06:00:00Z'); // 15:00
  assert.equal(asr.kind, 'prayer');
  if (asr.kind === 'prayer') {
    assert.equal(asr.prayer, 'asr');
    assert.equal(tokyo(asr.endsAt), '16:30');
  }
});

import { skyPhase } from '../services/prayer/sky.ts';

test('the sky follows the day: dawn, morning, noon, golden, sunset, dusk, night', () => {
  const times = dayTimes(MAEBASHI, NOW, DEFAULT_PRAYER_SETTINGS);
  const at = (hhmm: string) => skyPhase(times, new Date(`2026-12-15T${hhmm}:00+09:00`));
  assert.equal(at('05:30').phase, 'dawn');
  assert.equal(at('09:44').phase, 'morning');
  assert.equal(at('12:30').phase, 'noon');
  assert.equal(at('15:30').phase, 'golden');
  assert.equal(at('16:20').phase, 'sunset');
  assert.equal(at('17:10').phase, 'dusk');
  assert.equal(at('21:00').phase, 'night');
  assert.equal(at('03:00').phase, 'night');
});

test('the sun walks from sunrise (0) to sunset (1); at night the moon does', () => {
  const times = dayTimes(MAEBASHI, NOW, DEFAULT_PRAYER_SETTINGS);
  const noon = skyPhase(times, times.dhuhr);
  assert.equal(noon.body, 'sun');
  assert.ok(Math.abs(noon.progress - 0.5) < 0.05);
  const night = skyPhase(times, new Date('2026-12-15T21:00:00+09:00'));
  assert.equal(night.body, 'moon');
  assert.ok(night.progress > 0 && night.progress < 1);
});

test('the big name and the next prayer agree at every minute of a day', () => {
  const start = new Date(2026, 11, 21);
  const times = dayTimes(MAEBASHI, start, DEFAULT_PRAYER_SETTINGS);
  for (let minute = 0; minute < 1440; minute += 1) {
    const now = new Date(start.getTime() + minute * 60_000);
    const moment = dayMoment(MAEBASHI, now, DEFAULT_PRAYER_SETTINGS);
    assert.ok(moment.from.getTime() <= now.getTime() && now.getTime() < moment.to.getTime());
    assert.ok(moment.next.at.getTime() > now.getTime());
    if (moment.isNow) assert.notEqual(moment.prayer, moment.next.name);
    else assert.equal(moment.prayer, moment.next.name);
  }
  // Before Fajr it is still last night's Isha; between sunrise and noon no prayer's time runs.
  assert.equal(
    dayMoment(MAEBASHI, new Date(2026, 11, 21, 3), DEFAULT_PRAYER_SETTINGS).prayer,
    'isha',
  );
  const morning = dayMoment(MAEBASHI, new Date(2026, 11, 21, 9), DEFAULT_PRAYER_SETTINGS);
  assert.deepEqual([morning.isNow, morning.prayer], [false, 'dhuhr']);
  assert.equal(morning.from.getTime(), times.sunrise.getTime());
});
