// Fetches the whole Quran text the app shows and writes it into data/quran/,
// so every surah opens without a network connection.
//
// Runs in GitHub Actions (.github/workflows/quran-text.yml), where the network
// is open. Sources are the same ones the app already reads online:
//
//   Arabic   quran-uthmani  (Tanzil, via api.alquran.cloud)
//   Russian  ru.kuliev      (Tanzil, via api.alquran.cloud)
//   Kyrgyz   kyrgyz_hakimov (QuranEnc, translation and footnotes only)
//
// Strings are stored exactly as the APIs return them. The app applies the same
// two corrections it applies to live responses (strip a leading BOM, move the
// Bismillah out of ayah 1), in services/quran/textRules.ts. Nothing else is
// changed, so the bundle matches what the reader showed online, byte for byte.
//
// Output:
//   data/quran/s/<n>.json   { u: [...], k: [...], h: [...], f: [...] } per surah
//   data/quran/index.ts     static requires, so Metro can bundle the files
//   data/quran/SOURCES.md   where each text came from, with checksums

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const outDir = join(root, 'data', 'quran');
const surahDir = join(outDir, 's');
mkdirSync(surahDir, { recursive: true });

const TOTAL_AYAHS = 6236;

async function getJson(url) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      return { text, json: JSON.parse(text) };
    } catch (error) {
      if (attempt === 4) throw new Error(`${url}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
  throw new Error('unreachable');
}

const sha = (text) => createHash('sha256').update(text).digest('hex');

async function alQuranCloud(edition) {
  const { text, json } = await getJson(`https://api.alquran.cloud/v1/quran/${edition}`);
  const surahs = json?.data?.surahs;
  if (!Array.isArray(surahs) || surahs.length !== 114) {
    throw new Error(`${edition}: expected 114 surahs`);
  }
  const bySurah = surahs.map((surah, index) => {
    if (surah.number !== index + 1) throw new Error(`${edition}: surah order`);
    return surah.ayahs.map((ayah, ayahIndex) => {
      if (ayah.numberInSurah !== ayahIndex + 1) {
        throw new Error(`${edition}: ${surah.number}:${ayahIndex + 1} out of order`);
      }
      if (typeof ayah.text !== 'string') throw new Error(`${edition}: text type`);
      return ayah.text;
    });
  });
  return { bySurah, sha256: sha(text) };
}

async function quranEnc(key) {
  const hashes = [];
  const translations = [];
  const footnotes = [];
  for (let surah = 1; surah <= 114; surah += 1) {
    const { text, json } = await getJson(
      `https://quranenc.com/api/v1/translation/sura/${key}/${surah}`,
    );
    hashes.push(sha(text));
    const rows = json?.result;
    if (!Array.isArray(rows)) throw new Error(`${key}: surah ${surah} shape`);
    translations.push(
      rows.map((row, index) => {
        if (Number(row.aya) !== index + 1) throw new Error(`${key}: ${surah}:${index + 1}`);
        if (typeof row.translation !== 'string') throw new Error(`${key}: translation type`);
        return row.translation;
      }),
    );
    footnotes.push(rows.map((row) => (typeof row.footnotes === 'string' ? row.footnotes : '')));
  }
  let version = 'unknown';
  try {
    const { json } = await getJson('https://quranenc.com/api/v1/translations/list/ky');
    const entry = (json?.translations ?? []).find((item) => item.key === key);
    if (entry?.version) version = String(entry.version);
  } catch {
    // The version is recorded when available; its absence does not stop the build.
  }
  return { translations, footnotes, version, sha256: sha(hashes.join('\n')) };
}

const uthmani = await alQuranCloud('quran-uthmani');
const kuliev = await alQuranCloud('ru.kuliev');
const hakimov = await quranEnc('kyrgyz_hakimov');

let total = 0;
for (let surah = 1; surah <= 114; surah += 1) {
  const u = uthmani.bySurah[surah - 1];
  const k = kuliev.bySurah[surah - 1];
  const h = hakimov.translations[surah - 1];
  const f = hakimov.footnotes[surah - 1];
  if (k.length !== u.length || h.length !== u.length || f.length !== u.length) {
    throw new Error(`Surah ${surah}: ayah counts differ (${u.length}/${k.length}/${h.length})`);
  }
  total += u.length;
  writeFileSync(join(surahDir, `${surah}.json`), JSON.stringify({ u, k, h, f }));
}
if (total !== TOTAL_AYAHS) throw new Error(`Expected ${TOTAL_AYAHS} ayahs, got ${total}`);

const cases = Array.from(
  { length: 114 },
  (_, index) => `    case ${index + 1}:\n      return require('./s/${index + 1}.json');`,
).join('\n');

writeFileSync(
  join(outDir, 'index.ts'),
  `/* Generated by scripts/quran-text/fetch.mjs. Do not edit by hand. */
import type { BundledSurahText } from './types';

export const BUNDLED_QURAN_TEXT = true;

/** Raw text of one surah as the sources returned it, or null if not bundled. */
export function bundledSurahText(surahNumber: number): BundledSurahText | null {
  switch (surahNumber) {
${cases}
    default:
      return null;
  }
}
`,
);

writeFileSync(
  join(outDir, 'SOURCES.md'),
  `# Bundled Quran text

Fetched ${new Date().toISOString().slice(0, 10)} by scripts/quran-text/fetch.mjs. Strings are stored as returned.

| Text | Source | SHA-256 of the response(s) |
| --- | --- | --- |
| Arabic, quran-uthmani | Tanzil Project via https://api.alquran.cloud/v1/quran/quran-uthmani | ${uthmani.sha256} |
| Russian, ru.kuliev | Elmir Kuliev via https://api.alquran.cloud/v1/quran/ru.kuliev | ${kuliev.sha256} |
| Kyrgyz, kyrgyz_hakimov v${hakimov.version} | Shamsaldin Hakimov via https://quranenc.com/api/v1/translation/sura/kyrgyz_hakimov/<n> | ${hakimov.sha256} (of the 114 per-surah hashes) |

${total} ayahs in 114 surahs.
`,
);

console.log(`Wrote 114 surahs, ${total} ayahs. Hakimov version ${hakimov.version}.`);
