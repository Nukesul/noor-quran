import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backFrom, type Screen } from '../navigation/screens.ts';

const quran: Screen = { name: 'tab', tab: 'quran' };

test('back from a pushed screen returns to where it was opened from', () => {
  const reader: Screen = { name: 'reader', surahNumber: 2, initialAyahNumber: 5, back: quran };
  assert.deepEqual(backFrom(reader), quran);
});

test('back from another tab goes to the Quran tab', () => {
  assert.deepEqual(backFrom({ name: 'tab', tab: 'dhikr' }), quran);
});

test('back from the Quran tab leaves the app', () => {
  assert.equal(backFrom(quran), null);
});

test('back inside a hadith book goes up to the collection', () => {
  const hadithTab: Screen = { name: 'tab', tab: 'hadith' };
  const book: Screen = { name: 'hadith', collectionId: 'bukhari', book: 80, back: hadithTab };
  assert.deepEqual(backFrom(book), {
    name: 'hadith',
    collectionId: 'bukhari',
    book: undefined,
    back: hadithTab,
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

test('back from a collection returns to the Hadith tab, which is the list', () => {
  const hadithTab: Screen = { name: 'tab', tab: 'hadith' };
  const collection: Screen = { name: 'hadith', collectionId: 'muslim', back: hadithTab };
  assert.deepEqual(backFrom(collection), hadithTab);
});
