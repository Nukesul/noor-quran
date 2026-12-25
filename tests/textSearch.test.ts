import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SEARCH_TOPICS, topicTitle } from '../constants/searchTopics.ts';
import { SURAH_INDEX } from '../constants/surahIndex.ts';
import { bundledSurahText } from '../data/quran/index.ts';
import { en } from '../locales/en/common.ts';
import { ky } from '../locales/ky/common.ts';
import { ru } from '../locales/ru/common.ts';
import { russianTerms, think } from '../services/ask/answer.ts';
import { findAyahs, prepareFor, worth } from '../services/ask/quranIndex.ts';
import { plainKyrgyz, termsOf } from '../services/ask/stems.ts';
import { SUBJECTS } from '../services/ask/subjects.ts';
import { isQuestion, wordsToFind } from '../services/ask/understand.ts';
import { ayahText } from '../services/quran/textRules.ts';
import {
  matches,
  normalize,
  normalizeAyah,
  normalizeArabic,
  parseQuery,
} from '../services/search/normalize.ts';
import { highlight } from '../services/search/search.ts';

test('every topic of the hadith screen is understood in every language', async () => {
  const wrong: string[] = [];
  for (const [language, words] of [
    ['ru', ru],
    ['ky', ky],
    ['en', en],
  ] as const) {
    for (const topic of SEARCH_TOPICS) {
      const title = topicTitle(topic, language);
      const question = words.strings['hadith.ask'].replace('{topic}', title);
      const { answer } = await think(question, {
        language,
        readsKyrgyz: language === 'ky',
        prayer: null,
        now: new Date('2026-12-25T12:30:00Z'),
      });
      const good =
        answer.kind === 'found' &&
        answer.byTopic &&
        answer.hadithFirst &&
        answer.about === title &&
        answer.ayahs.length > 0;
      if (!good) wrong.push(`${question} → ${JSON.stringify(answer).slice(0, 80)}`);
    }
  }
  assert.deepEqual(wrong, []);
});

const arabicOf = (surah: number, ayah: number) =>
  ayahText(bundledSurahText(surah)!.u[ayah - 1], ayah, SURAH_INDEX[surah - 1].showsBismillahHeader);

/** Each as people type it, and an ayah that has it in the Quran's own spelling. */
const TYPED: readonly (readonly [string, number, number])[] = [
  ['الصلاة', 2, 3],
  ['الزكاة', 2, 43],
  ['الكتاب', 2, 2],
  ['السماوات', 2, 33],
  ['الرحمن', 1, 1],
  ['إبراهيم', 2, 124],
  ['القرآن', 2, 185],
  ['الإنسان', 103, 2],
  ['يسألونك', 2, 189],
  ['الحياة', 2, 85],
  ['الربا', 2, 275],
  ['التوراة', 3, 3],
  ['موسى', 2, 51],
  ['صراط', 1, 7],
  ['مالك', 1, 4],
  ['العالمين', 1, 2],
  ['الليل', 92, 1],
  ['يا أيها الذين آمنوا', 2, 153],
  ['الحمد لله رب العالمين', 1, 2],
  ['شيئا', 2, 48],
  ['سيئاتكم', 2, 271],
  ['بآياتنا', 2, 39],
  ['الصابئين', 2, 62],
  ['مسؤولا', 17, 34],
  ['الأفئدة', 16, 78],
  ['الملائكة', 2, 30],
  ['الله', 1, 2],
  ['الهدى', 92, 12],
  ['داود', 2, 251],
  ['داوود', 2, 251],
  ['النبيين', 2, 61],
  ['الغاوون', 26, 94],
];

test('Arabic is found the way it is typed, and the way it stands in the Quran', async () => {
  await prepareFor('الصلاة');
  const has = (words: string, surah: number, ayah: number) =>
    findAyahs({ ky: [], ru: [], ar: termsOf(words).ar }, true).some(
      (found) => found.surah === surah && found.ayah === ayah,
    );
  assert.deepEqual(
    TYPED.filter(([words, surah, ayah]) => !has(words, surah, ayah)).map(([words]) => words),
    [],
  );
  // Copied from the ayah itself, with all its marks.
  const missed: string[] = [];
  for (const [surah, ayah] of [
    [1, 1],
    [2, 3],
    [2, 255],
    [3, 3],
    [12, 4],
    [36, 1],
    [112, 1],
  ]) {
    if (!has(arabicOf(surah, ayah).split(/\s+/).slice(0, 4).join(' '), surah, ayah))
      missed.push(`${surah}:${ayah}`);
  }
  assert.deepEqual(missed, []);
  // The Bismillah that opens a surah is not its first ayah.
  assert.equal(has('الرحمن', 92, 1), false);
  assert.equal(has('الرحمن', 55, 1), true);
});

