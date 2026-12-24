import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CITIES, COUNTRIES } from '../constants/cities.ts';
import { matchCities } from '../services/prayer/cityMatch.ts';
import { foreignClock } from '../services/prayer/foreignClock.ts';

const first = (query: string) => matchCities(query, CITIES)[0]?.[1];

test('a city is found however it is spelled', () => {
  for (const [query, city] of [
    ['Бишкек', 'Bishkek'],
    ['ош', 'Osh'],
    ['Жалал-Абад', 'Jalal-Abad'],
    ['Джалал Абад', 'Jalal-Abad'],
    ['Өзгөн', 'Uzgen'],
    ['узген', 'Uzgen'],
    ['маебаси', 'Maebashi'],
    ['Маэбаси', 'Maebashi'],
    ['前橋', 'Maebashi'],
    ['tokyo', 'Tokyo'],
    ['Мекке', 'Mecca'],
    ['Йокогама', 'Yokohama'],
    ['моск', 'Moscow'],
  ]) {
    assert.equal(first(query), city, query);
  }
});

test('one letter or nonsense finds nothing', () => {
  for (const query of ['', 'о', 'ъъъ', 'zzzz']) assert.equal(first(query), undefined, query);
});

test('every city has a country and a place on earth, and none is there twice', () => {
  for (const [country, name, , , latitude, longitude] of CITIES) {
    assert.ok(COUNTRIES[country], name);
    assert.ok(Math.abs(latitude) < 70 && Math.abs(longitude) <= 180, name);
    if (country === 'KG') {
      assert.ok(latitude > 39 && latitude < 43.3 && longitude > 69 && longitude < 80.3, name);
    }
  }
  assert.equal(new Set(CITIES.map((city) => city[1])).size, CITIES.length);
});

test('a phone on another clock than the city is noticed, honest noons are not', () => {
  const at = (hour: number, minute: number) => foreignClock(new Date(2026, 11, 25, hour, minute));
  // Kashgar, Moscow, Nemuro; then Bishkek seen from Japan and Sapporo from London.
  assert.deepEqual([at(15, 10), at(12, 30), at(11, 2)], [false, false, false]);
  assert.deepEqual([at(15, 50), at(2, 35)], [true, true]);
});
