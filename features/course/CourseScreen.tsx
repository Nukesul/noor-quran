import Feather from '@expo/vector-icons/Feather';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { LESSONS, LETTERS, UNITS } from '../../services/course/content';
import { nextLesson } from '../../services/course/engine';
import { letterMap, unitProgress } from '../../services/course/letterMap';
import { centeredArabic, SERIF_FONT, screenPadding, spacing, useColors } from '../../theme';
import { useCourseProgress } from './courseStore';
import { lessonTitle } from './labels';
import { LetterMap } from './LetterMap';

/**
 * The course map: units top to bottom, the next lesson standing out. Any
 * finished lesson can be opened again.
 */
const ARABIC = /[\u0600-\u06FF]/;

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

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <BackButton onPress={onBack} accessibilityLabel={t('course.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('course.title')}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t('course.lettersKnown', { n: known, total: LETTERS.length })}
        </Text>

        <LetterMap progress={progress} />

        {next && (
          <Tap
            onPress={() => onOpenLesson(next.id)}
            accessibilityRole="button"
            radius={20}
            style={styles.nextCard}
          >
            {/* Its own line, so it never folds beside the letters. */}
            <Text style={[styles.nextLabel, { color: colors.textSecondary }]}>
              {doneCount === 0 ? t('course.start') : t('course.next')}
            </Text>
            <View style={styles.nextRow}>
              <Text style={[styles.nextUnit, { color: colors.textPrimary }]}>
                {UNITS[next.unit].title[language]}
              </Text>
              <Text
                style={[
                  styles.nextTitle,
                  ARABIC.test(lessonTitle(next, language, name)) && styles.nextArabic,
                  { color: colors.textPrimary },
                ]}
                numberOfLines={2}
              >
                {lessonTitle(next, language, name)}
              </Text>
            </View>
            <View style={[styles.go, { backgroundColor: colors.accent }]}>
              <Feather name="play" size={17} color={colors.onAccent} />
              <Text style={[styles.goText, { color: colors.onAccent }]}>
                {t('course.startLesson')}
              </Text>
            </View>
          </Tap>
        )}

        {UNITS.map((unit, unitIndex) => (
          <View key={unitIndex} style={styles.unit}>
            <View style={styles.unitHead}>
              <Text style={[styles.unitTitle, { color: colors.textSecondary }]}>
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
            </View>
            {LESSONS.filter((lesson) => lesson.unit === unitIndex).map((lesson) => {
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
            })}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl * 2 },
  title: { fontFamily: SERIF_FONT, fontSize: 32, marginTop: spacing.sm },
  subtitle: { fontSize: 15, marginTop: 4, marginBottom: spacing.lg },
  nextCard: { marginVertical: spacing.xl, rowGap: spacing.sm },
  nextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.md,
    marginBottom: spacing.sm,
  },
  nextLabel: { fontSize: 15 },
  nextTitle: { fontFamily: SERIF_FONT, fontSize: 20, flexShrink: 1, textAlign: 'right' },
  nextArabic: { ...centeredArabic(30), writingDirection: 'rtl' },
  nextUnit: { fontSize: 20, lineHeight: 26, fontWeight: '600', flexShrink: 1 },
  goText: { fontSize: 17, fontWeight: '600' },
  go: {
    flexDirection: 'row',
    columnGap: spacing.sm,
    minHeight: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unit: { marginTop: spacing.lg },
  unitHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.xs,
  },
  unitTitle: { fontSize: 17, lineHeight: 24, fontWeight: '600', flex: 1 },
  unitCount: { fontSize: 15, fontVariant: ['tabular-nums'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 52,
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
