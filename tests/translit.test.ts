import assert from 'node:assert/strict';
import { test } from 'node:test';

import { displayTranslit } from '../services/quran/translitDisplay.ts';

test('Tanzil writes ʿayn as AA; the screen shows ʿ', () => {
  assert.equal(
    displayTranslit('Alhamdu lillahi rabbi alAAalameena'),
    'Alhamdu lillahi rabbi alʿalameena',
  );
  assert.equal(displayTranslit('AAalayhim'), 'ʿalayhim');
});

test('everything else is left as published', () => {
  assert.equal(displayTranslit('Qul huwa Allahu ahadun'), 'Qul huwa Allahu ahadun');
});
