import Feather from '@expo/vector-icons/Feather';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { useTranslation } from '../../locales';
import type { Rating } from '../../services/hifz/schedule';
import { screenPadding, spacing, useColors } from '../../theme';
import type { Verse } from '../../types/quran';
import { ActionButton } from './ActionButton';
import { AyahCard } from './AyahCard';
import { useAyahAudio } from './useAyahAudio';
import { useReduceMotion } from './useReduceMotion';

/** Times a new ayah is said aloud before it can be recalled. */
const REPEATS_REQUIRED = 3;

type Step = 'listen' | 'repeat' | 'recall';

interface HifzSessionScreenProps {
  surahNumber: number;
  /** Ayahs in the order they are shown. */
  queue: readonly Verse[];
  /** Ids of ayahs already learned. They skip straight to Recall. */
  reviewIds: ReadonlySet<string>;
  onRate: (verseId: string, rating: Rating) => void;
  /** Leaves the session. Anything not yet rated simply stays as it was. */
  onClose: () => void;
}

/**
 * The card session.
 *
 * Cards come one at a time and the only way forward is to rate the current one:
 * there is no swipe and no skip, which is the point. A new ayah goes Listen →
 * Say it aloud → Recall; a review goes straight to Recall. Leaving early costs
 * nothing, since an ayah is only recorded once it has been rated.
 */
