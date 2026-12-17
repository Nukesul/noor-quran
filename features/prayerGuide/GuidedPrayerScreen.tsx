import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import type { HadithCollection } from '../../constants/hadithCollections';
import { STEP_HOW_WOMEN, STEP_TEXT } from '../../constants/prayerGuide/content';
import { useTranslation } from '../../locales';
import { prayerSteps, type PrayerKind } from '../../services/prayerGuide/steps';
import { SERIF_FONT, screenPadding, spacing, useColors } from '../../theme';
import { useClip } from '../course/useClip';
import { PoseFigure } from './PoseFigure';
import { SayBlock } from './SayBlock';

/**
 * Praying along: one step of the prayer at a time — the position, what to
 * do, what to say — with the rakat count kept for you.
 */
export function GuidedPrayerScreen({
  title,
  kind,
  rakats,
  women = false,
  onBack,
  onOpenHadith,
  onOpenReader,
}: {
  title: string;
  kind: PrayerKind;
  rakats: number;
  women?: boolean;
  onBack: () => void;
  onOpenHadith: (collection: HadithCollection['id'], book: number, number: number) => void;
  onOpenReader: (surah: number, ayah: number) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const steps = useMemo(() => prayerSteps(rakats, kind), [rakats, kind]);
  const [index, setIndex] = useState(0);
  const clip = useClip();
  const step = steps[index];
  const { stop } = clip;

  // A new step starts quiet.
  useEffect(() => stop, [index, stop]);

  const textId = step.id === 'qiyam' && step.rakat > 1 ? 'qiyamNext' : step.id;
  const text = STEP_TEXT[textId];
  const how = (women && STEP_HOW_WOMEN[textId]) || text.how;
  const last = index === steps.length - 1;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <BackButton onPress={onBack} accessibilityLabel={t('guide.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.kicker, { color: colors.textSecondary }]}>{title}</Text>
        <View style={styles.rakatRow}>
          <Text style={[styles.rakat, { color: colors.textPrimary }]}>
            {t('guide.rakatOf', { n: step.rakat, total: rakats })}
          </Text>
          <Text style={[styles.count, { color: colors.textSecondary }]}>
            {index + 1} / {steps.length}
          </Text>
        </View>
        <View style={styles.dots}>
          {Array.from({ length: rakats }, (_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i < step.rakat ? colors.accent : colors.divider },
              ]}
            />
          ))}
        </View>

        <View style={[styles.stage, { backgroundColor: colors.surface }]}>
          <PoseFigure pose={step.pose} height={190} women={women} />
        </View>

        <Text style={[styles.title, { color: colors.textPrimary }]}>{text.title[language]}</Text>
        <Text style={[styles.how, { color: colors.textPrimary }]}>{how[language]}</Text>

        <View style={styles.says}>
          {step.say.map((say) => (
            <SayBlock
              key={say}
              say={say}
              times={step.times}
              clip={clip}
              onOpenHadith={onOpenHadith}
              onOpenReader={onOpenReader}
            />
          ))}
        </View>
      </ScrollView>

      <View
        style={[styles.bar, { borderColor: colors.divider, backgroundColor: colors.background }]}
      >
        <Pressable
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          accessibilityRole="button"
          accessibilityLabel={t('guide.prev')}
          style={({ pressed }) => [
            styles.prev,
            { borderColor: colors.divider, opacity: index === 0 ? 0.35 : 1 },
            pressed && styles.pressed,
          ]}
        >
          <Feather name="arrow-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <Pressable
          onPress={() => (last ? onBack() : setIndex((i) => i + 1))}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.next,
            { backgroundColor: colors.textPrimary },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.nextText, { color: colors.background }]}>
            {last ? t('guide.done') : t('guide.next')}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl * 2, rowGap: spacing.sm },
  kicker: { fontSize: 14, marginTop: spacing.xs },
  rakatRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  rakat: { fontFamily: SERIF_FONT, fontSize: 26 },
  count: { fontSize: 14, fontVariant: ['tabular-nums'] },
  dots: { flexDirection: 'row', columnGap: 6 },
  dot: { flex: 1, height: 5, borderRadius: 3 },
  stage: {
    borderRadius: 22,
    alignItems: 'center',
    paddingVertical: spacing.md,
    marginTop: spacing.xs,
  },
  title: { fontFamily: SERIF_FONT, fontSize: 24, marginTop: spacing.sm },
  how: { fontSize: 16, lineHeight: 23 },
  says: { rowGap: spacing.md, marginTop: spacing.sm },
  bar: {
    flexDirection: 'row',
    columnGap: spacing.sm,
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  prev: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  next: { flex: 1, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  nextText: { fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
