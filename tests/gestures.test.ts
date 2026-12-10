import assert from 'node:assert/strict';
import { test } from 'node:test';

import { classifyGesture } from '../services/gestures/intent.ts';

test('a short still touch is a tap', () => {
  assert.equal(classifyGesture({ dx: 3, dy: -4 }), 'tap');
});

test('a clear downward move is a swipe down', () => {
  assert.equal(classifyGesture({ dx: 6, dy: 48 }), 'down');
});

test('a clear sideways move is left or right', () => {
  assert.equal(classifyGesture({ dx: -60, dy: 10 }), 'left');
  assert.equal(classifyGesture({ dx: 70, dy: -12 }), 'right');
});

test('a diagonal move is ignored rather than guessed', () => {
  assert.equal(classifyGesture({ dx: 40, dy: 38 }), 'none');
});

test('an upward move does nothing in the tasbih', () => {
  assert.equal(classifyGesture({ dx: 2, dy: -60 }), 'none');
});

test('horizontal intent needs a margin over vertical', () => {
  assert.equal(classifyGesture({ dx: 30, dy: 25 }), 'none');
});
