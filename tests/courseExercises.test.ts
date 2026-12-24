import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { LESSONS, LETTERS } from '../services/course/content.ts';
import {
  answerExercise,
  baseLetters,
  buildLesson as build,
  createRun,
  worthRepeating,
  finishLesson,
  isScored,
  nextLesson as next,
  rightAnswer,
  type CourseData,
  type Exercise,
  type Lesson,
  type Progress,
} from '../services/course/engine.ts';
import * as engine from '../services/course/engine.ts';

const data = JSON.parse(readFileSync('data/course/ayahs.json', 'utf8')) as CourseData;

/** Deterministic random for tests. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
}

const lesson = (id: string) => LESSONS.find((l) => l.id === id)!;
const buildLesson = (item: Lesson, d: CourseData, random: () => number, weak: string[]) =>
  build(item, d, random, weak, LETTERS);
const nextLesson = (progress: Progress) => next(progress, LESSONS);

test('every lesson builds, with 6–16 scored exercises', () => {
  for (const item of LESSONS) {
    const exercises = buildLesson(item, data, seeded(1), []);
    const scored = exercises.filter(isScored).length;
    assert.ok(scored >= 6 && scored <= 16, `${item.id}: ${scored}`);
  }
});

test('every scored exercise has distinct options and exactly one right answer', () => {
  for (const item of LESSONS) {
    for (const exercise of buildLesson(item, data, seeded(7), []).filter(isScored)) {
      const keys = exercise.options.map((option) => JSON.stringify(option));
      assert.equal(new Set(keys).size, keys.length, `${item.id} ${exercise.kind}`);
      assert.ok(exercise.options.length >= 2);
      const right = exercise.options.filter((_, index) => rightAnswer(exercise, index));
      if (exercise.kind === 'spotRule')
        assert.ok(right.length >= 1 && right.length < exercise.options.length);
      else assert.equal(right.length, 1, `${item.id} ${exercise.kind}`);
    }
  }
});

test('"which word has ب" offers one word with ب and words without it', () => {
  const exercises = buildLesson(lesson('letters-1'), data, seeded(3), []);
  const pick = exercises.find(
    (e): e is Extract<Exercise, { kind: 'pickWord' }> =>
      e.kind === 'pickWord' && e.target.id === 'ب',
  )!;
  pick.options.forEach((option, index) =>
    assert.equal(baseLetters(option.word).includes('ب'), index === pick.answer),
  );
});

test('a wrong answer brings the exercise back once at the end', () => {
  const exercises = buildLesson(lesson('letters-1'), data, seeded(5), []);
  let run = createRun(exercises);
  while (!isScored(run.queue[run.position])) run = answerExercise(run, true);
  const first = run.queue[run.position];
  const length = run.queue.length;
  run = answerExercise(run, false);
  assert.equal(run.queue.length, length + 1);
  assert.equal(run.queue[run.queue.length - 1], first);
  assert.ok(run.wrong.length === 1);
});

test('weak items from before come back at the start of the next lesson', () => {
  const exercises = buildLesson(lesson('letters-2'), data, seeded(9), ['letter:ب']);
  const firstScored = exercises.find(isScored)!;
  assert.equal(firstScored.key, 'letter:ب');
});

test('finishing keeps order: replaying an old lesson does not undo later ones', () => {
  let progress: Progress = { done: [], weak: [] };
  progress = finishLesson(progress, 'letters-1', { wrong: ['letter:ث'], right: ['letter:ب'] });
  progress = finishLesson(progress, 'letters-2', { wrong: [], right: [] });
  assert.equal(nextLesson(progress)?.id, 'letters-3');
  progress = finishLesson(progress, 'letters-1', { wrong: [], right: ['letter:ث'] });
  assert.deepEqual(progress.done, ['letters-1', 'letters-2']);
  assert.equal(nextLesson(progress)?.id, 'letters-3');
  assert.deepEqual(progress.weak, []);
});

test('highlight marks every cluster of a letter, and the letter carrying a mark', () => {
  const { highlight } = engine;
  const word = data.ayahs.find((a) => a.surah === 1 && a.ayah === 2)!.words[0]; // ٱلْحَمْدُ
  // ل is the 2nd letter: its cluster is ل + sukun.
  const [range] = highlight(word, { type: 'letter', id: 'ل' });
  assert.equal(word.slice(range[0], range[1]), word.slice(1, 3));
  // Every alif form counts as alif.
  assert.deepEqual(highlight(word, { type: 'letter', id: 'ا' }), [[0, 1]]);
  // Damma sits on د, the last letter: its cluster is highlighted.
  const damma = highlight(word, { type: 'mark', id: 'damma' });
  assert.equal(word.slice(damma[0][0], damma[0][1]), word.slice(-2));
});

test('a warm-up never offers letters still ahead in the course', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const [warm] = buildLesson(lesson('rule-ghunnah'), data, seeded(seed), ['letter:ب']);
    assert.ok(warm.kind === 'hearFirstLetter' || warm.kind === 'pickWord');
    if (warm.kind === 'hearFirstLetter') {
      for (const option of warm.options)
        assert.ok(LETTERS.findIndex((l) => l.char === option) < 4, option);
    }
  }
});

test('a lesson full of mistakes is worth taking again, one slip is not', () => {
  const run = (wrong: number, right: number) => ({
    ...createRun([]),
    wrong: Array<string>(wrong).fill('letter:a'),
    right: Array<string>(right).fill('letter:b'),
  });
  assert.equal(worthRepeating(run(16, 5)), true);
  assert.equal(worthRepeating(run(1, 14)), false);
  assert.equal(worthRepeating(run(0, 0)), false);
});
