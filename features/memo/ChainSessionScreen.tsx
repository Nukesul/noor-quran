import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { useTranslation } from '../../locales';
import {
  chainSteps,
  isArabicText,
  partsFromSegments,
  splitIntoParts,
  type ChainStep,
} from '../../services/memo/parts';
import {
  dayNumber,
  intervalDays,
  LADDER_DAYS,
  MASTERED_STAGE,
  nextProgress,
  type AyahProgress,
  type Rating,
} from '../../services/hifz/schedule';
import { screenPadding, spacing, useColors } from '../../theme';
import { SwipeCard } from '../../components/SwipeCard';
import { ActionButton } from '../hifz/ActionButton';
import { useReduceMotion } from '../hifz/useReduceMotion';
import { ChainText, type WordState } from './ChainText';

/** Something to learn by parts: a dua, a hadith, the person's own text. */
export interface ChainItem {
  /** Progress key. */
  id: string;
  title: string;
  subtitle?: string;
  text: string;
  translation?: string;
  /**
   * Natural units of the text, e.g. ayahs with their translations. When
   * given, parts never cross them and each part shows only its own meaning.
   */
  segments?: { text: string; translation: string }[];
}

interface ChainSessionScreenProps {
  item: ChainItem;
  /** Progress before this session; undefined for a text never learned. */
  before: AyahProgress | undefined;
  onRate: (id: string, rating: Rating) => void;
  /** Takes the rating back from the finished screen. */
  onUndo: (id: string, previous: AyahProgress | undefined) => void;
  onClose: () => void;
}

/** Times a part is said aloud before it is hidden. */
const READS_REQUIRED = 3;

type Phase = 'read' | 'recall' | 'revealed' | 'rate' | 'done';

function haptic(style: 'light' | 'success' = 'light') {
  void (
    style === 'success'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  ).catch(() => undefined);
}

/**
 * Learning a text by parts.
 *
 * New text: read a part aloud, recall it with the words covered, then recall
 * everything so far joined together, then the next part — until the last join
 * is the whole text. A text already learned is reviewed whole. Either way it
 * ends with one honest rating that schedules the next review.
 */
