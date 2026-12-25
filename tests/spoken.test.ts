import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FACTS } from '../services/ask/facts/index.ts';
import { languageOf } from '../services/ask/spoken.ts';

const LANGUAGES = ['ru', 'ky', 'en'] as const;

test("a question is answered in its own language, whatever the app's is", () => {
  for (const [question, language] of [
    ['можно ли есть конину', 'ru'],
    ['ат эти адалбы', 'ky'],
    ['куйоом ичет эмне кылам', 'ky'],
    ['намазды кеч окуса болобу', 'ky'],
    ['тиш дарылатса даарат сынабы', 'ky'],
    ['кыяматтын белгилери', 'ky'],
    ['дуа чтобы найти работу', 'ru'],
    ['may I pray sitting', 'en'],
  ] as const)
    for (const own of LANGUAGES) assert.equal(languageOf(question, own), language, question);
});

test('words said in every language leave the language of the app', () => {
  for (const question of ['намаз', 'аль фатиха', '2:255', 'ассаламу алейкум', ''])
    for (const own of LANGUAGES) assert.equal(languageOf(question, own), own, question);
});

test("a chip asks in the language it is written in: the app's own questions are told apart", () => {
  const wrong: string[] = [];
  for (const { q } of FACTS)
    q.forEach((question, i) => {
      for (const own of LANGUAGES)
        if (languageOf(question, own) !== LANGUAGES[i]) wrong.push(`${question} (${own})`);
    });
  assert.deepEqual(wrong, []);
});
