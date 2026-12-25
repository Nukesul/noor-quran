import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SEARCH_TOPICS } from '../constants/searchTopics.ts';
import { SURAH_INDEX } from '../constants/surahIndex.ts';
import { SUBJECTS } from '../services/ask/subjects.ts';
import { SUMMARIES } from '../services/ask/summaries.ts';
import { talkOf } from '../services/ask/talk.ts';

const said = (text: string) => talkOf(text);
const only = (text: string, ...acts: string[]) =>
  assert.deepEqual(said(text), { acts, rest: '' }, text);
const asked = (text: string) => assert.deepEqual(said(text), { acts: [], rest: text }, text);

test('salam is heard however it is typed', () => {
  for (const text of [
    'ассаламу алейкум',
    'Ассаламу алейкум!',
    'асаламу алейкум',
    'ассалам алейкум',
    'ассаламу алайкум',
    'Ассаляму алейкум ва рахматуллахи ва баракатух',
    'ас-саляму алейкум',
    'салам алейкум',
    'салам',
    'салам брат',
    'саламу алекум',
    'Ассалому алайкум',
    'ва алейкум ассалам',
    'мир вам',
    'assalamu alaikum',
    'Assalamualaikum',
    'as-salamu alaykum wa rahmatullahi wa barakatuh',
    'salam',
    'selam aleikum',
  ])
    only(text, 'salam');
});

test('other talk, in three languages', () => {
  only('привет', 'hello');
  only('Здравствуйте', 'hello');
  only('Добрый день!', 'hello');
  only('саламатсызбы', 'hello');
  only('hello', 'hello');
  only('как дела?', 'how');
  only('кандайсың', 'how');
  only('How are you?', 'how');
  only('спасибо большое', 'thanks');
  only('рахмат', 'thanks');
  only('чоң рахмат сизге', 'thanks');
  only('джазакаллаху хайран', 'thanks');
  only('кто ты?', 'who');
  only('ты нейросеть?', 'who');
  only('сен кимсиң', 'who');
  only('who are you', 'who');
  only('что ты умеешь', 'can');
  only('помоги', 'can');
  only('эмне кыла аласың', 'can');
  only('пока', 'bye');
  only('Саламатта калыңыз', 'bye');
  only('альхамдулиллах', 'praise');
  only('понятно', 'ok');
  only('ассаламу алейкум брат, как дела?', 'salam', 'how');
  only('привет, кто ты', 'hello', 'who');
});

test('a question after the greeting is kept as it was typed', () => {
  assert.deepEqual(said('Ассаламу алейкум, когда магриб?'), {
    acts: ['salam'],
    rest: 'когда магриб?',
  });
  assert.deepEqual(said('салам брат открой 2:153'), { acts: ['salam'], rest: 'открой 2:153' });
  assert.deepEqual(said('Привет! Как перестать злиться'), {
    acts: ['hello'],
    rest: 'Как перестать злиться',
  });
});

test('a question that only begins like talk stays a question', () => {
  for (const text of [
    'пока человек жив',
    'как молиться',
    'как перестать злиться',
    'кто такой Аллах',
    'что говорит Коран о терпении',
    'помощь бедным',
    'благодарность',
    'салават',
    'рахматуллах',
    'хорошо относиться к родителям',
    'нет божества кроме Аллаха',
    'кошулар',
    'когда магриб',
    'сабыр',
    '2:153',
  ])
    asked(text);
});

test('every topic and subject has an answer in words', () => {
  for (const { id } of [...SUBJECTS, ...SEARCH_TOPICS]) assert.ok(SUMMARIES[id], id);
});

test('a summary names exactly the ayahs under it, the same in every language', () => {
  for (const [id, { ayahs, ru, ky, en }] of Object.entries(SUMMARIES)) {
    const own = ayahs.map(([surah, ayah]) => `${surah}:${ayah}`);
    for (const text of [ru, ky, en]) {
      const named = [...text.matchAll(/\((\d+:\d+)\)/g)].map((match) => match[1]);
      assert.deepEqual([...named].sort(), [...own].sort(), id);
    }
    for (const [surah, ayah] of ayahs)
      assert.ok(ayah >= 1 && ayah <= SURAH_INDEX[surah - 1].versesCount, `${id} ${surah}:${ayah}`);
  }
});
