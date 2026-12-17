import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DEFAULT_ASSIGNMENT,
  buildDayPlan,
  currentSurahForNew,
  hifzStatus,
  type TaskStatus,
} from '../services/day/dayPlan.ts';
import { nextProgress } from '../services/hifz/schedule.ts';
import { buildStudyQueue } from '../services/study/queue.ts';

// Times of 15 December in Maebashi (Tokyo), as Date objects.
const at = (hhmm: string) => new Date(`2026-12-15T${hhmm}:00+09:00`);
const TIMES = {
  fajr: at('05:15'),
  dhuhr: at('11:40'),
  asr: at('14:51'),
  maghrib: at('16:30'),
  isha: at('17:57'),
};
const ALL_TODO: Record<string, TaskStatus> = {
  adhkarMorning: 'todo',
  hifzNew: 'todo',
  course: 'todo',
  adhkarEvening: 'todo',
  reviewRecent: 'todo',
  adhkarSleep: 'todo',
  reviewOld: 'todo',
};

test('each prayer carries its tasks: Fajr morning adhkar and new ayahs, Isha sleep adhkar and old review', () => {
  const plan = buildDayPlan(TIMES, at('10:09'), ALL_TODO, DEFAULT_ASSIGNMENT);
  assert.deepEqual(
    plan.slots.map((slot) => slot.prayer),
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'],
  );
  assert.deepEqual(
    plan.slots[0].tasks.map((task) => task.id),
    ['adhkarMorning', 'hifzNew'],
  );
  assert.deepEqual(
    plan.slots[4].tasks.map((task) => task.id),
    ['adhkarSleep', 'reviewOld'],
  );
});

test('at 10:09 the slot is Fajr, and "now" is its first undone task', () => {
  const plan = buildDayPlan(TIMES, at('10:09'), ALL_TODO, DEFAULT_ASSIGNMENT);
  assert.equal(plan.current, 'fajr');
  assert.equal(plan.now?.id, 'adhkarMorning');
  const done = buildDayPlan(
    TIMES,
    at('10:09'),
    { ...ALL_TODO, adhkarMorning: 'done' },
    DEFAULT_ASSIGNMENT,
  );
  assert.equal(done.now?.id, 'hifzNew');
});

test('when the slot is done, "now" offers the next task of the day, marked as early', () => {
  const plan = buildDayPlan(
    TIMES,
    at('10:09'),
    { ...ALL_TODO, adhkarMorning: 'done', hifzNew: 'done' },
    DEFAULT_ASSIGNMENT,
  );
  assert.equal(plan.now?.id, 'course');
  assert.equal(plan.now?.early, true);
});

test('adhkar are never offered outside their time: morning ones are missed after Dhuhr', () => {
  const plan = buildDayPlan(TIMES, at('13:00'), ALL_TODO, DEFAULT_ASSIGNMENT);
  assert.equal(plan.current, 'dhuhr');
  assert.equal(plan.now?.id, 'course');
  assert.equal(plan.slots[0].tasks[0].state, 'missed');
  // Studying is not tied to a time: undone new ayahs stay open all day.
  assert.equal(plan.slots[0].tasks[1].state, 'todo');
});

test('before Fajr the day still belongs to last night: Isha', () => {
  const plan = buildDayPlan(TIMES, at('03:00'), ALL_TODO, DEFAULT_ASSIGNMENT);
  assert.equal(plan.current, 'isha');
  assert.equal(plan.now?.id, 'adhkarSleep');
});

test('nothing to review counts as done, and a finished day says so', () => {
  const statuses = Object.fromEntries(Object.keys(ALL_TODO).map((id) => [id, 'done'])) as Record<
    string,
    TaskStatus
  >;
  const plan = buildDayPlan(
    TIMES,
    at('20:00'),
    { ...statuses, reviewOld: 'empty' },
    DEFAULT_ASSIGNMENT,
  );
  assert.equal(plan.now, null);
  assert.equal(plan.allDone, true);
});

test('a task can be moved to another prayer', () => {
  const plan = buildDayPlan(TIMES, at('10:09'), ALL_TODO, {
    ...DEFAULT_ASSIGNMENT,
    hifzNew: 'isha',
  });
  assert.deepEqual(
    plan.slots[0].tasks.map((task) => task.id),
    ['adhkarMorning'],
  );
  assert.deepEqual(
    plan.slots[4].tasks.map((task) => task.id),
    ['adhkarSleep', 'hifzNew', 'reviewOld'],
  );
});

test('the first rating of an ayah records the day it was learned', () => {
  const first = nextProgress(undefined, 'know', 100);
  assert.equal(first.firstDay, 100);
  assert.equal(nextProgress(first, 'know', 103).firstDay, 100);
});

test('hifz status: new learned today, recent and old reviews by stage', () => {
  const progress = {
    '1:1': { stage: 0, dueDay: 100, lastRatedDay: 99, firstDay: 99 },
    '1:2': { stage: 3, dueDay: 98, lastRatedDay: 84 },
    '1:3': { stage: 1, dueDay: 101, lastRatedDay: 100, firstDay: 100 },
  };
  const status = hifzStatus(progress, 100);
  assert.equal(status.hifzNew, 'done');
  assert.equal(status.reviewRecent, 'todo');
  assert.equal(status.reviewOld, 'todo');
  assert.equal(hifzStatus({}, 100).reviewRecent, 'empty');
});

test('new ayahs come from the surah in progress, else the first not started', () => {
  const surahs = [
    { number: 1, versesCount: 7 },
    { number: 114, versesCount: 6 },
  ];
  assert.equal(currentSurahForNew({}, surahs)?.surah, 1);
  const started = { '114:1': { stage: 0, dueDay: 1, lastRatedDay: 0 } };
  assert.equal(currentSurahForNew(started, surahs)?.surah, 114);
  const fatihaDone = Object.fromEntries(
    [1, 2, 3, 4, 5, 6, 7].map((a) => [`1:${a}`, { stage: 0, dueDay: 1, lastRatedDay: 0 }]),
  );
  assert.equal(currentSurahForNew(fatihaDone, surahs)?.surah, 114);
});

test('study queue: "new" brings only new ayahs, "review" only due ones of its age', () => {
  const progress = {
    '1:1': { stage: 0, dueDay: 100 },
    '1:2': { stage: 3, dueDay: 99 },
  };
  assert.deepEqual(
    buildStudyQueue(progress, { kind: 'new', surah: 1, versesCount: 7, newCount: 2 }, 100, []),
    ['1:3', '1:4'],
  );
  assert.deepEqual(buildStudyQueue(progress, { kind: 'review', scope: 'recent' }, 100, []), [
    '1:1',
  ]);
  assert.deepEqual(buildStudyQueue(progress, { kind: 'review', scope: 'old' }, 100, []), ['1:2']);
});