export function ChainSessionScreen({
  item,
  before,
  onRate,
  onUndo,
  onClose,
}: ChainSessionScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const reduceMotion = useReduceMotion();

  const segmented = useMemo(
    () => (item.segments ? partsFromSegments(item.segments.map((segment) => segment.text)) : null),
    [item.segments],
  );
  const parts = useMemo(
    () => (segmented ? segmented.map((part) => part.words) : splitIntoParts(item.text)),
    [segmented, item.text],
  );
  const rtl = useMemo(() => isArabicText(item.text), [item.text]);
  const steps: ChainStep[] = useMemo(
    () =>
      before ? [{ kind: 'join', upTo: parts.length - 1 }] : chainSteps(Math.max(1, parts.length)),
    [before, parts.length],
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>(steps[0]?.kind === 'learn' ? 'read' : 'recall');
  const [reads, setReads] = useState(0);
  const [result, setResult] = useState<AyahProgress | null>(null);

  const step = steps[stepIndex];

  // Each step slides in, so moving on is felt.
  const enter = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) return;
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [stepIndex, enter, reduceMotion]);

  const goToStep = (index: number) => {
    const next = steps[index];
    setReads(0);
    if (!next) {
      setPhase('rate');
      return;
    }
    setStepIndex(index);
    setPhase(next.kind === 'learn' ? 'read' : 'recall');
  };

  const states: WordState[] = (() => {
    if (!step || phase === 'rate') return parts.map(() => 'shown');
    if (step.kind === 'learn') {
      return parts.slice(0, step.part + 1).map((_, index) => {
        if (index < step.part) return 'dim';
        return phase === 'recall' ? 'covered' : 'shown';
      });
    }
    return parts.slice(0, step.upTo + 1).map(() => (phase === 'recall' ? 'covered' : 'shown'));
  })();

  // The meaning of what is on screen: only the ayahs it covers, when known.
  const visibleTranslation = (() => {
    if (!segmented || !item.segments || !step || phase === 'rate') return item.translation;
    const lastPart = step.kind === 'learn' ? step.part : step.upTo;
    const firstPart = step.kind === 'learn' ? step.part : 0;
    const indices = new Set<number>();
    for (let part = firstPart; part <= lastPart; part++) {
      segmented[part]?.segments.forEach((index) => indices.add(index));
    }
    return [...indices].map((index) => item.segments?.[index]?.translation ?? '').join(' ');
  })();

  const isWhole = step?.kind === 'join' && step.upTo === parts.length - 1;
  const stepLabel = !step
    ? t('memo.whole')
    : step.kind === 'learn'
      ? parts.length === 1
        ? t('memo.whole')
        : t('memo.part', { n: step.part + 1, total: parts.length })
      : isWhole
        ? t('memo.whole')
        : t('memo.join', { n: step.upTo + 1 });

  const instruction =
    phase === 'read'
      ? t('memo.readAloud')
      : phase === 'recall'
        ? step?.kind === 'join'
          ? t('memo.recallJoined')
          : t('memo.recallPart')
        : phase === 'revealed'
          ? t('memo.compare')
          : t('memo.rateWhole');

  const rate = (rating: Rating) => {
    haptic(rating === 'know' ? 'success' : 'light');
    onRate(item.id, rating);
    setResult(nextProgress(before, rating, dayNumber(new Date())));
    setPhase('done');
  };

  if (phase === 'done' && result) {
    const days = intervalDays(result);
    const when = days === 1 ? t('hifz.when.tomorrow') : t('hifz.when.days', { n: days });
    return (
      <SafeAreaView style={[styles.container, styles.done, { backgroundColor: colors.background }]}>
        <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
          <Feather name="check" size={40} color={colors.accent} />
        </View>
        <Text style={[styles.doneTitle, { color: colors.textPrimary }]}>{item.title}</Text>
        <Text style={[styles.doneLine, { color: colors.accent }]}>
          {result.stage >= MASTERED_STAGE
            ? t('hifz.feedback.mastered', { when })
            : t('hifz.feedback.up', { n: result.stage + 1, total: LADDER_DAYS.length, when })}
        </Text>
        <View style={styles.doneButton}>
          <ActionButton variant="primary" label={t('hifz.close')} onPress={onClose} />
          <Pressable
            onPress={() => {
              onUndo(item.id, before);
              setResult(null);
              setPhase('rate');
            }}
            accessibilityRole="button"
            style={({ pressed }) => [styles.undo, pressed && { opacity: 0.5 }]}
          >
            <Feather name="corner-up-left" size={15} color={colors.textSecondary} />
            <Text style={[styles.undoText, { color: colors.textSecondary }]}>{t('hifz.undo')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const progressCount = phase === 'rate' ? steps.length : stepIndex;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <BackButton onPress={onClose} accessibilityLabel={t('hifz.back')} />

      <View style={styles.header}>
        <View style={styles.segments}>
          {steps.map((_, index) => (
            <View
              key={index}
              style={[
                styles.segment,
                { backgroundColor: index < progressCount ? colors.accent : colors.divider },
                index === stepIndex &&
                  phase !== 'rate' && { backgroundColor: colors.accent, opacity: 0.45 },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={[styles.stepLabel, { color: colors.accent }]}>
          {stepLabel}
          {steps.length > 1 && phase !== 'rate'
            ? ` · ${t('memo.stepOf', { n: stepIndex + 1, total: steps.length })}`
            : ''}
        </Text>
      </View>

      <SwipeCard
        style={styles.cardWrap}
        reduceMotion={reduceMotion}
        onSwipeRight={phase === 'rate' ? () => rate('know') : undefined}
        onSwipeLeft={phase === 'rate' ? () => rate('forgot') : undefined}
        rightHint={{ label: t('hifz.rate.know'), color: colors.accent }}
        leftHint={{ label: t('hifz.rate.forgot'), color: colors.textSecondary }}
      >
        <Animated.View
          style={[
            styles.fill,
            {
              opacity: enter,
              transform: [
                { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
              ],
            },
          ]}
        >
          <View style={[styles.card, { borderColor: colors.divider }]}>
            <ScrollView
              contentContainerStyle={styles.cardContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={[styles.instruction, { color: colors.textSecondary }]}>
                {instruction}
              </Text>
              <ChainText
                parts={parts}
                states={states}
                cueFirstWord
                rtl={rtl}
                reduceMotion={reduceMotion}
              />
              {!!visibleTranslation && phase !== 'recall' && (
                <Text style={[styles.translation, { color: colors.textSecondary }]}>
                  {visibleTranslation}
                </Text>
              )}
            </ScrollView>
          </View>
        </Animated.View>
      </SwipeCard>

      <View style={styles.controls}>
        {phase === 'read' && (
          <>
            <View style={styles.dots}>
              {Array.from({ length: READS_REQUIRED }, (_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    { backgroundColor: index < reads ? colors.accent : colors.divider },
                  ]}
                />
              ))}
            </View>
            <ActionButton
              variant="primary"
              label={t('hifz.saidAloud')}
              onPress={() => {
                haptic();
                const next = reads + 1;
                setReads(next);
                if (next >= READS_REQUIRED) setTimeout(() => setPhase('recall'), 450);
              }}
            />
            <ActionButton label={t('memo.toCheck')} onPress={() => setPhase('recall')} />
          </>
        )}

        {phase === 'recall' && (
          <ActionButton
            variant="primary"
            label={t('hifz.check')}
            onPress={() => setPhase('revealed')}
          />
        )}

        {phase === 'revealed' && (
          <View style={styles.row}>
            <ActionButton
              flex
              label={t('memo.again')}
              onPress={() => {
                setReads(0);
                setPhase(step?.kind === 'learn' ? 'read' : 'recall');
              }}
            />
            <ActionButton
              flex
              variant="primary"
              label={t('memo.gotIt')}
              onPress={() => {
                haptic();
                goToStep(stepIndex + 1);
              }}
            />
          </View>
        )}

        {phase === 'rate' && (
          <>
            <Text style={[styles.swipeHint, { color: colors.textSecondary }]}>
              {t('hifz.swipeHint')}
            </Text>
            <View style={styles.rateRow}>
              <Pressable
                onPress={() => rate('forgot')}
                accessibilityRole="button"
                accessibilityLabel={t('hifz.rate.forgot')}
                style={({ pressed }) => [
                  styles.round,
                  { backgroundColor: colors.surface },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Feather name="x" size={24} color={colors.textSecondary} />
              </Pressable>
              <Pressable
                onPress={() => rate('unsure')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.unsure, pressed && { opacity: 0.5 }]}
              >
                <Text style={[styles.unsureText, { color: colors.textSecondary }]}>
                  {t('hifz.rate.unsure')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => rate('know')}
                accessibilityRole="button"
                accessibilityLabel={t('hifz.rate.know')}
                style={({ pressed }) => [
                  styles.round,
                  { backgroundColor: colors.accent },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Feather name="check" size={24} color={colors.onAccent} />
              </Pressable>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  swipeHint: { fontSize: 14, textAlign: 'center' },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  round: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unsure: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md },
  unsureText: { fontSize: 15 },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 6,
    minHeight: 44,
  },
  undoText: { fontSize: 14 },
  container: { flex: 1 },
  header: { paddingHorizontal: screenPadding, paddingBottom: spacing.md },
  segments: { flexDirection: 'row', columnGap: 3, marginBottom: spacing.md },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  stepLabel: { fontSize: 15, lineHeight: 21, fontWeight: '600', marginTop: 2 },
  cardWrap: { flex: 1, paddingHorizontal: screenPadding },
  card: { flex: 1, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth },
  cardContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  instruction: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  translation: {
    fontSize: 16,
    lineHeight: 25,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  controls: {
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.lg,
    rowGap: spacing.sm,
  },
  row: { flexDirection: 'row', columnGap: spacing.sm },
  dots: { flexDirection: 'row', justifyContent: 'center', columnGap: 6, marginBottom: 2 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  done: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: screenPadding },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  doneTitle: { fontSize: 24, lineHeight: 32, fontWeight: '600', textAlign: 'center' },
  doneLine: { fontSize: 16, lineHeight: 24, marginTop: spacing.sm, textAlign: 'center' },
  doneButton: { alignSelf: 'stretch', marginTop: spacing.xxl },
});
