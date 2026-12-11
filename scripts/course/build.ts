/**
 * Builds data/course/ayahs.json for the reading course from:
 * - data/course/tanzil-uthmani-2017.txt (source lines, never edited),
 * - data/course/tajweed-source.json (quran-tajweed spans into those lines),
 * - data/timing/alafasy/<surah>.json (quran-align word timings).
 *
 * Ayah 1 of every surah but the first starts with the basmala (4 words) in
 * this text, while the recording timings do not include it: the basmala is cut
 * off there and the spans are shifted by its length. The basmala itself is
 * kept once, as 1:1.
 *
 * Run: npm run build:course
 */
import { readFileSync, writeFileSync } from 'node:fs';

import { alignedTimings, quranWords } from '../../services/study/words.ts';

interface Span {
  rule: string;
  start: number;
  end: number;
}

const lines = readFileSync('data/course/tanzil-uthmani-2017.txt', 'utf8').split('\n').filter(Boolean);
const tajweed = JSON.parse(readFileSync('data/course/tajweed-source.json', 'utf8')) as {
  surah: number;
  ayah: number;
  annotations: Span[];
}[];
const spansOf = new Map(tajweed.map((entry) => [`${entry.surah}:${entry.ayah}`, entry.annotations]));
const timingCache = new Map<number, number[][]>();
const timingOf = (surah: number) => {
  if (!timingCache.has(surah)) {
    timingCache.set(surah, JSON.parse(readFileSync(`data/timing/alafasy/${surah}.json`, 'utf8')));
  }
  return timingCache.get(surah)!;
};

let basmala: { text: string; words: string[]; timings: [number, number][] | null } | null = null;

const ayahs = lines.map((line) => {
  const [s, a, ...rest] = line.split('|');
  const surah = Number(s);
  const ayah = Number(a);
  const full = rest.join('|');
  let text = full;
  let offset = 0;
  if (ayah === 1 && surah !== 1) {
    const cut = full.split(' ', 4).join(' ').length + 1;
    text = full.slice(cut);
    offset = cut;
  }
  const words = quranWords(text);
  const timings = alignedTimings(words, timingOf(surah)[ayah - 1] ?? []);
  const spans = (spansOf.get(`${surah}:${ayah}`) ?? [])
    .filter((span) => span.start >= offset)
    .map((span) => ({ rule: span.rule, start: span.start - offset, end: span.end - offset }));
  if (surah === 1 && ayah === 1) basmala = { text, words, timings };
  return { surah, ayah, text, words, timings, spans };
});

writeFileSync('data/course/ayahs.json', JSON.stringify({ basmala, ayahs }));
console.log(`${ayahs.length} ayahs, ${ayahs.filter((entry) => entry.timings).length} with timings`);