test('the letters known to the search are all those of the Quran and its translations', () => {
  const slow = (text: string) =>
    ` ${normalizeArabic(text)
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()} `;
  const other: string[] = [];
  for (const { number } of SURAH_INDEX) {
    const { u, k, h } = bundledSurahText(number)!;
    for (const text of [...u, ...k, ...h])
      if (normalize(text) !== slow(text)) other.push(`${number}: ${text.slice(0, 40)}`);
  }
  assert.deepEqual(other, []);
  for (const text of ['Ṣalāh — ḥalāl ʿilm', 'Пророк ﷺ сказал: «Ёлка»', '٢٥٥', 'Кыргызча: ө, ү, ң'])
    assert.equal(normalize(text), slow(text));
});

test('the word looked for is lit in the ayah', () => {
  const lit = (text: string, words: string) =>
    highlight(text, termsOf(words).ar, normalizeAyah)
      .map((piece, i) => (piece.hit ? i / 2 : -1))
      .filter((at) => at >= 0);
  // 2:3: "who believe in the unseen and establish the prayer": the fifth word.
  assert.deepEqual(lit(arabicOf(2, 3), 'الصلاة'), [4]);
  assert.deepEqual(lit(arabicOf(92, 1), 'الليل'), [0]);
  const kyrgyz = highlight('Сабыр кылгандар менен', termsOf('сабырга').ky, (word) =>
    plainKyrgyz(normalize(word)),
  );
  assert.equal(kyrgyz[0].hit, true);
});

test('Kyrgyz words find the Russian hadiths on the same thing', () => {
  const finds = (words: string, hadith: string) =>
    (russianTerms(words) ?? []).some((term) => matches(normalize(hadith), term));
  assert.ok(finds('сабыр', 'Терпение познаётся при первом ударе'));
  assert.ok(finds('ачуулануу', 'Не гневайся'));
  assert.ok(finds('ата-эне', 'Кто из людей больше достоин… — Твоя мать'));
  assert.ok(finds('орозо', 'Пост — это щит'));
  assert.ok(finds('бейиш', 'Рай находится под тенью мечей'));
  // Words that name nothing the app knows of are looked for as they stand.
  assert.equal(russianTerms('китепкана'), null);
});

test('a short text about the thing goes before a long story that says the word many times', () => {
  const terms = parseQuery('терпение');
  const short = normalize('Терпение познаётся при первом ударе');
  const story = normalize(
    `Терпение, терпение, терпения, терпением. ${'Он шёл дальше. '.repeat(300)}`,
  );
  assert.ok(worth(short, terms, false) > worth(story, terms, false));
  assert.ok(worth(story, terms, false) > 0);
  assert.equal(worth(normalize('Облегчайте'), terms, false), 0);
});

test('every topic begins with hadiths chosen by hand', () => {
  for (const { id, known } of [...SEARCH_TOPICS, ...SUBJECTS]) {
    assert.ok(known.length > 0, id);
    assert.equal(new Set(known.map(String)).size, known.length, id);
    for (const [collection, number] of known)
      assert.ok(
        number > 0 && number <= { bukhari: 7563, muslim: 7563, abudawud: 5274 }[collection],
        id,
      );
  }
});

test('a question in the search field is known for a question', () => {
  for (const words of [
    'можно ли пить стоя',
    'что нарушает пост',
    'качан бешим',
    'как читать намаз',
  ])
    assert.equal(isQuestion(words), true, words);
  for (const words of ['терпение', 'сабыр', 'الصلاة', 'реки под садами', 'patience'])
    assert.equal(isQuestion(words), false, words);
});

test('a short word does not bring others that begin like it', () => {
  const finds = (typed: string, text: string) => matches(normalize(text), termsOf(typed).ru[0]);
  for (const text of ['дни поста', 'во время поста', 'постом'])
    assert.ok(finds('пост', text), text);
  for (const text of ['они поступали', 'вас постигнет']) assert.ok(!finds('пост', text), text);
  assert.ok(finds('страх', 'из страха'));
  for (const text of ['в стране', 'стражи Рая']) assert.ok(!finds('страх', text), text);
});

test('small words do not stand in the way', () => {
  assert.equal(wordsToFind('найди аяты про терпение'), 'аяты терпение');
  assert.equal(wordsToFind('в чём'), 'в чём');
});