export function HifzSessionScreen({
  surahNumber,
  queue,
  reviewIds,
  onRate,
  onClose,
}: HifzSessionScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const reduceMotion = useReduceMotion();

  const [index, setIndex] = useState(0);
  const [rated, setRated] = useState(0);

  const verse = queue[index];
  const isFinished = index >= queue.length;
  const isReview = verse ? reviewIds.has(verse.id) : false;

  const [step, setStep] = useState<Step>(isReview ? 'recall' : 'listen');
  const [repeats, setRepeats] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const audio = useAyahAudio(surahNumber, verse?.numberInSurah ?? 1);

  // Card motion: 1 = just below, 0 = at rest, -1 = lifted away.
  const slide = useRef(new Animated.Value(reduceMotion ? 0 : 1)).current;
  const isLeaving = useRef(false);

  const enter = useCallback(() => {
    isLeaving.current = false;
    if (reduceMotion) {
      slide.setValue(0);
      return;
    }
    slide.setValue(1);
    Animated.spring(slide, {
      toValue: 0,
      damping: 18,
      stiffness: 160,
      mass: 0.9,
      useNativeDriver: true,
    }).start();
  }, [reduceMotion, slide]);

  // A new card: slide it in and, for a new ayah, start the recitation.
  useEffect(() => {
    if (isFinished) return;

    enter();

    if (step !== 'listen') return;

    const timer = setTimeout(() => audio.play(), 450);
    return () => clearTimeout(timer);
    // Only when the card changes. `step` is read for the first step of that card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Silence on the way out.
  useEffect(() => audio.stop, [audio.stop]);

  const rate = useCallback(
    (rating: Rating) => {
      if (!verse || isLeaving.current) return;
      isLeaving.current = true;

      audio.stop();
      onRate(verse.id, rating);

      const advance = () => {
        const next = index + 1;
        setRated((count) => count + 1);
        setIndex(next);
        setStep(queue[next] && reviewIds.has(queue[next].id) ? 'recall' : 'listen');
        setRepeats(0);
        setRevealed(false);
      };

      if (reduceMotion) {
        advance();
        return;
      }

      Animated.timing(slide, {
        toValue: -1,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(advance);
    },
    [verse, audio, onRate, index, queue, reviewIds, reduceMotion, slide],
  );

  const sayAloud = useCallback(() => {
    const next = repeats + 1;
    setRepeats(next);

    if (next >= REPEATS_REQUIRED) {
      audio.stop();
      setTimeout(() => setStep('recall'), 250);
    } else {
      audio.play();
    }
  }, [repeats, audio]);

  if (isFinished || !verse) {
    return <Done count={rated} onClose={onClose} reduceMotion={reduceMotion} />;
  }

  const steps: Step[] = isReview ? ['recall'] : ['listen', 'repeat', 'recall'];

  const cardStyle = {
    opacity: slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
    transform: [
      { translateY: slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [-48, 0, 48] }) },
    ],
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onClose} accessibilityLabel={t('hifz.back')} />

      <View style={styles.header}>
        <View
          style={styles.segments}
          accessible
          accessibilityLabel={t('hifz.progress', { n: index + 1, total: queue.length })}
        >
          {queue.map((item, i) => (
            <View
              key={item.id}
              style={[
                styles.segment,
                { backgroundColor: i <= index ? colors.accent : colors.divider },
                i === index && styles.segmentCurrent,
              ]}
            />
          ))}
        </View>

        <View style={styles.stepRow}>
          {steps.map((name) => (
            <Text
              key={name}
              style={[
                styles.stepLabel,
                { color: name === step ? colors.textPrimary : colors.textSecondary },
                name === step && styles.stepLabelActive,
              ]}
            >
              {t(`hifz.step.${name}` as const)}
            </Text>
          ))}
        </View>

        <Text style={[styles.ayahLabel, { color: colors.textSecondary }]}>
          {t('hifz.ayahLabel', { n: verse.numberInSurah })}
        </Text>
      </View>

      <Animated.View style={[styles.cardWrap, cardStyle]}>
        <AyahCard
          key={verse.id}
          verse={verse}
          hideWords={step === 'recall'}
          revealed={revealed}
          isPlaying={audio.isPlaying}
          reduceMotion={reduceMotion}
          hiddenWordLabel={t('hifz.hiddenWord')}
        />
      </Animated.View>

      <View style={styles.controls}>
        {audio.failed && (
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            {t('hifz.audioFailed')}
          </Text>
        )}

        {step !== 'recall' && !audio.failed && (
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            {t('hifz.heard', { n: audio.playCount })}
          </Text>
        )}

        {step === 'listen' && (
          <>
            <ActionButton
              label={audio.isPlaying ? t('hifz.replay') : t('hifz.play')}
              onPress={audio.play}
              disabled={audio.failed}
            />
            <ActionButton
              label={t('hifz.next')}
              variant="primary"
              onPress={() => {
                audio.stop();
                setStep('repeat');
              }}
            />
          </>
        )}

        {step === 'repeat' && (
          <>
            <ActionButton label={t('hifz.replay')} onPress={audio.play} disabled={audio.failed} />
            <ActionButton
              variant="primary"
              label={t('hifz.repeated', { n: repeats, total: REPEATS_REQUIRED })}
              onPress={sayAloud}
            />
          </>
        )}

        {step === 'recall' && !revealed && (
          <ActionButton
            variant="primary"
            label={t('hifz.check')}
            onPress={() => {
              setRevealed(true);
              audio.play();
            }}
          />
        )}

        {step === 'recall' && revealed && (
          <>
            <Text style={[styles.question, { color: colors.textSecondary }]}>
              {t('hifz.rateQuestion')}
            </Text>
            <View style={styles.ratings}>
              <ActionButton flex label={t('hifz.rate.forgot')} onPress={() => rate('forgot')} />
              <ActionButton flex label={t('hifz.rate.unsure')} onPress={() => rate('unsure')} />
              <ActionButton flex label={t('hifz.rate.know')} onPress={() => rate('know')} />
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

interface DoneProps {
  count: number;
  onClose: () => void;
  reduceMotion: boolean;
}

function Done({ count, onClose, reduceMotion }: DoneProps) {
  const { t } = useTranslation();
  const colors = useColors();

  const pop = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    Animated.spring(pop, {
      toValue: 1,
      damping: 11,
      stiffness: 130,
      useNativeDriver: true,
    }).start();
  }, [pop, reduceMotion]);

  return (
    <SafeAreaView
      style={[styles.container, styles.done, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <Animated.View
        style={[
          styles.badge,
          { backgroundColor: colors.accentSoft, opacity: pop, transform: [{ scale: pop }] },
        ]}
      >
        <Feather name="check" size={40} color={colors.accent} />
      </Animated.View>

      <Text style={[styles.doneTitle, { color: colors.textPrimary }]}>{t('hifz.doneTitle')}</Text>
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        {t('hifz.doneSummary', { count })}
      </Text>

      <View style={styles.doneButton}>
        <ActionButton variant="primary" label={t('hifz.close')} onPress={onClose} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.md,
  },
  segments: {
    flexDirection: 'row',
    columnGap: spacing.xs,
    marginBottom: spacing.md,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  segmentCurrent: {
    height: 6,
    marginTop: -1,
  },
  stepRow: {
    flexDirection: 'row',
    columnGap: spacing.lg,
    marginBottom: spacing.xs,
  },
  stepLabel: {
    fontSize: 16,
    lineHeight: 22,
  },
  stepLabelActive: {
    fontWeight: '700',
  },
  ayahLabel: {
    fontSize: 14,
    lineHeight: 20,
  },
  cardWrap: {
    flex: 1,
    paddingHorizontal: screenPadding,
  },
  controls: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    rowGap: spacing.sm,
  },
  note: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  question: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
  ratings: {
    flexDirection: 'row',
    columnGap: spacing.sm,
  },
  done: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
  },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  doneTitle: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  doneButton: {
    alignSelf: 'stretch',
    marginTop: spacing.xxl,
  },
});
