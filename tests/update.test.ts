import assert from 'node:assert/strict';
import { test } from 'node:test';

import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';

import {
  APK_URL,
  newerRelease,
  ownBuild,
  parseRelease,
  versionName,
} from '../services/update/update.ts';

const newerBuild = (own: number | null, remote: unknown) =>
  newerRelease(own, remote)?.build ?? null;

test('a newer build on the server is offered', () => {
  assert.equal(newerBuild(41, { build: 42, sha: 'abc1234' }), 42);
});

test('the same or an older build is not offered', () => {
  assert.equal(newerBuild(42, { build: 42, sha: 'abc1234' }), null);
  assert.equal(newerBuild(43, { build: 42, sha: 'abc1234' }), null);
});

test('a build that does not know its own number never nags', () => {
  assert.equal(newerBuild(null, { build: 42, sha: 'abc1234' }), null);
});

test('anything else from the server is ignored', () => {
  assert.equal(newerBuild(41, null), null);
  assert.equal(newerBuild(41, { build: '42' }), null);
  assert.equal(newerBuild(41, 'oops'), null);
});

test('the build number baked in at build time is read, a missing one is null', () => {
  assert.equal(ownBuild('57'), 57);
  assert.equal(ownBuild(undefined), null);
  assert.equal(ownBuild('dev'), null);
});

test('the version.json of older builds is still understood', () => {
  assert.deepEqual(parseRelease({ build: 65, sha: '8043c37' }), {
    build: 65,
    version: '65',
    url: APK_URL,
    size: null,
    notes: {},
  });
});

test('an APK is downloaded only from this project’s releases', () => {
  const url = (value: string) => parseRelease({ build: 66, url: value })?.url;
  const own = 'https://github.com/Nukesul/noor-quran/releases/download/v1.0.66/NoorQuran.apk';
  assert.equal(url(own), own);
  for (const other of [
    'http://github.com/Nukesul/noor-quran/releases/download/v1.0.66/NoorQuran.apk',
    'https://github.com.example.org/Nukesul/noor-quran/releases/download/x.apk',
    'https://github.com/Nukesul/noor-quran/releases/download/../../../other/x.apk',
  ]) {
    assert.equal(url(other), APK_URL, other);
  }
});

test('what CI writes is what the app reads', () => {
  const url = 'https://github.com/Nukesul/noor-quran/releases/download/v1.0.66/NoorQuran.apk';
  // Any file stands in for the APK: only its size matters.
  const file = 'package.json';
  const written = execFileSync('node', [
    'scripts/release/version-json.mjs',
    '66',
    'abc1234',
    file,
    url,
    '1.0.66',
  ]).toString();
  const release = newerRelease(65, JSON.parse(written));
  assert.equal(release?.version, '1.0.66');
  assert.equal(release?.url, url);
  assert.equal(release?.size, statSync(file).size);
  assert.deepEqual(release?.notes, JSON.parse(readFileSync('release-notes.json', 'utf8')));
});

test('what is new is told in every language of the app, briefly', () => {
  const notes = JSON.parse(readFileSync('release-notes.json', 'utf8')) as Record<string, string[]>;
  assert.deepEqual(Object.keys(notes).sort(), ['en', 'ky', 'ru']);
  for (const lines of Object.values(notes)) {
    assert.equal(lines.length, notes.ru.length);
    assert.ok(lines.length >= 1 && lines.length <= 6);
    assert.ok(lines.every((line) => line.trim() && line.length <= 90));
  }
});

test('the phone and the app show the same version, and a newer one has a higher code', () => {
  const configure = createRequire(import.meta.url)('../app.config.js') as (input: object) => {
    version: string;
    android: { versionCode?: number; package: string };
  };
  const config = { version: '1.0.0', android: { package: 'x' } };
  const before = process.env.EXPO_PUBLIC_BUILD_NUMBER;
  process.env.EXPO_PUBLIC_BUILD_NUMBER = '66';
  const built = configure({ config });
  process.env.EXPO_PUBLIC_BUILD_NUMBER = '';
  assert.deepEqual(configure({ config }), config);
  if (before !== undefined) process.env.EXPO_PUBLIC_BUILD_NUMBER = before;
  assert.equal(built.version, versionName('1.0.0', 66));
  assert.deepEqual(built.android, { package: 'x', versionCode: 66 });
});
