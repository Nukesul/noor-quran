import assert from 'node:assert/strict';
import { test } from 'node:test';

import { restoreEntry } from '../services/hifz/undo.ts';

const entry = { stage: 1, due: 10, lastReviewed: 9 } as never;

test('undo puts back the entry an ayah had before the rating', () => {
  const after = { '1:1': { stage: 2, due: 12, lastReviewed: 10 } as never };
  assert.deepEqual(restoreEntry(after, '1:1', entry), { '1:1': entry });
});

test('undo of a first rating removes the ayah again', () => {
  const after = { '1:1': entry, '1:2': entry };
  assert.deepEqual(restoreEntry(after, '1:2', undefined), { '1:1': entry });
});
