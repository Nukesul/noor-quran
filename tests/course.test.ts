import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { LETTERS, LESSONS, MARKS, RULES } from '../services/course/content.ts';
import {
  baseLetters,
  wordsWithLetter,
  wordsWithMark,
  wordsWithRule,
  type CourseData,
} from '../services/course/engine.ts';

const data = JSON.parse(readFileSync('data/course/ayahs.json', 'utf8')) as CourseData;

test('28 distinct letters', () => {
  assert.equal(LETTERS.length, 28);
  assert.equal(new Set(LETTERS.map((letter) => letter.char)).size, 28);
});

test('base letters drop marks and read every alif form as alif', () => {
  const word = data.ayahs.find((a) => a.surah === 1 && a.ayah === 2)!.words[0]; // ٱلْحَمْدُ
  assert.deepEqual(baseLetters(word), ['ا', 'ل', 'ح', 'م', 'د']);
});

test('every letter has at least 3 example words in the course text, and they contain it', () => {
  for (const letter of LETTERS) {
    const refs = wordsWithLetter(data, letter.char);
    assert.ok(refs.length >= 3, letter.char);
    for (const ref of refs) assert.ok(baseLetters(ref.word).includes(letter.char));
  }
});

test('every letter starts at least 2 words, for "which letter does it start with"', () => {
  for (const letter of LETTERS) {
    const refs = wordsWithLetter(data, letter.char, { first: true });
    assert.ok(refs.length >= 2, letter.char);
    for (const ref of refs) assert.equal(baseLetters(ref.word)[0], letter.char);
  }
});

test('every mark has at least 3 example words', () => {
  for (const mark of MARKS) assert.ok(wordsWithMark(data, mark.id).length >= 3, mark.id);
});

test('every rule lesson has at least 3 words with that rule', () => {
  for (const rule of RULES) assert.ok(wordsWithRule(data, rule.id).length >= 3, rule.id);
});

test('lessons have unique ids and cover all letters, marks and rules', () => {
  assert.equal(new Set(LESSONS.map((lesson) => lesson.id)).size, LESSONS.length);
  const letters = new Set(
    LESSONS.flatMap((lesson) => (lesson.kind === 'letters' ? lesson.letters : [])),
  );
  assert.equal(letters.size, 28);
  for (const mark of MARKS)
    assert.ok(
      LESSONS.some((l) => l.kind === 'mark' && l.mark === mark.id),
      mark.id,
    );
  for (const rule of RULES)
    assert.ok(
      LESSONS.some((l) => l.kind === 'rule' && l.rules.includes(rule.id)),
      rule.id,
    );
});

test('reading lessons point at existing ayahs', () => {
  for (const lesson of LESSONS) {
    if (lesson.kind !== 'read') continue;
    for (let ayah = lesson.from; ayah <= lesson.to; ayah++) {
      assert.ok(
        data.ayahs.some((a) => a.surah === lesson.surah && a.ayah === ayah),
        `${lesson.surah}:${ayah}`,
      );
    }
  }
});
