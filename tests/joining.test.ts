import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { colorPieces, joinedSlice } from '../services/quran/joining.ts';

const J = '\u200d';
const color = '#000';
const texts = (text: string, ...ranges: [number, number][]) =>
  colorPieces(
    text,
    ranges.map(([start, end]) => ({ start, end, color })),
  ).map((piece) => piece.text);

test('a coloured letter stays joined to the next one', () => {
  assert.deepEqual(texts('جَنَّةٍ', [0, 2]), [`جَ${J}`, `${J}نَّةٍ`]);
  // In the middle of a word, on both sides.
  assert.deepEqual(texts('بَيْتٌ', [2, 4]), [`بَ${J}`, `${J}يْ${J}`, `${J}تٌ`]);
});

test('letters that do not join are only cut', () => {
  assert.deepEqual(texts('وَلَدٌ', [0, 2]), ['وَ', 'لَدٌ']);
  assert.deepEqual(texts('مَآءً', [0, 2]), [`مَ${J}`, `${J}آءً`]);
  assert.deepEqual(texts('رَبِّ', [0, 2]), ['رَ', 'بِّ']);
  // Between two words nothing joins.
  assert.deepEqual(texts('مِن بَعْدِ', [0, 4]), ['مِن ', 'بَعْدِ']);
});

test('a letter keeps its marks, and لا is never halved', () => {
  // Only the small alif is named; its letter is coloured with it.
  assert.deepEqual(texts('مَٰلِكِ', [2, 3]), [`مَٰ${J}`, `${J}لِكِ`]);
  assert.deepEqual(texts('كَلَّا', [5, 6]), [`كَ${J}`, `${J}لَّا`]);
  assert.deepEqual(texts('لَآ إِلَٰهَ', [0, 2]), ['لَآ', ' إِلَٰهَ']);
});

test('the first letter of a word, as it is written in it', () => {
  assert.equal(joinedSlice('سِنَةٌ', 0, 2), `سِ${J}`);
  assert.equal(joinedSlice('وَلَا', 0, 2), 'وَ');
});

test('no colour of the course breaks a word', () => {
  const data = JSON.parse(readFileSync('data/course/ayahs.json', 'utf8')) as {
    ayahs: { words: string[]; spans: { rule: string; start: number; end: number }[] }[];
  };
  let cuts = 0;
  for (const ayah of data.ayahs) {
    const text = ayah.words.join(' ');
    for (const rule of new Set(ayah.spans.map((span) => span.rule))) {
      const spans = ayah.spans.filter((span) => span.rule === rule);
      const pieces = colorPieces(
        text,
        spans.map(({ start, end }) => ({ start, end, color })),
      );
      assert.equal(pieces.map((piece) => piece.text.replaceAll(J, '')).join(''), text);
      pieces.slice(1).forEach((piece, index) => {
        cuts++;
        const before = pieces[index].text;
        assert.ok(!/^\p{M}/u.test(piece.text), `a mark without its letter: ${piece.text}`);
        assert.ok(
          !(/ل\p{M}*\u200d?$/u.test(before) && /^\u200d?[اأإآٱ]/u.test(piece.text)),
          `half of لا: ${before}|${piece.text}`,
        );
        assert.equal(before.endsWith(J), piece.text.startsWith(J), `${before}|${piece.text}`);
        // Two letters that join, and no joiner between them.
        const joined = /[بتثجحخسشصضطظعغفقكلمنهيىئ]\p{M}*$/u.test(before);
        assert.ok(
          !(joined && /^[\p{L}--[ء\u06e5\u06e6]]/v.test(piece.text)),
          `${before}|${piece.text}`,
        );
      });
    }
  }
  assert.ok(cuts > 1000, String(cuts));
});
