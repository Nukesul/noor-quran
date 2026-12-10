import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SHORT_HADITH_WORDS, wordCount } from '../services/study/shortHadithCount.ts';

test('words are counted by spaces, punctuation ignored', () => {
  assert.equal(wordCount('سُبْحَانَ اللَّهِ، وَبِحَمْدِهِ'), 3);
  assert.equal(wordCount('  '), 0);
});

test('the short-hadith limit is 40 Arabic words', () => {
  assert.equal(SHORT_HADITH_WORDS, 40);
});
