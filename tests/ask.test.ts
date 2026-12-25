import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SEARCH_TOPICS } from '../constants/searchTopics.ts';
import { SURAH_INDEX } from '../constants/surahIndex.ts';
import { subjectOf, SUBJECTS } from '../services/ask/subjects.ts';
import { understand } from '../services/ask/understand.ts';

const names: Record<string, number> = { фатиха: 1, бакара: 2, 'аль фатиха': 1, ясин: 36, аср: 103 };
const ask = (question: string) =>
  understand(question, {
    topics: SEARCH_TOPICS,
    subjectOf: (words) => subjectOf(words)?.id,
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

test("life asked about in one's own words finds its subject", () => {
  const about = (question: string) => {
    const intent = ask(question);
    return intent.kind === 'subject' ? intent.id : intent.kind;
  };
  assert.equal(about('как перестать злиться?'), 'anger');
  assert.equal(about('мне очень грустно и тяжело'), 'sorrow');
  assert.equal(about('Что говорит Коран о разводе'), 'divorce');
  assert.equal(about('хадисы о зависти'), 'envy');
  assert.equal(about('I feel lonely'), 'alone');
  // The two ways to answer "and how are you?", in the three languages.
  for (const text of ['Мне грустно', 'Кайгырып турам', 'I feel sad'])
    assert.equal(about(text), 'sorrow', text);
  for (const text of ['Мне тревожно', 'Тынчсызданып турам', 'I am worried'])
    assert.equal(about(text), 'fear', text);
  assert.equal(about('ачууну кантип басса болот'), 'anger');
  // A question for a scholar stays one.
  assert.equal(about('можно ли брать в долг'), 'ruling');
});

test('who is Allah, what is Islam, how to pray', () => {
  assert.deepEqual(ask('Кто такой Аллах?'), { kind: 'subject', id: 'allah', hadithFirst: false });
  assert.deepEqual(ask('что такое ислам'), { kind: 'subject', id: 'islam', hadithFirst: false });
  assert.deepEqual(ask('Ислам деген эмне?'), { kind: 'subject', id: 'islam', hadithFirst: false });
  assert.deepEqual(ask('кто такой пророк Мухаммад'), {
    kind: 'subject',
    id: 'prophet',
    hadithFirst: false,
  });
  assert.deepEqual(ask('как молиться?'), { kind: 'guide', rakats: false });
  assert.deepEqual(ask('намазды кантип окуйм'), { kind: 'guide', rakats: false });
  assert.deepEqual(ask('сколько ракатов в фаджре'), { kind: 'guide', rakats: true });
  assert.equal(ask('как не бросать намаз').kind, 'topic');
});

test('every ayah a subject names exists', () => {
  for (const { id, ayahs } of SUBJECTS) {
    for (const [surah, ayah] of ayahs) {
      assert.ok(ayah >= 1 && ayah <= SURAH_INDEX[surah - 1].versesCount, `${id}: ${surah}:${ayah}`);
    }
  }
});
