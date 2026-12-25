import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dateOf, FEASTS, hijriOf, nextFeast, ramadanDay } from '../services/prayer/hijri.ts';

const day = (year: number, month: number, date: number) => new Date(year, month - 1, date, 15, 30);

test('every day of the table is the day of Umm al-Qura', () => {
  const official = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });
  let checked = 0;
  for (let date = day(2025, 6, 26); date < day(2058, 6, 22); date.setDate(date.getDate() + 1)) {
    const parts = Object.fromEntries(official.formatToParts(date).map((p) => [p.type, p.value]));
    const own = hijriOf(date);
    assert.ok(own, date.toDateString());
    assert.equal(
      `${own.day}.${own.month}.${own.year}`,
      `${parts.day}.${parts.month}.${parseInt(parts.year ?? parts.relatedYear, 10)}`,
      date.toDateString(),
    );
    assert.equal(dateOf(own)?.toDateString(), date.toDateString());
    checked++;
  }
  assert.ok(checked > 12000);
});

test('the feasts of 1448 fall where the calendar has them', () => {
  const now = day(2026, 12, 25);
  assert.deepEqual(hijriOf(now), { year: 1448, month: 7, day: 16 });
  const on = (feast: keyof typeof FEASTS) => nextFeast(feast, now)?.at.toDateString();
  assert.equal(on('ramadan'), day(2027, 2, 8).toDateString());
  assert.equal(on('fitr'), day(2027, 3, 9).toDateString());
  assert.equal(on('arafah'), day(2027, 5, 15).toDateString());
  assert.equal(on('adha'), day(2027, 5, 16).toDateString());
  assert.equal(nextFeast('ramadan', now)?.inDays, 45);
});

test('the day itself is today, the day after it is next year', () => {
  assert.equal(nextFeast('fitr', day(2027, 3, 9))?.inDays, 0);
  const next = nextFeast('fitr', day(2027, 3, 10));
  assert.equal(next?.hijri.year, 1449);
  assert.ok(next && next.inDays > 340 && next.inDays < 360);
});

test('inside Ramadan its day is known, outside it nothing is', () => {
  assert.equal(ramadanDay(day(2027, 2, 8)), 1);
  assert.equal(ramadanDay(day(2027, 3, 8)), 29);
  assert.equal(ramadanDay(day(2027, 3, 9)), null);
});

test('beyond the table nothing is claimed', () => {
  assert.equal(hijriOf(day(2025, 6, 25)), null);
  assert.equal(hijriOf(day(2060, 1, 1)), null);
  assert.equal(nextFeast('ramadan', day(2058, 6, 1)), null);
});
