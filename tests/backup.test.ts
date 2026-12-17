import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backupFileName, isUserData, makeBackup, readBackup } from '../services/backup/backup.ts';

test('progress and settings are user data; downloaded caches are not', () => {
  assert.equal(isUserData('noorquran.hifz.v1'), true);
  assert.equal(isUserData('noorquran.readingPosition.v1'), true);
  assert.equal(isUserData('noorquran.surahCache.v1:2'), false);
  assert.equal(isUserData('noorquran.surahCache.v1.index'), false);
  assert.equal(isUserData('noorquran.hadith.v1:bukhari:1'), false);
  assert.equal(isUserData('noorquran.timing.alafasy.v1:1'), false);
  assert.equal(isUserData('noorquran.translit.v1:1'), false);
  assert.equal(isUserData('someone.else'), false);
});

test('settings kept under the older key styles are user data too', () => {
  assert.equal(isUserData('noor-quran:language'), true);
  assert.equal(isUserData('noor-quran:translation'), true);
  assert.equal(isUserData('noor-quran:reader-settings:v1'), true);
  assert.equal(isUserData('@noorquran/theme'), true);
});

test('a backup round-trips the user data and drops the rest', () => {
  const text = makeBackup(
    [
      ['noorquran.hifz.v1', '{"1:1":{"stage":1}}'],
      ['noorquran.course.v1', '{"done":[],"weak":[]}'],
      ['noorquran.surahCache.v1:1', 'big'],
      ['noorquran.empty', null],
    ],
    new Date('2026-12-15T03:00:00Z'),
  );
  const read = readBackup(text);
  assert.ok('entries' in read);
  assert.deepEqual(read.entries, [
    ['noorquran.hifz.v1', '{"1:1":{"stage":1}}'],
    ['noorquran.course.v1', '{"done":[],"weak":[]}'],
  ]);
  assert.equal(read.savedAt, '2026-12-15T03:00:00.000Z');
});

test('a file that is not a Noor Quran backup is refused', () => {
  assert.deepEqual(readBackup('not json'), { error: 'notBackup' });
  assert.deepEqual(readBackup('{"app":"other","version":1,"data":{}}'), { error: 'notBackup' });
  assert.deepEqual(readBackup('{"app":"noor-quran","version":99,"data":{}}'), {
    error: 'newerVersion',
  });
});

test('foreign keys and non-string values inside a backup are ignored', () => {
  const text = JSON.stringify({
    app: 'noor-quran',
    version: 1,
    savedAt: 'x',
    data: { 'noorquran.hifz.v1': '{}', 'evil.key': 'x', 'noorquran.course.v1': 5 },
  });
  const read = readBackup(text);
  assert.ok('entries' in read);
  assert.deepEqual(read.entries, [['noorquran.hifz.v1', '{}']]);
});

test('the file name carries the local date', () => {
  assert.equal(backupFileName(new Date(2026, 11, 5)), 'noor-quran-backup-2026-12-05.json');
});
