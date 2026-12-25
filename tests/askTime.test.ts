import assert from 'node:assert/strict';
import { test } from 'node:test';

import { think, type Answer } from '../services/ask/answer.ts';
import { DEFAULT_PRAYER_SETTINGS, dayTimes, type Place } from '../services/prayer/prayerTimes.ts';

// The phone is where the prayers are: "today" is read from its clock, and the
// machine running the tests may be elsewhere (GitHub's are on UTC).
process.env.TZ = 'Asia/Tokyo';

const MAEBASHI: Place = { latitude: 36.3895, longitude: 139.0634, name: 'Маэбаси' };
const at = (time: string, day = 25) => new Date(`2026-12-${day}T${time}:00+09:00`);
const timesOf = (day: number) => dayTimes(MAEBASHI, at('12:00', day), DEFAULT_PRAYER_SETTINGS);

async function ask(question: string, now: Date) {
  const { answer } = await think(question, {
    language: 'ru',
    readsKyrgyz: false,
    prayer: { place: MAEBASHI, settings: DEFAULT_PRAYER_SETTINGS },
    now,
  });
  assert.equal(answer.kind, 'time', question);
  return answer as Extract<Answer, { kind: 'time' }>;
}

test('a prayer that goes on: since when, and until when it may still be prayed', async () => {
  for (const question of ['во сколько зухр', 'до скольки зухр', 'бешим качанга чейин']) {
    const answer = await ask(question, at('13:45'));
    assert.equal(answer.name, 'dhuhr', question);
    assert.equal(answer.running, true, question);
    assert.equal(answer.tomorrow, false, question);
    assert.deepEqual(answer.at, timesOf(25).dhuhr, question);
    assert.deepEqual(answer.until, timesOf(25).asr, question);
  }
});

test('a prayer that is over: the one of tomorrow', async () => {
  const answer = await ask('до скольки фаджр', at('13:45'));
  assert.equal(answer.running, false);
  assert.equal(answer.tomorrow, true);
  assert.deepEqual(answer.at, timesOf(26).fajr);
  assert.deepEqual(answer.until, timesOf(26).sunrise);
});

test("after midnight it is still last night's Isha", async () => {
  const answer = await ask('до скольки иша', at('01:00'));
  assert.equal(answer.running, true);
  assert.equal(answer.tomorrow, false);
  assert.deepEqual(answer.at, timesOf(24).isha);
  assert.deepEqual(answer.until, timesOf(25).fajr);
});

test('the next prayer is one that has not begun', async () => {
  const day = await ask('когда следующий намаз', at('13:45'));
  assert.deepEqual([day.name, day.running, day.tomorrow], ['asr', false, false]);
  const night = await ask('когда следующий намаз', at('23:30'));
  assert.deepEqual([night.name, night.running, night.tomorrow], ['fajr', false, true]);
});

test('iftar is at Maghrib, and suhur ends with Fajr: the one ahead', async () => {
  const iftar = await ask('когда ифтар', at('13:45'));
  assert.deepEqual([iftar.name, iftar.meal, iftar.tomorrow], ['maghrib', 'iftar', false]);
  assert.deepEqual(iftar.at, timesOf(25).maghrib);

  const before = await ask('до скольки сухур', at('03:00'));
  assert.deepEqual([before.name, before.meal, before.tomorrow], ['fajr', 'suhur', false]);
  assert.deepEqual(before.at, timesOf(25).fajr);
  const after = await ask('до скольки сухур', at('13:45'));
  assert.equal(after.tomorrow, true);
  assert.deepEqual(after.at, timesOf(26).fajr);
});
