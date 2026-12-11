import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

interface CourseAyah {
  surah: number;
  ayah: number;
  text: string;
  words: string[];
  timings: [number, number][] | null;
  spans: { rule: string; start: number; end: number }[];
}

const data = JSON.parse(readFileSync('data/course/ayahs.json', 'utf8')) as {
  basmala: { text: string; words: string[]; timings: [number, number][] | null };
  ayahs: CourseAyah[];
};
const source = new Map(
  readFileSync('data/course/tanzil-uthmani-2017.txt', 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [surah, ayah, ...rest] = line.split('|');
      return [`${surah}:${ayah}`, rest.join('|')] as const;
    }),
);

test('all 572 course ayahs are built', () => {
  assert.equal(data.ayahs.length, 572);
});

test('text is the source line, minus the basmala on ayah 1 of surahs after the first', () => {
  for (const entry of data.ayahs) {
    const line = source.get(`${entry.surah}:${entry.ayah}`)!;
    if (entry.ayah === 1 && entry.surah !== 1) {
      assert.ok(line.endsWith(entry.text), `${entry.surah}:1`);
      assert.equal(line.split(' ').slice(4).join(' '), entry.text);
    } else {
      assert.equal(entry.text, line, `${entry.surah}:${entry.ayah}`);
    }
  }
});

test('the basmala is 1:1 itself', () => {
  assert.equal(data.basmala.text, source.get('1:1'));
});

test('every ayah has word timings covering exactly its words', () => {
  for (const entry of data.ayahs) {
    assert.ok(entry.timings, `${entry.surah}:${entry.ayah}`);
    assert.equal(entry.timings!.length, entry.words.length);
  }
});

test('every tajweed span lies inside its ayah text', () => {
  let count = 0;
  for (const entry of data.ayahs) {
    for (const span of entry.spans) {
      assert.ok(span.start >= 0 && span.start < span.end && span.end <= entry.text.length);
      count++;
    }
  }
  assert.equal(count, 1822);
});
