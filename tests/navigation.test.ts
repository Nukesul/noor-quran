import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backFrom, lookAt, movesPlace, type Screen } from '../navigation/screens.ts';

const today: Screen = { name: 'tab', tab: 'today' };
const learn: Screen = { name: 'tab', tab: 'learn' };

test('back from a pushed screen returns to where it was opened from', () => {
  const quran: Screen = { name: 'tab', tab: 'quran' };
  const reader: Screen = { name: 'reader', surahNumber: 2, initialAyahNumber: 5, back: quran };
  assert.deepEqual(backFrom(reader), quran);
});

test('looking up an ayah keeps the place of reading, reading on from it moves the place', () => {
  const look = lookAt(2, 255, today, 0);
  assert.deepEqual(backFrom(look), today);
  assert.equal(movesPlace(look, 255, 5_000), false);
  assert.equal(movesPlace(look, 260, 5_000), false, 'a quick scroll is still a look');
  assert.equal(movesPlace(look, 255, 300_000), false, 'staying on one ayah is still a look');
  assert.equal(movesPlace(look, 260, 300_000), true);
});

test('a surah opened to be read, and the saved place, are followed at once', () => {
  const reader = { name: 'reader', surahNumber: 2, initialAyahNumber: 1, back: today } as const;
  assert.equal(movesPlace(reader, 1, 0), true);
  assert.equal(movesPlace(reader, 40, 1), true);
});

test('back from another tab goes to Today', () => {
  assert.deepEqual(backFrom({ name: 'tab', tab: 'dhikr' }), today);
  assert.deepEqual(backFrom({ name: 'tab', tab: 'quran' }), today);
  assert.deepEqual(backFrom(learn), today);
});

test('back from Today leaves the app', () => {
  assert.equal(backFrom(today), null);
});

test('back inside a hadith book goes up to the collection', () => {
  const book: Screen = { name: 'hadith', collectionId: 'bukhari', book: 80, back: learn };
  assert.deepEqual(backFrom(book), {
    name: 'hadith',
    collectionId: 'bukhari',
    book: undefined,
    back: learn,
  });
});

test('a hadith opened directly goes straight back', () => {
  const dhikr: Screen = { name: 'tab', tab: 'dhikr' };
  const opened: Screen = {
    name: 'hadith',
    collectionId: 'bukhari',
    book: 80,
    focus: 6306,
    direct: true,
    back: dhikr,
  };
  assert.deepEqual(backFrom(opened), dhikr);
});

test('back from a collection returns to the list of collections', () => {
  const collection: Screen = { name: 'hadith', collectionId: 'muslim', back: learn };
  assert.deepEqual(backFrom(collection), {
    name: 'hadith',
    collectionId: undefined,
    focus: undefined,
    back: learn,
  });
});

test('back from the list of collections returns to Learn', () => {
  assert.deepEqual(backFrom({ name: 'hadith', back: learn }), learn);
});
