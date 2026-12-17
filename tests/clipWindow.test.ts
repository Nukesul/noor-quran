import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  FADE_MS,
  PAD_AFTER_MS,
  PAD_BEFORE_MS,
  clipWindow,
  fadeVolume,
} from '../services/audio/clipWindow.ts';

test('a word clip starts a little before the word and ends a little after it', () => {
  assert.deepEqual(clipWindow(1000, 1500), {
    fromMs: 1000 - PAD_BEFORE_MS,
    toMs: 1500 + PAD_AFTER_MS,
  });
});

test('the window never starts before the recording', () => {
  assert.equal(clipWindow(30, 400).fromMs, 0);
});

test('a whole ayah has no end, only a soft start', () => {
  assert.deepEqual(clipWindow(undefined, undefined), { fromMs: 0, toMs: undefined });
});

test('volume rises from silence at the start and falls to silence at the end', () => {
  const window = { fromMs: 880, toMs: 1620 };
  assert.equal(fadeVolume(window, 880), 0);
  assert.equal(fadeVolume(window, 880 + FADE_MS / 2), 0.5);
  assert.equal(fadeVolume(window, 1200), 1);
  assert.equal(fadeVolume(window, 1620 - FADE_MS / 2), 0.5);
  assert.equal(fadeVolume(window, 1620), 0);
});

test('a whole ayah only fades in', () => {
  assert.equal(fadeVolume({ fromMs: 0, toMs: undefined }, 60000), 1);
});
