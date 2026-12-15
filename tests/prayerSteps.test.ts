import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PRAYER_PLANS, prayerSteps } from '../services/prayerGuide/steps.ts';

const saysIn = (steps: ReturnType<typeof prayerSteps>, rakat: number, word: string) =>
  steps.some((step) => step.rakat === rakat && step.say.includes(word as never));

test('two rakats of fard: opening once, a surah in both, one sitting with salawat, then salam', () => {
  const steps = prayerSteps(2, 'fard');
  assert.deepEqual(
    steps.filter((s) => s.rakat === 1).map((s) => s.id),
    ['niyyah', 'takbir', 'qiyam', 'ruku', 'qawma', 'sajda', 'jalsa', 'sajda2'],
  );
  assert.equal(steps.filter((s) => s.say.includes('sana')).length, 1);
  assert.ok(saysIn(steps, 1, 'surah') && saysIn(steps, 2, 'surah'));
  assert.equal(steps.filter((s) => s.id === 'qada').length, 0);
  const last = steps.slice(-3).map((s) => s.id);
  assert.deepEqual(last, ['qadaFinal', 'salamRight', 'salamLeft']);
  assert.deepEqual(steps.find((s) => s.id === 'qadaFinal')?.say, [
    'tahiyyat',
    'shahada',
    'salawat',
    'dua',
  ]);
});

test('four rakats of fard: a surah only in the first two, a short sitting after the second', () => {
  const steps = prayerSteps(4, 'fard');
  assert.ok(saysIn(steps, 2, 'surah'));
  assert.ok(!saysIn(steps, 3, 'surah') && !saysIn(steps, 4, 'surah'));
  assert.ok(saysIn(steps, 3, 'fatiha') && saysIn(steps, 4, 'fatiha'));
  const first = steps.find((s) => s.id === 'qada');
  assert.equal(first?.rakat, 2);
  assert.deepEqual(first?.say, ['tahiyyat', 'shahada']);
  assert.equal(Math.max(...steps.map((s) => s.rakat)), 4);
});

test('sunnah: a surah in every rakat', () => {
  const steps = prayerSteps(4, 'sunnah');
  for (const rakat of [1, 2, 3, 4]) assert.ok(saysIn(steps, rakat, 'surah'));
});

test('witr: three rakats, a surah in each, takbir and qunut before the third bow', () => {
  const steps = prayerSteps(3, 'witr');
  for (const rakat of [1, 2, 3]) assert.ok(saysIn(steps, rakat, 'surah'));
  const third = steps.filter((s) => s.rakat === 3).map((s) => s.id);
  assert.deepEqual(third.slice(0, 4), ['qiyam', 'qunutTakbir', 'qunut', 'ruku']);
  assert.equal(steps.filter((s) => s.say.includes('qunut')).length, 1);
});

test('every sajda and bow says its words three times', () => {
  for (const step of prayerSteps(2, 'fard').filter(
    (s) => s.id.startsWith('sajda') || s.id === 'ruku',
  ))
    assert.equal(step.times, 3);
});

test("the day's plan in the Hanafi school", () => {
  const rakats = Object.fromEntries(
    PRAYER_PLANS.map((plan) => [
      plan.prayer,
      plan.parts.map((part) => `${part.kind}${part.rakats}`),
    ]),
  );
  assert.deepEqual(rakats, {
    fajr: ['sunnah2', 'fard2'],
    dhuhr: ['sunnah4', 'fard4', 'sunnah2'],
    asr: ['sunnah4', 'fard4'],
    maghrib: ['fard3', 'sunnah2'],
    isha: ['sunnah4', 'fard4', 'sunnah2', 'witr3'],
  });
});
