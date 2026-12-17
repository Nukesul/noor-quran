import assert from 'node:assert/strict';
import { test } from 'node:test';

import { errorReport } from '../services/errors/errorReport.ts';

test('the report says what broke, where and in which build, briefly', () => {
  const error = new Error('Cannot read property x of undefined');
  error.stack = [
    'Error: Cannot read property x of undefined',
    ...Array(40).fill('    at f (a.js:1:1)'),
  ].join('\n');
  const report = errorReport(error, { build: 39, platform: 'android', screen: 'study' });
  assert.match(report, /Noor Quran · build 39 · android/);
  assert.match(report, /screen: study/);
  assert.match(report, /Cannot read property x of undefined/);
  // Only the top of the stack: enough to find it, short enough to send.
  assert.ok(report.split('\n').length <= 16);
});

test('a thrown non-error still makes a report', () => {
  const report = errorReport('boom', { build: null, platform: 'web', screen: 'tab' });
  assert.match(report, /build \?/);
  assert.match(report, /boom/);
});
