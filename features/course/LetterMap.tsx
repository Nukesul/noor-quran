import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '../../locales';
import { LESSONS, LETTERS } from '../../services/course/content';
import type { Progress } from '../../services/course/engine';
import { wordsWithLetter } from '../../services/course/engine';
import { letterMap, type LetterCell } from '../../services/course/letterMap';
import { ARABIC_FONT, spacing, useColors, SERIF_SEMI } from '../../theme';
import { COURSE_DATA, courseAyah } from './courseData';
import { useClip, wordsClip } from './useClip';

/** Missed and not yet answered right since. */
const WEAK = '#D98A3D';
const PER_ROW = 7;

/**
 * The 28 letters as the learner stands with them. Known letters are ink,
 * the next lesson's are outlined, the rest wait in pale. Tapping a letter
 * names it and plays a word of the Quran that starts with it.
 */
export function LetterMap({ progress }: { progress: Progress | null }) {
  const { language } = useTranslation();
  const colors = useColors();
  const clip = useClip();
  const [picked, setPicked] = useState<string | null>(null);

  const cells = useMemo(
    () =>
      letterMap(
        progress ?? { done: [], weak: [] },
        LESSONS,
        LETTERS.map((letter) => letter.char),
      ),
    [progress],
  );
  const rows: LetterCell[][] = [];
  for (let i = 0; i < cells.length; i += PER_ROW) rows.push(cells.slice(i, i + PER_ROW));

  const info = picked ? LETTERS.find((letter) => letter.char === picked) : undefined;
  const example = useMemo(
    () => (picked ? wordsWithLetter(COURSE_DATA, picked, { first: true })[0] : undefined),
    [picked],
  );

  const { stop } = clip;
  useEffect(() => stop, [stop]);

  const pick = (char: string) => {
    setPicked(char);
    const word = wordsWithLetter(COURSE_DATA, char, { first: true })[0];
    const ayah = word && courseAyah(word.surah, word.ayah);
    if (word && ayah) clip.play(wordsClip(ayah, word.index));
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((cell) => {
            const active = cell.char === picked;
            return (
              <Pressable
                key={cell.char}
                onPress={() => pick(cell.char)}
                accessibilityRole="button"
                accessibilityLabel={LETTERS.find((l) => l.char === cell.char)?.name[language]}
                style={({ pressed }) => [
                  styles.cell,
                  cell.state === 'known' && { backgroundColor: colors.background },
                  cell.state === 'next' && { borderColor: colors.accent, borderWidth: 1.5 },
                  active && { backgroundColor: colors.accentSoft },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.letter,
                    {
                      color:
                        cell.state === 'new'
                          ? colors.textSecondary
                          : cell.state === 'next'
                            ? colors.accent
                            : colors.textPrimary,
                    },
                    cell.state === 'new' && styles.faint,
                  ]}
                >
                  {cell.char}
                </Text>
                {cell.weak && <View style={[styles.weak, { backgroundColor: WEAK }]} />}
              </Pressable>
            );
          })}
        </View>
      ))}

      {info && (
        <View style={[styles.caption, { borderColor: colors.divider }]}>
          <View style={styles.captionText}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>{info.name[language]}</Text>
            <Text style={[styles.sound, { color: colors.textSecondary }]}>
              {info.sound[language]}
            </Text>
          </View>
          {example && (
            <Pressable
              onPress={() => pick(info.char)}
              accessibilityRole="button"
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Text style={[styles.word, { color: colors.textPrimary }]}>{example.word}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: spacing.md, rowGap: 6 },
  // Arabic runs right to left: the alphabet starts at the right.
  row: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
  cell: {
    width: 40,
    height: 50,
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // No fixed line height: on Android a line shorter than Amiri's own pushes the
  // letter to the bottom of its cell. The cell centres the natural line instead.
  letter: {
    fontFamily: ARABIC_FONT,
    fontSize: 24,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  faint: { opacity: 0.4 },
  weak: { position: 'absolute', top: 5, left: 5, width: 7, height: 7, borderRadius: 4 },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
  },
  captionText: { flex: 1, rowGap: 2 },
  name: { fontFamily: SERIF_SEMI, fontSize: 18 },
  sound: { fontSize: 14, lineHeight: 19 },
  word: { fontFamily: ARABIC_FONT, fontSize: 28, lineHeight: 54 },
  pressed: { opacity: 0.6 },
});
