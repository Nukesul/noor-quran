import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SEARCH_TOPICS } from '../constants/searchTopics.ts';
import { understand } from '../services/ask/understand.ts';

const names: Record<string, number> = { фатиха: 1, бакара: 2, 'аль фатиха': 1, ясин: 36, аср: 103 };
const ask = (question: string) =>
  understand(question, {
    topics: SEARCH_TOPICS,
    surahByName: (name) => names[name] ?? null,
    versesIn: (surah) => ({ 1: 7, 2: 286, 36: 83, 103: 3 })[surah] ?? 10,
  });

test('prayer times, asked in three languages', () => {
  assert.deepEqual(ask('Шам саат канчада?'), { kind: 'time', prayer: 'maghrib' });
  assert.deepEqual(ask('когда магриб'), { kind: 'time', prayer: 'maghrib' });
  assert.deepEqual(ask('When is Asr?'), { kind: 'time', prayer: 'asr' });
  assert.deepEqual(ask('Бешим'), { kind: 'time', prayer: 'dhuhr' });
  assert.deepEqual(ask('кийинки намаз качан'), { kind: 'time', prayer: null });
});

test('a surah or an ayah by number or name', () => {
  assert.deepEqual(ask('2:153'), { kind: 'verse', surah: 2, ayah: 153 });
  assert.deepEqual(ask('сура 36'), { kind: 'verse', surah: 36 });
  assert.deepEqual(ask('аср сүрөсү'), { kind: 'verse', surah: 103 });
  assert.deepEqual(ask('Аль-Фатиха'), { kind: 'verse', surah: 1 });
  assert.deepEqual(ask('2-сүрө 255-аят'), { kind: 'verse', surah: 2, ayah: 255 });
  // There is no such ayah: never a guess at another one.
  assert.notEqual(ask('1:99').kind, 'verse');
});

test('topics and words', () => {
  assert.deepEqual(ask('Сабыр жөнүндө аяттар'), {
    kind: 'topic',
    topicId: 'patience',
    hadithFirst: false,
  });
  assert.deepEqual(ask('хадисы о терпении'), {
    kind: 'topic',
    topicId: 'patience',
    hadithFirst: true,
  });
  const words = ask('Муса жана деңиз');
  assert.equal(words.kind, 'words');
  assert.equal(ask('???').kind, 'nothing');
});

test('what the app must not decide goes elsewhere', () => {
  assert.equal(ask('Бул печенье халалбы?').kind, 'halal');
  assert.equal(ask('Пайызга карыз алса болобу?').kind, 'ruling');
  assert.equal(ask('можно ли брать кредит').kind, 'ruling');
});
