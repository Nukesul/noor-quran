/**
 * Checks every tasbih phrase against its source, so nothing shown offline can
 * drift from the hadith it cites:
 *  - `arabic` occurs verbatim in the Arabic text of the referenced hadith;
 *  - `translitRu` and `meaningRu` occur verbatim in the Russian text;
 *  - every prophet's supplication range lies inside its surah.
 *
 * Run: npm run verify:dhikr  (needs raw.githubusercontent.com)
 */
import { ADHKAR_CATEGORIES } from '../constants/adhkar.ts';
import { PROPHET_DUAS, TASBIH } from '../constants/tasbih.ts';
import { SURAH_INDEX } from '../constants/surahIndex.ts';
import { PRAYER_WORDS } from '../constants/prayerGuide/words.ts';

const BASE = 'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions';
const cache = new Map<string, Map<number, string>>();

async function section(edition: string, book: number): Promise<Map<number, string>> {
  const key = `${edition}/${book}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const response = await fetch(`${BASE}/${edition}/sections/${book}.json`);
  if (!response.ok) throw new Error(`${key}: HTTP ${response.status}`);
  const json = (await response.json()) as { hadiths: { hadithnumber: number; text: string }[] };
  const map = new Map(json.hadiths.map((item) => [item.hadithnumber, item.text]));
  cache.set(key, map);
  return map;
}

const failures: string[] = [];
let checks = 0;

for (const dhikr of TASBIH) {
  const { collection, book, number } = dhikr.ref;
  const words = dhikr.arabicRef ?? dhikr.ref;
  const arabic = (await section(`ara-${words.collection}`, words.book)).get(words.number) ?? '';
  const russian = (await section(`rus-${collection}`, book)).get(number) ?? '';
  const pairs: [string, string, string][] = [
    ['arabic', dhikr.arabic, arabic],
    ['translitRu', dhikr.translitRu, russian],
    ['meaningRu', dhikr.meaningRu, russian],
  ];
  for (const [field, value, text] of pairs) {
    checks += 1;
    if (!value || !text.includes(value)) {
      failures.push(`${dhikr.id}.${field} not found in ${collection} ${number}: «${value}»`);
    }
  }
}

// Adhkar: the words shown instead of the whole hadith.
const seen = new Set<string>();
for (const dhikr of ADHKAR_CATEGORIES.flatMap((category) => category.items)) {
  if (!dhikr.words || dhikr.source.kind !== 'hadith' || seen.has(dhikr.id)) continue;
  seen.add(dhikr.id);
  const { collection, book, number } = dhikr.source;
  const arabic = (await section(`ara-${collection}`, book)).get(number) ?? '';
  const russian = (await section(`rus-${collection}`, book)).get(number) ?? '';
  const pairs: [string, string, string][] = [
    ['arabic', dhikr.words.arabic, arabic],
    ['translitRu', dhikr.words.translitRu, russian],
    ['meaningRu', dhikr.words.meaningRu, russian],
  ];
  for (const [field, value, text] of pairs) {
    checks += 1;
    if (!value || !text.includes(value)) {
      failures.push(`adhkar ${dhikr.id}.${field} not found in ${collection} ${number}: «${value}»`);
    }
  }
}

// Prayer guide: the words of the prayer.
for (const [id, words] of Object.entries(PRAYER_WORDS)) {
  const { collection, book, number } = words.source;
  const arabic = (await section(`ara-${collection}`, book)).get(number) ?? '';
  const russian = (await section(`rus-${collection}`, book)).get(number) ?? '';
  const pairs: [string, string, string][] = [
    ['arabic', words.arabic, arabic],
    ['translitRu', words.translitRu, russian],
    ['meaningRu', words.meaningRu, russian],
  ];
  for (const [field, value, text] of pairs) {
    checks += 1;
    if (!value || !text.includes(value)) {
      failures.push(`prayer ${id}.${field} not found in ${collection} ${number}: «${value}»`);
    }
  }
}

for (const dua of PROPHET_DUAS) {
  checks += 1;
  const surah = SURAH_INDEX[dua.surah - 1];
  if (!surah || dua.from < 1 || dua.to < dua.from || dua.to > surah.versesCount) {
    failures.push(`${dua.id}: ${dua.surah}:${dua.from}-${dua.to} is outside the surah`);
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`all ${checks} ok`);
