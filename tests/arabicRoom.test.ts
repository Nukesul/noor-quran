import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { ARABIC_SIZES, BOOK_ARABIC_SIZES } from '../theme/reading.ts';
import { arabicRoom } from '../theme/typography.ts';

/** Amiri Quran's own line, and the farthest marks in the Quran text (em, measured). */
const ASCENT = 1.815;
const DESCENT = 0.634;
const DEEPEST = 0.95; // عَظِيمٌۭ
const HIGHEST = 1.82; // ۗ
const WIDEST = 0.234; // أَلِيمٌۢ

/** What Android leaves of the first line's top and the last line's bottom. */
const visible = (fontSize: number, lineHeight: number) => {
  const half = (lineHeight - (ASCENT + DESCENT) * fontSize) / 2;
  return { above: ASCENT * fontSize + half, below: DESCENT * fontSize + half };
};

test('no mark of the Quran text is cut, at any reading size and phone font size', () => {
  for (const { fontSize, lineHeight } of [...ARABIC_SIZES, ...BOOK_ARABIC_SIZES]) {
    for (const scale of [0.85, 1, 1.3, 2]) {
      const size = fontSize * scale;
      const line = lineHeight * scale;
      const room = arabicRoom(size, line);
      const box = visible(size, line);
      assert.ok(box.below + room.bottom >= DEEPEST * size, `below, ${size}`);
      assert.ok(box.above + room.top >= HIGHEST * size, `above, ${size}`);
      assert.ok(room.side >= WIDEST * size, `beside, ${size}`);
      assert.ok(room.rare >= 0 && room.rare <= room.bottom);
    }
  }
});

test('a line tall enough by itself gets room only at the sides', () => {
  assert.deepEqual(arabicRoom(20, 80), { top: 0, bottom: 0, side: 5, rare: 0 });
});

test('no Arabic text is held to two lines or more: its last marks would be cut', () => {
  for (const name of readdirSync('features', { recursive: true, encoding: 'utf8' })) {
    if (!name.endsWith('.tsx')) continue;
    const source = readFileSync(join('features', name), 'utf8');
    for (const [tag] of source.matchAll(/<ArabicText\b[^<]*?>\s/g)) {
      assert.doesNotMatch(tag, /numberOfLines=\{(?!1\})(?!long \? undefined : 1\})/, name);
    }
  }
});

test('Arabic is drawn only through ArabicText', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? files(join(dir, entry.name))
        : entry.name.endsWith('.tsx')
          ? [join(dir, entry.name)]
          : [],
    );
  let checked = 0;
  for (const file of files('features')) {
    const source = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    // Styles set in the Arabic face, by name.
    for (const [, name, body] of source.matchAll(
      /^ {2}(\w+): (\{[^\n]*\},|\{\n[\s\S]*?\n {2}\},|centeredArabic\([^\n]*)$/gm,
    )) {
      if (!/ARABIC_FONT|typography\.(arabic|bismillah)\b|centeredArabic\(.*'word'/.test(body))
        continue;
      checked += 1;
      const plain = new RegExp(`<Text\\b[^<]*?\\bstyles\\.${name}\\b`);
      assert.doesNotMatch(source, plain, `${file}: styles.${name} on a plain Text`);
    }
  }
  // The search itself must keep finding them.
  assert.ok(checked >= 25, `only ${checked} Arabic styles found`);
});
