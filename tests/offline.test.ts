import assert from 'node:assert/strict';
import { test } from 'node:test';

import { audioFileName, OFFLINE_SURAHS, packAyahs } from '../services/offline/packs.ts';

test('the offline pack is the Fatiha and the surahs of the course, An-Naba to An-Nas', () => {
  assert.equal(OFFLINE_SURAHS[0], 1);
  assert.equal(OFFLINE_SURAHS[1], 78);
  assert.equal(OFFLINE_SURAHS[OFFLINE_SURAHS.length - 1], 114);
  assert.equal(OFFLINE_SURAHS.length, 38);
});

test('every ayah of those surahs, once, in order', () => {
  const counts: Record<number, number> = { 1: 7, 112: 4 };
  const list = packAyahs([1, 112], (surah) => counts[surah]);
  assert.equal(list.length, 11);
  assert.deepEqual(list[0], { surah: 1, ayah: 1 });
  assert.deepEqual(list[10], { surah: 112, ayah: 4 });
});

test('file names follow the recording: three digits each', () => {
  assert.equal(audioFileName(1, 7), '001007.mp3');
  assert.equal(audioFileName(114, 6), '114006.mp3');
});
