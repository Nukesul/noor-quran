import assert from 'node:assert/strict';
import { test } from 'node:test';

import { letterMap, unitProgress } from '../services/course/letterMap.ts';

const lessons = [
  { id: 'l1', unit: 0, kind: 'letters' as const, letters: ['ا', 'ب'] },
  { id: 'l2', unit: 0, kind: 'letters' as const, letters: ['ت', 'ث'] },
  { id: 'm1', unit: 1, kind: 'mark' as const, mark: 'fatha' as const },
];
const letters = ['ا', 'ب', 'ت', 'ث', 'ج'];

test("letters of finished lessons are known, the next lesson's are next", () => {
  const map = letterMap({ done: ['l1'], weak: [] }, lessons, letters);
  assert.deepEqual(
    map.map((cell) => cell.state),
    ['known', 'known', 'next', 'next', 'new'],
  );
});

test('only letter keys mark a letter weak', () => {
  const map = letterMap(
    { done: ['l1'], weak: ['letter:ب', 'word:بسم', 'mark:fatha'] },
    lessons,
    letters,
  );
  assert.deepEqual(
    map.filter((cell) => cell.weak).map((cell) => cell.char),
    ['ب'],
  );
});

test('when the next lesson is not about letters, nothing is next', () => {
  const map = letterMap({ done: ['l1', 'l2'], weak: [] }, lessons, letters);
  assert.equal(map.filter((cell) => cell.state === 'next').length, 0);
  assert.equal(map.filter((cell) => cell.state === 'known').length, 4);
});

test("no progress: every letter is new except the first lesson's", () => {
  const map = letterMap({ done: [], weak: [] }, lessons, letters);
  assert.deepEqual(
    map.map((cell) => cell.state),
    ['next', 'next', 'new', 'new', 'new'],
  );
});

test('unit progress counts finished lessons per unit', () => {
  assert.deepEqual(unitProgress({ done: ['l1', 'm1'], weak: [] }, lessons, 2), [
    { done: 1, total: 2 },
    { done: 1, total: 1 },
  ]);
});
