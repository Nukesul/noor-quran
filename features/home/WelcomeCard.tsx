import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

import { useTranslation } from '../../locales';
import { SERIF_FONT, spacing, useColors } from '../../theme';
import { useCourseProgress } from '../course/courseStore';
import { useOnboardingVisible } from '../onboarding/onboardingStore';

const KEY = 'noorquran.welcome.v1';
type Answer = 'beginner' | 'slow' | 'reader';

/**
 * The first question, once: can you read Arabic? Someone starting from zero
 * is sent to the reading course, not left facing a page of Quran script.
 * Not shown to someone who has already started the course.
 */
export function WelcomeCard({ onStartCourse }: { onStartCourse: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const course = useCourseProgress();
  const [answered, setAnswered] = useState<boolean | null>(null);
  const introShowing = useOnboardingVisible();

  // Read again when the introduction closes: it may have asked the same question.
  useEffect(() => {
    if (introShowing !== false) return;
    AsyncStorage.getItem(KEY)
      .then((value) => setAnswered(value !== null))
      .catch(() => setAnswered(true));
  }, [introShowing]);

  if (introShowing !== false || answered !== false || !course || course.done.length > 0)
    return null;

  const answer = (value: Answer) => {
    setAnswered(true);
    void AsyncStorage.setItem(KEY, value).catch(() => undefined);
    if (value !== 'reader') onStartCourse();
  };

  const options: { value: Answer; label: string }[] = [
    { value: 'beginner', label: t('welcome.beginner') },
    { value: 'slow', label: t('welcome.slow') },
    { value: 'reader', label: t('welcome.reader') },
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{t('welcome.title')}</Text>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('welcome.hint')}</Text>
      {options.map((option, index) => (
        <Tap
          key={option.value}
          onPress={() => answer(option.value)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.option,
            index === 0
              ? { backgroundColor: colors.accent }
              : { borderColor: colors.divider, borderWidth: 1, backgroundColor: colors.background },
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.optionText,
              { color: index === 0 ? colors.onAccent : colors.textPrimary },
            ]}
          >
            {option.label}
          </Text>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: spacing.lg, rowGap: spacing.sm, marginBottom: spacing.md },
  title: { fontFamily: SERIF_FONT, fontSize: 32 },
  hint: { fontSize: 15, lineHeight: 21, marginBottom: spacing.xs },
  option: {
    minHeight: 52,
    borderRadius: 26,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  optionText: { fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
