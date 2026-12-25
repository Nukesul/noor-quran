import assert from 'node:assert/strict';
import { test } from 'node:test';

import { answer, createSession, current, isFinished, studied } from '../services/study/session.ts';

test('remember moves to the next item', () => {
  const s = answer(createSession(['a', 'b']), 'remember');
  assert.equal(current(s), 'b');
});

test('again sends the item to the end of this session', () => {
  let s = answer(createSession(['a', 'b']), 'again');
  assert.equal(current(s), 'b');
  s = answer(s, 'remember');
  assert.equal(current(s), 'a');
});

test('again on the last item does not end the session', () => {
  let s = answer(createSession(['a']), 'again');
  assert.equal(isFinished(s), false);
  assert.equal(current(s), 'a');
  s = answer(s, 'remember');
  assert.equal(isFinished(s), true);
});

test('undo is the previous value: the re-queued copy goes too', () => {
  const before = createSession(['a', 'b']);
  const after = answer(before, 'again');
  assert.equal(after.queue.length, 3);
  assert.equal(before.queue.length, 2);
  assert.equal(current(before), 'a');
});

test('what was studied names each item once, not each pass', () => {
  let s = createSession(['a', 'b']);
  s = answer(s, 'again');
  s = answer(s, 'remember');
  s = answer(s, 'remember');
  assert.deepEqual(studied(s), ['a', 'b']);
});

test('an empty session is finished', () => {
  assert.equal(isFinished(createSession([])), true);
});
