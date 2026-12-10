import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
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
import type { Verse } from '../../types/quran';
import { SwipeCard } from '../../components/SwipeCard';
import { ActionButton } from './ActionButton';
import { splitIntoParts } from '../../services/memo/parts';
import { AyahCard } from './AyahCard';
import { useAyahAudio } from './useAyahAudio';
import { useReduceMotion } from './useReduceMotion';

/** Times a new ayah is said aloud before it can be recalled. */
const REPEATS_REQUIRED = 3;
/** How long a rating can be taken back. */
const UNDO_MS = 4000;

type Step = 'listen' | 'repeat' | 'recall';

interface HifzSessionScreenProps {
  surahNumber: number;
  /** Ayahs in the order they are shown. */
  queue: readonly Verse[];
  /** Progress as it was when the session started. Learned ayahs skip to Recall. */
  before: HifzProgressMap;
  /** Days in a row, counting today. */
  streak: number;
  onRate: (verseId: string, rating: Rating) => void;
  /** Takes the last rating back, for a few seconds after it was given. */
  onUndo: (verseId: string, previous: AyahProgress | undefined) => void;
  /** Leaves the session. Anything not yet rated simply stays as it was. */
  onClose: () => void;
  /** What the final button says, e.g. "Back to reading" when opened from the Reader. */
  closeLabel?: string;
  /** Starts another round of new ayahs from the summary, when any are left. */
  more?: { label: string; onPress: () => void };
}

/**
 * The card session.
 *
 * Cards come one at a time and the only way forward is to rate the current one:
 * swipe it right for "know", left for "forgot" (or tap the buttons under it),
 * and there is no skip, which is the point. A rating can be taken back for a
 * few seconds. A new ayah goes Listen →
 * Say it aloud → Recall; a review goes straight to Recall. Leaving early costs
 * nothing, since an ayah is only recorded once it has been rated.
 */
