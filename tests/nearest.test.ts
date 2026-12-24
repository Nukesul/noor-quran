import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { looser, nearest } from '../services/ask/nearest.ts';
import { matches, normalize, parseQuery } from '../services/search/normalize.ts';

const ayahs = Array.from({ length: 114 }, (_, i) => i + 1).flatMap((surah) => {
  const { k } = JSON.parse(readFileSync(`data/quran/s/${surah}.json`, 'utf8')) as { k: string[] };
  return k.map((text, i) => ({ surah, ayah: i + 1, text: normalize(text) }));
});

function ask(question: string): string[] {
  const terms = parseQuery(question).map((term) => ({ ...term, value: looser(term.value) }));
  const rows = ayahs.map(({ surah, text }) => ({
    surah,
    has: terms.map((term) => matches(text, term)),
    length: text.length,
  }));
  return nearest(rows).map((at) => `${ayahs[at].surah}:${ayahs[at].ayah}`);
}

test("a story told in one's own words finds its place", () => {
  // The ayah where the sea parts.
  const sea = ask('муса посохом разделил море перед фараоном');
  assert.ok(sea.slice(0, 3).includes('26:63'), sea.join(' '));
  const whale = ask('юнус кит проглотил рыба');
  assert.ok(whale.slice(0, 3).includes('37:142'), whale.join(' '));
});

test('words nobody has find nothing, and no question finds nothing', () => {
  assert.deepEqual(ask('электричество компьютер'), []);
  assert.deepEqual(nearest([]), []);
});
