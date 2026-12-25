import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { annotate, spaced, withoutNumbers } from '../services/text/presentation.ts';

const kyrgyz = Array.from({ length: 114 }, (_, i) => {
  const { h } = JSON.parse(readFileSync(`data/quran/s/${i + 1}.json`, 'utf8')) as { h: string[] };
  return h;
}).flat();

test('no footnote number is left in the Kyrgyz translation where the notes are not shown', () => {
  const numbered = kyrgyz.filter((text) => /\[\d+\]/.test(text));
  assert.ok(numbered.length > 1000, 'the translation has them');
  for (const text of numbered) assert.doesNotMatch(withoutNumbers(text), /\[\s*\d+\s*\]/);
  assert.equal(
    withoutNumbers('Зуннунду да эстегин.[1] Бир кезде'),
    'Зуннунду да эстегин. Бир кезде',
  );
});

test('a translation cut into pieces is still the same text', () => {
  for (const text of kyrgyz) {
    assert.equal(
      annotate(text)
        .map((segment) => segment.text)
        .join(''),
      text,
    );
  }
});

test('sentences run together get their space back, and nothing else is touched', () => {
  for (const [text, read] of [
    ['он отправлял их в начале дня.(Передатчик', 'он отправлял их в начале дня. (Передатчик'],
    ['увеличилось».Абу Дауд сказал', 'увеличилось». Абу Дауд сказал'],
    ['прочесть его”».Ибн ‘Аббас', 'прочесть его”». Ибн ‘Аббас'],
    ['сказал:«О Аллах!»(‘Аиша', 'сказал: «О Аллах!» (‘Аиша'],
    ['пришла Умм Сулейм,жена', 'пришла Умм Сулейм, жена'],
    ['Посланник Аллаха ﷺ.‘Умар', 'Посланник Аллаха ﷺ. ‘Умар'],
  ])
    assert.equal(spaced(text), read);
  for (const text of [
    'несправедливо?“ И тогда',
    '(т.е. сура “ат-Тауба”)',
    '«Фатх аль-Бари» (9/70), 2:255, в 12:30',
    'И сказал он: «Нет!» — и ушёл…',
  ])
    assert.equal(spaced(text), text);
});
