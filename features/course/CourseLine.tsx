import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { LESSONS } from '../../services/course/content';
import { nextLesson } from '../../services/course/engine';
import { spacing, useColors } from '../../theme';
import { useCourseProgress } from './courseStore';
import { lessonTitle } from './labels';

/** One quiet line into the reading course, with the next lesson. */
export function CourseLine({ onOpen }: { onOpen: () => void }) {
  const { t, language, surahName } = useTranslation();
  const colors = useColors();
  const progress = useCourseProgress();
  const next = progress ? nextLesson(progress, LESSONS) : null;
  const meta = next
    ? lessonTitle(next, language, (n) => surahName(SURAH_INDEX[n - 1]))
    : t('course.allDone');

  return (
    <Tap
      onPress={onOpen}
      android_ripple={null}
      accessibilityRole="button"
      accessibilityLabel={`${t('course.title')}: ${meta}`}
      style={({ pressed }) => [styles.line, pressed && styles.pressed]}
    >
      <View style={[styles.icon, { backgroundColor: colors.surface }]}>
        <Feather name="book-open" size={18} color={colors.accent} />
      </View>
      <Text style={[styles.text, { color: colors.textSecondary }]} numberOfLines={2}>
        <Text style={{ color: colors.textPrimary }}>{t('course.title')}</Text>
        {'  ·  '}
        {meta}
      </Text>
      <Feather name="chevron-right" size={18} color={colors.textSecondary} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    // Same geometry as the Today line above it, so the two icons stand in one column.
    minHeight: 56,
    paddingHorizontal: spacing.sm,
  },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, fontSize: 17, lineHeight: 23 },
  pressed: { opacity: 0.6 },
});
