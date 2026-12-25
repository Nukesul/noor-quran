import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '../../components/BackButton';
import { Rise, Tap } from '../../components/motion';
import { SafeArea } from '../../components/SafeArea';
import type { HadithCollection } from '../../constants/hadithCollections';
import { STEP_HOW_WOMEN, STEP_TEXT } from '../../constants/prayerGuide/content';
import { useTranslation } from '../../locales';
import { prayerSteps, type PrayerKind } from '../../services/prayerGuide/steps';
import { SERIF_FONT, screenPadding, spacing, type, useColors } from '../../theme';
import { useClip } from '../course/useClip';
import { PoseFigure } from './PoseFigure';
import { SayBlock } from './SayBlock';

/**
 * Praying along: one step of the prayer at a time — the position, what to do
 * and what to say — with the rakat count kept for you.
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
  const speaks = step.say.length > 0;

  return (
    <SafeArea style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <BackButton onPress={onBack} accessibilityLabel={t('guide.back')} />
        <Text
          style={[type.body, styles.what, { color: colors.textPrimary }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {title}
        </Text>
        <Text
          style={[type.body, styles.count, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={1.3}
        >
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
      <Text style={[type.body, styles.rakat, { color: colors.textSecondary }]}>
        {t('guide.rakatOf', { n: step.rakat, total: rakats })}
      </Text>

      {/* Each step begins at its top, wherever the one before was scrolled to. */}
      <ScrollView
        key={index}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Rise distance={8}>
          {/* Smaller when there is something to say: the words matter more, and stay in sight. */}
          <View style={[styles.stage, { backgroundColor: colors.surface }]}>
            <PoseFigure pose={step.pose} height={speaks ? 120 : 190} women={women} />
          </View>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
          >
            {text.title[language]}
          </Text>
          <View style={styles.how}>
            {how[language].map((line) => (
              <View key={line} style={styles.line}>
                <View style={[styles.bullet, { backgroundColor: colors.accent }]} />
                <Text style={[styles.lineText, { color: colors.textPrimary }]}>{line}</Text>
              </View>
            ))}
          </View>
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
        </Rise>
      </ScrollView>

      <View style={styles.bar}>
        <Tap
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          accessibilityRole="button"
          accessibilityLabel={t('guide.prev')}
          radius={20}
          style={[styles.prev, { backgroundColor: colors.surface }, index === 0 && styles.off]}
        >
          <Feather name="arrow-left" size={24} color={colors.textPrimary} />
        </Tap>
        <Tap
          onPress={() => (last ? onBack() : setIndex((i) => i + 1))}
          accessibilityRole="button"
          radius={20}
          style={[styles.next, { backgroundColor: colors.accent }]}
        >
          <Text style={[styles.nextText, { color: colors.onAccent }]}>
            {last ? t('guide.done') : t('guide.next')}
          </Text>
        </Tap>
      </View>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', paddingRight: screenPadding },
  what: { flex: 1, textAlign: 'center', fontWeight: '600' },
  count: { minWidth: 56, textAlign: 'right', fontVariant: ['tabular-nums'] },
  dots: { flexDirection: 'row', columnGap: 6, paddingHorizontal: screenPadding },
  dot: { flex: 1, height: 6, borderRadius: 3 },
  rakat: { textAlign: 'center', marginTop: spacing.xs, marginBottom: spacing.sm },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl },
  stage: { borderRadius: 22, alignItems: 'center', paddingVertical: spacing.sm },
  title: { fontFamily: SERIF_FONT, fontSize: 28, lineHeight: 36, marginTop: spacing.md },
  how: { rowGap: spacing.sm, marginTop: spacing.sm },
  line: { flexDirection: 'row', columnGap: spacing.sm },
  bullet: { width: 7, height: 7, borderRadius: 4, marginTop: 10 },
  lineText: { flex: 1, fontSize: 18, lineHeight: 26 },
  says: { rowGap: spacing.md, marginTop: spacing.lg },
  bar: {
    flexDirection: 'row',
    columnGap: spacing.sm,
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  prev: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: 0.35 },
  next: {
    flex: 1,
    minHeight: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextText: { fontSize: 19, fontWeight: '600' },
});
