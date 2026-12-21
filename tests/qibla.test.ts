import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  headingOf,
  normalizeDegrees,
  qiblaBearing,
  turnToQibla,
  unwrapDegrees,
} from '../services/prayer/qibla.ts';

const near = (actual: number, expected: number, within = 0.5) =>
  assert.ok(Math.abs(actual - expected) <= within, `${actual} is not ≈ ${expected}`);

test('qibla bearings match known values', () => {
  // New York is adhan's own test value; the others are rough published bearings.
  near(qiblaBearing({ latitude: 40.7128, longitude: -74.0059, name: 'New York' }), 58.4817);
  near(qiblaBearing({ latitude: 35.6895, longitude: 139.6917, name: 'Tokyo' }), 293, 1);
  near(qiblaBearing({ latitude: 42.8746, longitude: 74.5698, name: 'Bishkek' }), 240, 5);
});

test('turning goes the short way round', () => {
  assert.equal(turnToQibla(0, 90), 90);
  assert.equal(turnToQibla(350, 10), 20);
  assert.equal(turnToQibla(10, 350), -20);
  assert.equal(turnToQibla(293, 293), 0);
});

test('heading falls back to magnetic north and wraps below zero', () => {
  assert.equal(headingOf({ trueHeading: -1, magHeading: 120 }), 120);
  assert.equal(headingOf({ trueHeading: -5, magHeading: 3 }), 355);
  assert.equal(headingOf({ trueHeading: 361, magHeading: 0 }), 1);
});

test('a heading stream stays continuous across north', () => {
  assert.equal(unwrapDegrees(359, 1), 361);
  assert.equal(unwrapDegrees(361, 358), 358);
  assert.equal(normalizeDegrees(-90), 270);
});
