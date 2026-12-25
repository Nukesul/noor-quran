import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

import { BackButton } from '../../components/BackButton';
import { SafeArea } from '../../components/SafeArea';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { LESSONS, LETTERS, UNITS } from '../../services/course/content';
import { nextLesson } from '../../services/course/engine';
import { letterMap, unitProgress } from '../../services/course/letterMap';
import { centeredArabic, screenPadding, spacing, type, useColors } from '../../theme';
import { TaskCard, type HowLine } from '../learn/TaskCard';
import { useCourseProgress } from './courseStore';
import { lessonTitle } from './labels';
import { LetterMap } from './LetterMap';

const ARABIC = /[\u0600-\u06FF]/;

/** What a lesson is like, told before the first one. */
const HOW: readonly HowLine[] = [
  { icon: 'volume-2', text: 'course.how1' },
  { icon: 'edit-3', text: 'course.how2' },
  { icon: 'search', text: 'course.how3' },
];

/**
 * The course: the next lesson with one button, the letters one knows, and all
 * the lessons folded by unit. Any lesson can be opened again.
 */
export function CourseScreen({
  onOpenLesson,
  onBack,
}: {
  onOpenLesson: (id: string) => void;
  onBack: () => void;
}) {
  const { t, language, surahName } = useTranslation();
  const colors = useColors();
  const progress = useCourseProgress();
  const next = progress ? nextLesson(progress, LESSONS) : null;
  const name = (n: number) => surahName(SURAH_INDEX[n - 1]);
  const doneCount = progress?.done.length ?? 0;
  const empty = { done: [], weak: [] };
  const known = letterMap(
    progress ?? empty,
    LESSONS,
    LETTERS.map((letter) => letter.char),
  ).filter((cell) => cell.state === 'known').length;
  const units = unitProgress(progress ?? empty, LESSONS, UNITS.length);
  const [open, setOpen] = useState<number | null>(null);
  const title = next ? lessonTitle(next, language, name) : '';

  return (
    <SafeArea style={[styles.container, { backgroundColor: colors.background }]}>
      <BackButton onPress={onBack} accessibilityLabel={t('course.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[type.title, styles.title, { color: colors.textPrimary }]}>
          {t('learn.letters')}
        </Text>

        {next && (
          <TaskCard
            kicker={t(doneCount === 0 ? 'course.start' : 'course.next')}
            title={
              ARABIC.test(title) ? (
                <Text style={[styles.nextArabic, { color: colors.textPrimary }]}>
                  {title}
                  {'\u00a0'}
                </Text>
              ) : (
                title
              )
            }
            sub={`${UNITS[next.unit].title[language]}, ${t('course.minutes')}`}
            how={doneCount === 0 ? HOW : undefined}
            button={t('course.startLesson')}
            onPress={() => onOpenLesson(next.id)}
          />
        )}

        <Text style={[type.heading, styles.heading, { color: colors.textPrimary }]}>
          {t('course.lettersKnown', { n: known, total: LETTERS.length })}
        </Text>
        <Text style={[type.small, styles.under, { color: colors.textSecondary }]}>
          {t('course.tapLetter')}
        </Text>
        <LetterMap progress={progress} />

        <Text style={[type.heading, styles.heading, { color: colors.textPrimary }]}>
          {t('course.allLessons')}
        </Text>
        {UNITS.map((unit, unitIndex) => (
          <View key={unitIndex}>
            <Tap
              onPress={() => setOpen(open === unitIndex ? null : unitIndex)}
              accessibilityRole="button"
              accessibilityState={{ expanded: open === unitIndex }}
              radius={14}
              style={styles.unitHead}
            >
              <Text style={[styles.unitTitle, { color: colors.textPrimary }]}>
                {unitIndex + 1}. {unit.title[language]}
              </Text>
              <Text
                style={[
                  styles.unitCount,
                  {
                    color:
                      units[unitIndex].done === units[unitIndex].total
                        ? colors.accent
                        : colors.textSecondary,
                  },
                ]}
              >
                {units[unitIndex].done} / {units[unitIndex].total}
              </Text>
              <Feather
                name={open === unitIndex ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={colors.textSecondary}
              />
            </Tap>
            {LESSONS.filter((lesson) => open === unitIndex && lesson.unit === unitIndex).map(
              (lesson) => {
                const done = progress?.done.includes(lesson.id) ?? false;
                const isNext = next?.id === lesson.id;
                return (
                  <Tap
                    key={lesson.id}
                    onPress={() => onOpenLesson(lesson.id)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.row,
                      { borderColor: colors.divider },
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.dot,
                        { borderColor: done || isNext ? colors.accent : colors.divider },
                        done && { backgroundColor: colors.accent },
                      ]}
                    >
                      {done && <Feather name="check" size={12} color={colors.onAccent} />}
                    </View>
                    <Text
                      style={[
                        styles.rowText,
                        lesson.kind === 'letters' && styles.rowArabic,
                        { color: isNext || done ? colors.textPrimary : colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {lessonTitle(lesson, language, name)}
                    </Text>
                  </Tap>
                );
              },
            )}
          </View>
        ))}
      </ScrollView>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl * 2 },
  title: { marginTop: spacing.sm, marginBottom: spacing.md },
  heading: { marginTop: spacing.lg },
  under: { marginBottom: spacing.sm },
  // Read from the right, but it stands at the left like every title of a card. The
  // space after the last letter keeps the tail of و and ز inside the line.
  nextArabic: {
    ...centeredArabic(46),
    textAlign: 'left',
    writingDirection: 'rtl',
    marginLeft: -13,
  },
  unitHead: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 56,
  },
  unitTitle: { fontSize: 18, lineHeight: 25, flex: 1 },
  unitCount: { fontSize: 16, fontVariant: ['tabular-nums'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 56,
    paddingLeft: spacing.md,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, fontSize: 17 },
  rowArabic: { fontSize: 22, letterSpacing: 2 },
  pressed: { opacity: 0.7 },
});
