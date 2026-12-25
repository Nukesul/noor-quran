import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildStudyQueue, rangesOf, refFromId } from '../services/study/queue.ts';

const p = (dueDay: number) => ({ stage: 1, dueDay, lastRatedDay: dueDay - 3 });

test('ids of every kind turn into references', () => {
  assert.deepEqual(refFromId('113:2', []), {
    kind: 'ayahs',
    id: '113:2',
    surah: 113,
    from: 2,
    to: 2,
  });
  assert.deepEqual(refFromId('dua:2:201-201', []), {
    kind: 'ayahs',
    id: 'dua:2:201-201',
    surah: 2,
    from: 201,
    to: 201,
  });
  assert.deepEqual(refFromId('h:bukhari:80:6405', []), {
    kind: 'hadith',
    id: 'h:bukhari:80:6405',
    collection: 'bukhari',
    book: 80,
    number: 6405,
  });
  assert.deepEqual(refFromId('text:abc', ['abc']), { kind: 'text', id: 'text:abc', textId: 'abc' });
});

test('a deleted own text is dropped, not shown empty', () => {
  assert.equal(refFromId('text:gone', ['abc']), null);
});

test('due items of all kinds come first, oldest first, then the new ayahs', () => {
  const progress = {
    '1:1': p(99),
    'dua:2:201-201': p(97),
    'h:bukhari:80:6405': p(100),
    '1:2': p(105),
  };
  const ids = buildStudyQueue(
    progress,
    { kind: 'surah', surah: 1, versesCount: 7, newCount: 2 },
    100,
    [],
  );
  assert.deepEqual(ids, ['dua:2:201-201', '1:1', 'h:bukhari:80:6405', '1:3', '1:4']);
});

test('new ayahs start where asked', () => {
  const ids = buildStudyQueue(
    {},
    { kind: 'surah', surah: 2, versesCount: 286, newCount: 3, fromAyah: 255 },
    100,
    [],
  );
  assert.deepEqual(ids, ['2:255', '2:256', '2:257']);
});

test('one item request adds the item once, after what is due', () => {
  const progress = { 'h:bukhari:80:6405': p(100), '1:1': p(98) };
  assert.deepEqual(buildStudyQueue(progress, { kind: 'item', id: 'h:bukhari:80:6405' }, 100, []), [
    '1:1',
    'h:bukhari:80:6405',
  ]);
});

test('"review everything" is all that is due, of every kind, and nothing new', () => {
  const progress = {
    '1:1': { dueDay: 99, stage: 0 },
    '2:255': { dueDay: 98, stage: 4 },
    'text:abc': { dueDay: 100, stage: 2 },
    '1:2': { dueDay: 101, stage: 0 },
  };
  const review = (scope: 'all' | 'recent' | 'old') =>
    buildStudyQueue(progress, { kind: 'review', scope }, 100, ['abc']);
  assert.deepEqual(review('all'), ['2:255', '1:1', 'text:abc']);
  // Recent and old split the same list: nothing is lost between them.
  assert.deepEqual([...review('recent'), ...review('old')].sort(), review('all').sort());
});

test('"learn new" starts where asked, skips what is learned and brings no reviews', () => {
  const progress = { '1:1': p(90), '2:256': p(200) };
  const fresh = (fromAyah: number | undefined, newCount: number) =>
    buildStudyQueue(
      progress,
      { kind: 'new', surah: 2, versesCount: 286, newCount, fromAyah },
      100,
      [],
    );
  assert.deepEqual(fresh(255, 2), ['2:255', '2:257']);
  assert.deepEqual(fresh(undefined, 2), ['2:1', '2:2']);
  // The surah ends: fewer than asked, never an ayah that does not exist.
  assert.deepEqual(fresh(285, 5), ['2:285', '2:286']);
});

test('ayahs learned together are named together, anything else has no such name', () => {
  assert.deepEqual(rangesOf(['1:3', '1:2']), [{ surah: 1, from: 2, to: 3 }]);
  assert.deepEqual(rangesOf(['1:1', '1:3', 'dua:2:201-201']), [
    { surah: 1, from: 1, to: 1 },
    { surah: 1, from: 3, to: 3 },
    { surah: 2, from: 201, to: 201 },
  ]);
  assert.equal(rangesOf(['1:1', 'text:abc']), null);
});
