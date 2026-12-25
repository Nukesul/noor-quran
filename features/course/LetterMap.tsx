import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';

import { useTranslation } from '../../locales';
import { LESSONS, LETTERS } from '../../services/course/content';
import type { Progress } from '../../services/course/engine';
import { wordsWithLetter } from '../../services/course/engine';
import { letterMap, type LetterCell } from '../../services/course/letterMap';
import { centeredArabic, spacing, type, useColors, SERIF_SEMI } from '../../theme';
import { COURSE_DATA, courseAyah } from './courseData';
import { useClip, wordsClip } from './useClip';

/** Missed and not yet answered right since. */
const WEAK = '#E8B04A';
const PER_ROW = 7;

/**
 * The 28 letters as the learner stands with them. Known letters are ink,
 * the next lesson's are outlined, the rest wait in pale. Tapping a letter
 * names it and plays a word of the Quran that starts with it.
 */
export function LetterMap({ progress }: { progress: Progress | null }) {
  const { t, language } = useTranslation();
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
    <View style={styles.card}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((cell) => {
            const active = cell.char === picked;
            return (
              <Tap
                key={cell.char}
                onPress={() => pick(cell.char)}
                accessibilityRole="button"
                accessibilityLabel={[
                  LETTERS.find((l) => l.char === cell.char)?.name[language],
                  cell.weak && t('course.dotMeans'),
                ]
                  .filter(Boolean)
                  .join(', ')}
                style={({ pressed }) => [
                  styles.cell,
                  cell.state === 'next' && { backgroundColor: colors.accentSoft },
                  active && { backgroundColor: colors.accentSoft },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    centeredArabic(24, 'letter', cell.char),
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
              </Tap>
            );
          })}
        </View>
      ))}

      {cells.some((cell) => cell.weak) && (
        <View style={styles.legend} importantForAccessibility="no-hide-descendants">
          <View style={[styles.legendDot, { backgroundColor: WEAK }]} />
          <Text style={[type.small, { color: colors.textSecondary }]}>{t('course.dotMeans')}</Text>
        </View>
      )}

      {info && (
        <View style={[styles.caption, { borderColor: colors.divider }]}>
          <View style={styles.captionText}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>{info.name[language]}</Text>
            <Text style={[styles.sound, { color: colors.textSecondary }]}>
              {info.sound[language]}
            </Text>
          </View>
          {example && (
            <Tap
              onPress={() => pick(info.char)}
              accessibilityRole="button"
              style={({ pressed }) => pressed && styles.pressed}
            >
              <ArabicText inline style={[styles.word, { color: colors.textPrimary }]}>
                {example.word}
              </ArabicText>
            </Tap>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { rowGap: 6 },
  // Arabic runs right to left: the alphabet starts at the right.
  row: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
  cell: {
    width: 46,
    height: 50,
    overflow: 'hidden',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Amiri's baseline sits low in its own line: centredArabic puts the glyph,
  // not the line, in the middle of the cell.
  faint: { opacity: 0.6 },
  weak: { position: 'absolute', top: 6, right: 6, width: 7, height: 7, borderRadius: 4 },
  legend: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm, marginTop: 4 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
  },
  captionText: { flex: 1, rowGap: 2 },
  name: { fontFamily: SERIF_SEMI, fontSize: 17 },
  sound: { fontSize: 15, lineHeight: 20 },
  word: centeredArabic(28, 'word'),
  pressed: { opacity: 0.6 },
});
