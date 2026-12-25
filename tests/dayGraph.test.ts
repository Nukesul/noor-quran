import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  graphOf,
  HORIZON,
  instantAt,
  partAt,
  PLACE,
  TOP,
  xOf,
  yOf,
} from '../services/prayer/dayGraph.ts';

const at = (h: number, m: number, day = 21) => new Date(2026, 11, day, h, m);
const times = {
  fajr: at(5, 19),
  sunrise: at(6, 51),
  dhuhr: at(11, 43),
  asr: at(14, 53),
  maghrib: at(16, 32),
  isha: at(17, 59),
};
const night = 11 * 3600_000 + 20 * 60_000;
const graph = graphOf(400, times, night, night);

test('every prayer stands at its own place, however short its time', () => {
  for (const name of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
    assert.ok(Math.abs(xOf(graph, times[name].getTime()) - PLACE[name] * 400) < 1e-6);
  }
  assert.ok(PLACE.maghrib - PLACE.asr > 0.15);
});

test('time always runs to the right, and a place gives its instant back', () => {
  let before = -1;
  for (let m = 0; m < 1420; m += 10) {
    const instant = at(0, 0).getTime() + m * 60_000;
    const x = xOf(graph, instant);
    assert.ok(x >= before);
    before = x;
    if (x > graph.x[0] + 0.01 && x < graph.x[7] - 0.01) {
      assert.ok(Math.abs(instantAt(graph, x) - instant) < 1000);
    }
  }
});

test('noon is the top, sunrise and Maghrib are on the horizon, night is under it', () => {
  assert.ok(Math.abs(yOf(400, PLACE.dhuhr * 400) - TOP) < 1e-6);
  assert.ok(Math.abs(yOf(400, PLACE.sunrise * 400) - HORIZON) < 1e-6);
  assert.ok(Math.abs(yOf(400, PLACE.maghrib * 400) - HORIZON) < 1e-6);
  assert.ok(yOf(400, PLACE.isha * 400) > HORIZON + 10);
  assert.ok(yOf(400, PLACE.fajr * 400) > HORIZON + 10);
});

test('the label of the hand stands over the line everywhere', () => {
  // DayGraph's label ends at 34; the highest point is half a stroke higher than the line.
  for (let x = 0; x <= 400; x++) assert.ok(yOf(400, x) - 5 > 34);
});

test('the line has no break at the horizon', () => {
  for (const x of [PLACE.sunrise * 400, PLACE.maghrib * 400]) {
    const a = yOf(400, x) - yOf(400, x - 0.5);
    const b = yOf(400, x + 0.5) - yOf(400, x);
    assert.ok(Math.abs(a - b) < 0.12);
  }
});

test('partAt: the last time begun, Isha before Fajr', () => {
  assert.equal(partAt(times, at(3, 0).getTime()), 'isha');
  assert.equal(partAt(times, at(6, 0).getTime()), 'fajr');
  assert.equal(partAt(times, at(9, 0).getTime()), 'sunrise');
  assert.equal(partAt(times, at(15, 0).getTime()), 'asr');
  assert.equal(partAt(times, at(23, 0).getTime()), 'isha');
});