export function HifzSessionScreen({
  surahNumber,
  queue,
  before,
  streak,
  onRate,
  onUndo,
  onClose,
  closeLabel,
  more,
}: HifzSessionScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const reduceMotion = useReduceMotion();

  const [index, setIndex] = useState(0);
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY);
  const [feedback, setFeedback] = useState<{ id: number; text: string; good: boolean } | null>(
    null,
  );

  const verse = queue[index];
  const isFinished = index >= queue.length;
  const isReview = verse ? before[verse.id] !== undefined : false;
  const stageBefore = verse ? before[verse.id] : undefined;

  const [step, setStep] = useState<Step>(isReview ? 'recall' : 'listen');
  const [repeats, setRepeats] = useState(0);
  const [revealed, setRevealed] = useState(false);
  // Which cumulative part of a long new ayah is being recalled.
  const [recallPart, setRecallPart] = useState(0);
  // In Recall the meaning stays hidden until asked for, so the ayah is recalled, not read.
  const [showTranslation, setShowTranslation] = useState(false);
  const [lastRated, setLastRated] = useState<{
    id: number;
    index: number;
    verseId: string;
    part: number;
    tally: Tally;
  } | null>(null);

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

  useEffect(() => {
    if (!lastRated) return;
    const timer = setTimeout(() => setLastRated(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [lastRated]);

  const rate = useCallback(
    (rating: Rating, swiped = false) => {
      if (!verse || isLeaving.current) return;
      isLeaving.current = true;

      audio.stop();
      onRate(verse.id, rating);
      setLastRated({ id: Date.now(), index, verseId: verse.id, part: recallPart, tally });

      // Say what the answer did, so a rating is a step somewhere and not just
      // "next".
      const today = dayNumber(new Date());
      const result = nextProgress(before[verse.id], rating, today);
      setFeedback({ id: Date.now(), ...describe(before[verse.id], result, rating, t) });
      setTally((current) => ({
        ...addToTally(current, before[verse.id], result, today),
        [rating]: current[rating] + 1,
      }));

      void (
        rating === 'know'
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          : Haptics.impactAsync(
              rating === 'forgot'
                ? Haptics.ImpactFeedbackStyle.Medium
                : Haptics.ImpactFeedbackStyle.Light,
            )
      ).catch(() => undefined);

      const advance = () => {
        const next = index + 1;
        setIndex(next);
        setStep(queue[next] && before[queue[next].id] !== undefined ? 'recall' : 'listen');
        setRepeats(0);
        setRevealed(false);
        setRecallPart(0);
        setShowTranslation(false);
      };

      // A swiped card has already left the screen.
      if (reduceMotion || swiped) {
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
    [verse, audio, onRate, index, queue, before, reduceMotion, slide, t, recallPart, tally],
  );

  const undo = useCallback(() => {
    if (!lastRated) return;
    onUndo(lastRated.verseId, before[lastRated.verseId]);
    setTally(lastRated.tally);
    setIndex(lastRated.index);
    setStep('recall');
    setRevealed(true);
    setRecallPart(lastRated.part);
    setFeedback(null);
    setLastRated(null);
    // The card comes back: the index effect slides it in again.
  }, [lastRated, onUndo, before]);

  const undoBar = lastRated ? (
    <UndoBar key={`undo-${lastRated.id}`} label={t('hifz.undo')} onPress={undo} />
  ) : null;

  const sayAloud = useCallback(() => {
    const next = repeats + 1;
    setRepeats(next);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);

    if (next >= REPEATS_REQUIRED) {
      audio.stop();
      // Long enough to see the last dot fill before the card moves on.
      setTimeout(() => setStep('recall'), 650);
    } else {
      audio.play();
    }
  }, [repeats, audio]);

  if (isFinished || !verse) {
    return (
      <View style={styles.container}>
        <Done
          tally={tally}
          streak={streak}
          closeLabel={closeLabel}
          more={more}
          onClose={onClose}
          reduceMotion={reduceMotion}
        />
        {undoBar}
      </View>
    );
  }

  // A long new ayah is recalled part by growing part — the first part, then
  // the first two, then the whole — instead of all at once.
  const recallParts = !isReview && verse ? splitIntoParts(verse.arabic) : [];
  const partEnds = recallParts.reduce<number[]>(
    (ends, part) => [...ends, (ends[ends.length - 1] ?? 0) + part.length],
    [],
  );
  const byParts = partEnds.length > 1;
  const isLastPart = !byParts || recallPart >= partEnds.length - 1;

  const canRate = step === 'recall' && revealed && isLastPart;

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

        <View style={styles.ayahRow}>
          <Text style={[styles.ayahLabel, { color: colors.textSecondary }]}>
            {t('hifz.ayahLabel', { n: verse.numberInSurah })}
            {' · '}
            {stageBefore
              ? t('hifz.stage', { n: stageBefore.stage + 1, total: LADDER_DAYS.length })
              : t('hifz.stageNew')}
          </Text>
          <Rungs stage={stageBefore ? stageBefore.stage : -1} />
        </View>
        {step === 'recall' && byParts && (
          <Text style={[styles.partLabel, { color: colors.accent }]}>
            {t('hifz.recallParts', { n: recallPart + 1, total: partEnds.length })}
          </Text>
        )}
        <Text style={[styles.toGo, { color: colors.textSecondary }]}>
          {stageBefore
            ? stageBefore.stage < MASTERED_STAGE
              ? t('hifz.toMastered', { n: MASTERED_STAGE - stageBefore.stage })
              : t('hifz.masteredKeep')
            : t('hifz.newHint')}
        </Text>
      </View>

      <SwipeCard
        style={styles.cardWrap}
        reduceMotion={reduceMotion}
        onSwipeRight={canRate ? () => rate('know', true) : undefined}
        onSwipeLeft={canRate ? () => rate('forgot', true) : undefined}
        rightHint={{ label: t('hifz.rate.know'), color: colors.accent }}
        leftHint={{ label: t('hifz.rate.forgot'), color: colors.textSecondary }}
      >
        <Animated.View style={[styles.fill, cardStyle]}>
          <AyahCard
            key={verse.id}
            verse={verse}
            hideWords={step === 'recall'}
            revealed={revealed}
            visibleCount={step === 'recall' && byParts ? partEnds[recallPart] : undefined}
            isPlaying={audio.isPlaying}
            reduceMotion={reduceMotion}
            hiddenWordLabel={t('hifz.hiddenWord')}
            hideTranslation={step === 'recall' && !showTranslation}
            onShowTranslation={() => setShowTranslation(true)}
            showTranslationLabel={t('hifz.showTranslation')}
          />
        </Animated.View>
      </SwipeCard>

      <View style={styles.controls}>
        {/* Above the buttons, not over the card: the ayah stays readable. */}
        {feedback && (
          <Toast key={`toast-${feedback.id}`} text={feedback.text} good={feedback.good} />
        )}
        {undoBar}

        {audio.failed && (
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            {t('hifz.audioFailed')}
          </Text>
        )}

        {step !== 'recall' && (
          <View style={styles.counters}>
            {!audio.failed && (
              <Counter
                icon="headphones"
                label={t('hifz.heardShort')}
                value={audio.playCount}
                reduceMotion={reduceMotion}
              />
            )}
            <Counter
              icon="mic"
              label={t('hifz.saidShort')}
              value={repeats}
              total={REPEATS_REQUIRED}
              reduceMotion={reduceMotion}
            />
          </View>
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
            <ActionButton variant="primary" label={t('hifz.saidAloud')} onPress={sayAloud} />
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

        {step === 'recall' && revealed && !isLastPart && (
          <View style={styles.ratings}>
            <ActionButton flex label={t('memo.again')} onPress={() => setRevealed(false)} />
            <ActionButton
              flex
              variant="primary"
              label={t('hifz.nextPart', { n: recallPart + 2, total: partEnds.length })}
              onPress={() => {
                setRecallPart((part) => part + 1);
                setRevealed(false);
              }}
            />
          </View>
        )}

        {step === 'recall' && revealed && isLastPart && (
          <>
            <Text style={[styles.question, { color: colors.textSecondary }]}>
              {t('hifz.swipeHint')}
            </Text>
            <View style={styles.rateRow}>
              <RoundButton icon="x" label={t('hifz.rate.forgot')} onPress={() => rate('forgot')} />
              <Pressable
                onPress={() => rate('unsure')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.unsure, pressed && { opacity: 0.5 }]}
              >
                <Text style={[styles.unsureText, { color: colors.textSecondary }]}>
                  {t('hifz.rate.unsure')}
                </Text>
              </Pressable>
              <RoundButton
                icon="check"
                label={t('hifz.rate.know')}
                onPress={() => rate('know')}
                primary
              />
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];

interface Tally {
  know: number;
  unsure: number;
  forgot: number;
  stepsUp: number;
  mastered: number;
  dueTomorrow: number;
}

const EMPTY_TALLY: Tally = {
  know: 0,
  unsure: 0,
  forgot: 0,
  stepsUp: 0,
  mastered: 0,
  dueTomorrow: 0,
};

function addToTally(
  tally: Tally,
  prev: AyahProgress | undefined,
  next: AyahProgress,
  today: number,
): Tally {
  return {
    ...tally,
    stepsUp: tally.stepsUp + (prev && next.stage > prev.stage ? 1 : 0),
    mastered:
      tally.mastered +
      (next.stage >= MASTERED_STAGE && (!prev || prev.stage < MASTERED_STAGE) ? 1 : 0),
    dueTomorrow: tally.dueTomorrow + (next.dueDay === today + 1 ? 1 : 0),
  };
}

function when(days: number, t: Translate): string {
  return days === 1 ? t('hifz.when.tomorrow') : t('hifz.when.days', { n: days });
}

/** One line on what a rating did to the ayah's place on the ladder. */
function describe(
  prev: AyahProgress | undefined,
  next: AyahProgress,
  rating: Rating,
  t: Translate,
): { text: string; good: boolean } {
  const days = when(intervalDays(next), t);

  if (prev && rating === 'forgot') return { text: t('hifz.feedback.reset'), good: false };
  if (next.stage >= MASTERED_STAGE && (!prev || prev.stage < MASTERED_STAGE)) {
    return { text: t('hifz.feedback.mastered', { when: days }), good: true };
  }
  if (prev && next.stage === prev.stage) {
    return { text: t('hifz.feedback.same', { n: next.stage + 1, when: days }), good: false };
  }
  return {
    text: t('hifz.feedback.up', { n: next.stage + 1, total: LADDER_DAYS.length, when: days }),
    good: true,
  };
}

/** Five dots, one per rung, filled up to the ayah's current one. */
function Rungs({ stage }: { stage: number }) {
  const colors = useColors();

  return (
    <View style={styles.rungs} accessibilityElementsHidden>
      {LADDER_DAYS.map((_, index) => (
        <View
          key={index}
          style={[
            styles.rung,
            { backgroundColor: index <= stage ? colors.accent : colors.divider },
          ]}
        />
      ))}
    </View>
  );
}

/** A short note that rises over the next card and fades out on its own. */
/** A round flat button with an icon — the tap equivalent of a swipe. */
function RoundButton({
  icon,
  label,
  onPress,
  primary,
}: {
  icon: 'x' | 'check';
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.round,
        { backgroundColor: primary ? colors.accent : colors.surface },
        pressed && { transform: [{ scale: 0.95 }], opacity: 0.85 },
      ]}
    >
      <Feather name={icon} size={24} color={primary ? colors.onAccent : colors.textSecondary} />
    </Pressable>
  );
}

/** "Undo" for a few seconds after a rating. */
function UndoBar({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.undo, pressed && { opacity: 0.6 }]}
    >
      <Feather name="corner-up-left" size={15} color={colors.textSecondary} />
      <Text style={[styles.undoText, { color: colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

function Toast({ text, good }: { text: string; good: boolean }) {
  const colors = useColors();
  const life = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(life, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.delay(1500),
      Animated.timing(life, { toValue: 2, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [life]);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        {
          backgroundColor: good ? colors.accentSoft : colors.verseSelected,
          opacity: life.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }),
          transform: [
            {
              translateY: life.interpolate({ inputRange: [0, 1, 2], outputRange: [10, 0, -6] }),
            },
          ],
        },
      ]}
    >
      <Feather
        name={good ? 'trending-up' : 'rotate-ccw'}
        size={16}
        color={good ? colors.accent : colors.textSecondary}
      />
      <Text style={[styles.toastText, { color: good ? colors.accent : colors.textPrimary }]}>
        {text}
      </Text>
    </Animated.View>
  );
}

/**
 * A count that pops when it goes up, so each listen and each recitation aloud
 * is felt as progress. With a total, it shows as dots filling in.
 */
function Counter({
  icon,
  label,
  value,
  total,
  reduceMotion,
}: {
  icon: 'headphones' | 'mic';
  label: string;
  value: number;
  total?: number;
  reduceMotion: boolean;
}) {
  const colors = useColors();
  const pop = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (value === 0 || reduceMotion) return;
    pop.setValue(1.25);
    Animated.spring(pop, { toValue: 1, damping: 9, stiffness: 220, useNativeDriver: true }).start();
  }, [value, pop, reduceMotion]);

  const done = total !== undefined && value >= total;

  return (
    <View
      style={styles.counter}
      accessible
      accessibilityLabel={`${label}: ${value}${total ? ` / ${total}` : ''}`}
    >
      <Feather name={icon} size={16} color={done ? colors.accent : colors.textSecondary} />
      <Text style={[styles.counterLabel, { color: colors.textSecondary }]}>{label}</Text>
      {total === undefined ? (
        <Animated.Text
          style={[styles.counterValue, { color: colors.textPrimary, transform: [{ scale: pop }] }]}
        >
          {value}
        </Animated.Text>
      ) : (
        <Animated.View style={[styles.dots, { transform: [{ scale: pop }] }]}>
          {Array.from({ length: total }, (_, i) => (
            <View
              key={i}
              style={[styles.dot, { backgroundColor: i < value ? colors.accent : colors.divider }]}
            />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

interface DoneProps {
  tally: Tally;
  streak: number;
  onClose: () => void;
  closeLabel?: string;
  more?: { label: string; onPress: () => void };
  reduceMotion: boolean;
}

function Done({ tally, streak, onClose, closeLabel, more, reduceMotion }: DoneProps) {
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

  const total = tally.know + tally.unsure + tally.forgot;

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
        {t('hifz.doneSummary', { count: total })}
      </Text>

      {streak > 0 && (
        <View style={[styles.doneStreak, { backgroundColor: colors.accentSoft }]}>
          <Feather name="zap" size={16} color={colors.accent} />
          <Text style={[styles.doneStreakText, { color: colors.accent }]}>
            {t('hifz.streak', { n: streak })}
          </Text>
        </View>
      )}

      <View style={[styles.doneCard, { backgroundColor: colors.verseSelected }]}>
        <View style={styles.doneRatings}>
          <DoneCount label={t('hifz.rate.know')} value={tally.know} />
          <DoneCount label={t('hifz.rate.unsure')} value={tally.unsure} />
          <DoneCount label={t('hifz.rate.forgot')} value={tally.forgot} />
        </View>
        {tally.stepsUp > 0 && (
          <Text style={[styles.doneLine, { color: colors.textPrimary }]}>
            {t('hifz.doneStepsUp', { n: tally.stepsUp })}
          </Text>
        )}
        {tally.mastered > 0 && (
          <Text style={[styles.doneLine, { color: colors.accent }]}>
            {t('hifz.doneNewMastered', { n: tally.mastered })}
          </Text>
        )}
        {tally.dueTomorrow > 0 && (
          <Text style={[styles.doneLine, { color: colors.textSecondary }]}>
            {t('hifz.doneTomorrow', { n: tally.dueTomorrow })}
          </Text>
        )}
      </View>

      <View style={styles.doneButton}>
        {/* Momentum: the one-tap way to keep going while it is fresh. */}
        {more && <ActionButton variant="primary" label={more.label} onPress={more.onPress} />}
        <ActionButton
          variant={more ? 'outline' : 'primary'}
          label={closeLabel ?? t('hifz.close')}
          onPress={onClose}
        />
      </View>
    </SafeAreaView>
  );
}

function DoneCount({ label, value }: { label: string; value: number }) {
  const colors = useColors();
  return (
    <View style={styles.doneCount}>
      <Text style={[styles.doneCountValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.doneCountLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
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
    minHeight: 36,
  },
  undoText: { fontSize: 14 },
  counters: {
    flexDirection: 'row',
    justifyContent: 'center',
    columnGap: spacing.xl,
    marginBottom: spacing.xs,
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 28,
  },
  counterLabel: {
    fontSize: 15,
    lineHeight: 20,
  },
  counterValue: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  dots: {
    flexDirection: 'row',
    columnGap: 4,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  ayahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rungs: {
    flexDirection: 'row',
    columnGap: 4,
  },
  rung: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  partLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    marginTop: 2,
  },
  toGo: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: '100%',
    marginBottom: spacing.sm,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    maxWidth: '88%',
  },
  toastText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    flexShrink: 1,
  },
  doneStreak: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    height: 32,
    marginTop: spacing.md,
  },
  doneStreakText: {
    fontSize: 15,
    fontWeight: '600',
  },
  doneCard: {
    alignSelf: 'stretch',
    borderRadius: 20,
    padding: spacing.lg,
    marginTop: spacing.xl,
    rowGap: spacing.sm,
  },
  doneRatings: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  doneCount: {
    flex: 1,
    alignItems: 'center',
  },
  doneCountValue: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
  },
  doneCountLabel: {
    fontSize: 14,
    lineHeight: 20,
  },
  doneLine: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
  },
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
    marginTop: spacing.xl,
    rowGap: spacing.sm,
  },
});
