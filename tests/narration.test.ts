import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  isNote,
  LONG_CHAIN,
  reportOf,
  splitNarration,
  spokenPart,
} from '../services/hadith/narration.ts';

test('who passed it on is told from the hadith; the one who speaks stays with it', () => {
  const cases: [string, string][] = [
    [
      'Передают со слов Анаса, да будет доволен им Аллах, что Пророк ﷺ сказал: «Облегчайте».',
      'Пророк ﷺ сказал: «Облегчайте».',
    ],
    [
      'Передаётся от Абу Хурайры, да будет доволен им Аллах, о том, что (однажды) он спросил: «Кто?»',
      '(Однажды) он спросил: «Кто?»',
    ],
    ['Сообщается, что ‘Аиша сказала: «Я видела это».', '‘Аиша сказала: «Я видела это».'],
    [
      '‘Абдуллах ибн Мас‘уд, да будет доволен им Аллах, передаёт, что Пророк ﷺ сказал: «Да».',
      'Пророк ﷺ сказал: «Да».',
    ],
    ['От Ибн ‘Умара передаётся, что Пророк ﷺ сказал: «Да».', 'Пророк ﷺ сказал: «Да».'],
    ['Narrated Aisha: The Prophet (ﷺ) said, "Yes."', 'The Prophet (ﷺ) said, "Yes."'],
    [
      'It is narrated on the authority of Anas b. Malik that the Prophet (ﷺ) said: Yes.',
      'The Prophet (ﷺ) said: Yes.',
    ],
  ];
  for (const [text, report] of cases) assert.equal(reportOf(text), report);
});

test('what happened is never taken for the names, though no quotation mark is open yet', () => {
  const story =
    'Передают со слов ‘Аиши, да будет доволен ею Аллах, что каждую ночь Пророк ﷺ дул на ладони, потом читал «Скажи…»';
  assert.equal(
    splitNarration(story).chain,
    'Передают со слов ‘Аиши, да будет доволен ею Аллах, что',
  );
  assert.match(reportOf(story), /^Каждую ночь Пророк/);
  for (const text of [
    'Анас сказал: «Да».',
    'Когда люди пришли, он вышел к ним и сказал: «Да».',
    'Нам рассказал Яхйа: я молился в мечети, меня позвали, но я не ответил, а потом сказал: «Да».',
    'Дела — по намерениям.',
    'Abu Musa said: We came to him. He said that it was good.',
  ])
    assert.deepEqual(splitNarration(text), { chain: '', body: text }, text);
});

test('a chain of many names is long enough to fold, and leaves the speaker', () => {
  const { chain, body } = splitNarration(
    'Нам рассказал Адам ибн Ийас, сказавший: Нам рассказал Шу‘ба, от ‘Абдуллаха ибн ас-Сафара, от Исма‘ила, от аш-Ша‘би, от ‘Абдуллаха ибн ‘Амра, да будет доволен Аллах ими обоими, что Пророк ﷺ сказал: «Да».',
  );
  assert.ok(chain.length > LONG_CHAIN);
  assert.equal(body, 'Пророк ﷺ сказал: «Да».');
});

test('nothing is lost: the names and the hadith are the whole text', () => {
  for (const text of [
    'Передают со слов Анаса, что Пророк ﷺ сказал: «Да».',
    'Нам рассказал Мусаддад, сказавший: Нам рассказал Йахйа, от Анаса, сказавшего: «Да».',
    'Narrated Anas: He said, "Yes."',
  ]) {
    const { chain, body } = splitNarration(text);
    assert.notEqual(chain, '');
    assert.equal(`${chain} ${body}`, text);
  }
});

test('a word on another hadith is not a hadith of its own', () => {
  for (const text of [
    'Этот хадис подобен предыдущему, но в этой версии не упомянуты слова: «…»',
    'В этой версии хадиса Анас сказал: «Но мы не проявили терпение»',
    '(В другой версии этого хадиса) сообщается, что он сказал: «Да».',
    'This hadith has been narrated on the authority of Zuhri with the same chain.',
    'A hadith like this has been transmitted by another chain.',
  ])
    assert.equal(isNote(text), true, text);
  for (const text of [
    'Сообщается, что Анас сказал: «Этот хадис я слышал сам».',
    'Передают со слов Анаса, что Пророк ﷺ сказал: «Да».',
    'Narrated Anas: He said, "This hadith is known."',
  ])
    assert.equal(isNote(text), false, text);
});

test('the meaning beside the Arabic being learned begins at the words said', () => {
  assert.equal(spokenPart('Пророк ﷺ сказал: «Дела — по намерениям».'), '«Дела — по намерениям».');
  assert.equal(spokenPart('Дела — по намерениям.'), 'Дела — по намерениям.');
});
