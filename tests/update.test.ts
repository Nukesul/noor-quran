import assert from 'node:assert/strict';
import { test } from 'node:test';

import { newerBuild, ownBuild } from '../services/update/update.ts';

test('a newer build on the server is offered', () => {
  assert.equal(newerBuild(41, { build: 42, sha: 'abc1234' }), 42);
});

test('the same or an older build is not offered', () => {
  assert.equal(newerBuild(42, { build: 42, sha: 'abc1234' }), null);
  assert.equal(newerBuild(43, { build: 42, sha: 'abc1234' }), null);
});

test('a build that does not know its own number never nags', () => {
  assert.equal(newerBuild(null, { build: 42, sha: 'abc1234' }), null);
});

test('anything else from the server is ignored', () => {
  assert.equal(newerBuild(41, null), null);
  assert.equal(newerBuild(41, { build: '42' }), null);
  assert.equal(newerBuild(41, 'oops'), null);
});

test('the build number baked in at build time is read, a missing one is null', () => {
  assert.equal(ownBuild('57'), 57);
  assert.equal(ownBuild(undefined), null);
  assert.equal(ownBuild('dev'), null);
});
