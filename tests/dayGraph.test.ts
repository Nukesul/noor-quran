import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  asideOf,
  graphOf,
  HORIZON,
  instantAt,
  partAt,
  PLACE,
  RED,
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
const forbidden = [
  { kind: 'sunrise' as const, start: times.sunrise, end: at(7, 11) },
  { kind: 'zenith' as const, start: at(11, 33), end: times.dhuhr },
  { kind: 'sunset' as const, start: at(16, 12), end: times.maghrib },
];
const graph = graphOf(400, times, forbidden, night, night);

test('every prayer stands at its own place, however short its time', () => {
  for (const name of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
    assert.ok(Math.abs(xOf(graph, times[name].getTime()) - PLACE[name] * 400) < 1e-6);
  }
  assert.ok(PLACE.maghrib - PLACE.asr > 0.15);
});

test('a time not to pray is wide enough to see, and stands where it is in the day', () => {
  for (const { start, end } of forbidden) {
    const wide = xOf(graph, end.getTime()) - xOf(graph, start.getTime());
    assert.ok(Math.abs(wide - RED * 400) < 1e-6);
    // Half of a point (6) and its rim may lie on it: most of it stays clear.
    assert.ok(wide - 8 > 14);
  }
  // An hour before noon the red of the noon is still ahead (it stood behind the hand once).
  assert.ok(xOf(graph, at(10, 39).getTime()) < xOf(graph, at(11, 33).getTime()) - 5);
  assert.ok(xOf(graph, at(11, 38).getTime()) > xOf(graph, at(11, 33).getTime()));
});

test('where one runs into the next, far north, the line still never goes back', () => {
  const near = forbidden.map((span) =>
    span.kind === 'sunset' ? { ...span, start: at(14, 40) } : span,
  );
  const north = graphOf(400, times, near, night, night);
  for (let i = 1; i < north.at.length; i++) {
    assert.ok(north.at[i] >= north.at[i - 1] && north.x[i] > north.x[i - 1]);
  }
  for (let m = 0; m < 1420; m += 10) {
    assert.ok(Number.isFinite(xOf(north, at(0, 0).getTime() + m * 60_000)));
  }
});

test('time always runs to the right, and a place gives its instant back', () => {
  let before = -1;
  for (let m = 0; m < 1420; m += 10) {
    const instant = at(0, 0).getTime() + m * 60_000;
    const x = xOf(graph, instant);
    assert.ok(x >= before);
    before = x;
    if (x > graph.x[0] + 0.01 && x < graph.x[graph.x.length - 1] - 0.01) {
      assert.ok(Math.abs(instantAt(graph, x) - instant) < 1000);
    }
  }
});

test('noon is the top, sunrise and Maghrib are on the horizon, night is under it', () => {
  assert.ok(Math.abs(yOf(400, PLACE.dhuhr * 400) - TOP) < 1e-6);
  assert.ok(Math.abs(yOf(400, PLACE.sunrise * 400) - HORIZON) < 1e-6);
  assert.ok(Math.abs(yOf(400, PLACE.maghrib * 400) - HORIZON) < 1e-6);
  assert.ok(yOf(400, PLACE.isha * 400) > HORIZON + 6);
  assert.ok(yOf(400, PLACE.fajr * 400) > HORIZON + 6);
});

test('the sun, its glow and the time above it are whole everywhere, and nothing reaches the names', () => {
  // The label is 26 high and ends 20 over the middle of the sun; the names begin at 138.
  for (let x = 0; x <= 400; x++) {
    assert.ok(yOf(400, x) - 20 - 26 >= 4);
    assert.ok(yOf(400, x) + 5 < 138);
  }
});

test('the time beside the sun never lies on the line', () => {
  // The label: 56 wide, from 46 to 20 over the sun.
  for (const width of [340, 400, 480]) {
    for (let x = 30; x <= width - 30; x++) {
      const middle = x + asideOf(width, x, 27);
      const y = yOf(width, x);
      for (let px = middle - 28; px <= middle + 28; px++) {
        if (Math.abs(px - x) < 14) continue;
        const line = yOf(width, px);
        assert.ok(line < y - 46 || line > y - 20, `${width}: ${x} → ${Math.round(px)}`);
      }
    }
  }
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
