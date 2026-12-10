import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnnotatedText } from '../../components/AnnotatedText';
import { SwipeCard } from '../../components/SwipeCard';
import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useTranslation, type TranslationKey } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { dayNumber, type AyahProgress, type Rating } from '../../services/hifz/schedule';
import { partsFromSegments, tokenize } from '../../services/memo/parts';
import { displayTranslit } from '../../services/quran/translitDisplay';
import { buildStudyQueue, refFromId, type StudyRequest } from '../../services/study/queue';
import {
  answer,
  createSession,
  current,
  isFinished,
  summary,
  type Answer,
  type Session,
} from '../../services/study/session';
import { LONG_ITEM_WORDS, stepsFor } from '../../services/study/steps';
import { ARABIC_FONT, screenPadding, spacing, useColors } from '../../theme';
import { useReduceMotion } from '../hifz/useReduceMotion';
import { useAyahSequence } from './useAyahSequence';
import { useStudyItem, type StudyItem } from './useStudyItem';

interface StudyScreenProps {
  request: StudyRequest;
  progress: HifzProgressMap;
  onRate: (id: string, rating: Rating) => void;
  onUndo: (id: string, previous: AyahProgress | undefined) => void;
  onClose: () => void;
}

/** What is visible: everything, then less and less, then nothing but "recall". */
const LAYERS: readonly TranslationKey[] = [
  'study.layer.all',
  'study.layer.noTranslation',
  'study.layer.arabic',
  'study.layer.hidden',
];
const HIDDEN = 3;
const PEEK_MS = 1000;
const UNDO_MS = 4000;
const CHANGE_MS = 220;

const KIND_LABEL: Record<StudyItem['kind'], TranslationKey> = {
  ayah: 'study.kind.ayah',
  dua: 'study.kind.dua',
  hadith: 'study.kind.hadith',
  text: 'study.kind.text',
};

interface UndoRecord {
  session: Session;
  step: number;
  id: string;
  previous: AyahProgress | undefined;
  stamp: number;
}

/**
 * The one study screen: ayahs, supplications, own texts and short hadiths
 * all go through it.
 *
 * One item fills the screen — Arabic first, then the transliteration, then
 * the meaning, the source small. The layers button takes them away one by one
 * down to nothing ("recall"); a tap there shows the text for a second. Below,
 * Listen (ayahs only), and two answers: Remember / Again, also by swiping.
 * "Again" brings the item back later in this session.
 */
export function StudyScreen({ request, progress, onRate, onUndo, onClose }: StudyScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const { texts } = useMemoTexts();
  const textIds = useMemo(() => texts.map((text) => text.id), [texts]);
  const today = dayNumber(new Date());

  const [session, setSession] = useState<Session>(() =>
    createSession(buildStudyQueue(progress, request, today, textIds)),
  );
  const [step, setStep] = useState(0);
  const [layer, setLayer] = useState(0);
  const [peek, setPeek] = useState(false);
  const [undo, setUndo] = useState<UndoRecord | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const answered = session.position > 0;

  const id = current(session);
  const ref = id ? refFromId(id, textIds) : null;
  const { state, retry } = useStudyItem(ref);

  // An item that no longer exists (a deleted own text) is passed over.
  useEffect(() => {
    if (id && !ref) setSession((value) => answer(value, 'remember'));
  }, [id, ref]);

  // A second pass of an item in this session goes straight to the whole text.
  const seenBefore = id !== null && session.queue.slice(0, session.position).includes(id);

  const item = state.status === 'ready' ? state.item : null;
  const parts = useMemo(() => {
    if (!item) return [];
    const words = item.segments.reduce((sum, segment) => sum + tokenize(segment.arabic).length, 0);
    if (words <= LONG_ITEM_WORDS) return [];
    return partsFromSegments(item.segments.map((segment) => segment.arabic));
  }, [item]);
  const steps = useMemo(() => stepsFor(Math.max(1, parts.length)), [parts.length]);

  useEffect(() => {
    setStep(seenBefore ? steps.length - 1 : 0);
    // Only when the item or its parts change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, session.position, steps.length]);

  const currentStep = steps[Math.min(step, steps.length - 1)];
  const visibleSegments = useMemo(() => {
    if (!item) return [] as number[];
    if (parts.length === 0) return item.segments.map((_, index) => index);
    const set = new Set<number>();
    for (const part of currentStep.parts)
      for (const segment of parts[part]?.segments ?? []) set.add(segment);
    return [...set].sort((a, b) => a - b);
  }, [item, parts, currentStep]);

  const audioAyahs = useMemo(
    () =>
      item?.audio
        ? visibleSegments.map((index) => item.segments[index]?.ayah ?? 0).filter(Boolean)
        : [],
    [item, visibleSegments],
  );
  const audio = useAyahSequence(item?.audio?.surah ?? 0, audioAyahs);

  // The one animation: the next element slides in a little and fades in.
  const fade = useRef(new Animated.Value(1)).current;
  const shift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return;
    fade.setValue(0);
    shift.setValue(16);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: CHANGE_MS, useNativeDriver: true }),
      Animated.timing(shift, { toValue: 0, duration: CHANGE_MS, useNativeDriver: true }),
    ]).start();
  }, [id, session.position, step, fade, shift, reduceMotion]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    if (!peek) return;
    const timer = setTimeout(() => setPeek(false), PEEK_MS);
    return () => clearTimeout(timer);
  }, [peek]);

  const respond = useCallback(
    (value: Answer) => {
      if (!id || !item) return;
      audio.stop();
      setPeek(false);
      if (!currentStep.whole) {
        // Parts are practice: "remember" moves to the next part, "again" stays.
        void Haptics.selectionAsync().catch(() => undefined);
        if (value === 'remember') setStep((s) => s + 1);
        else {
          fade.setValue(0.3);
          Animated.timing(fade, { toValue: 1, duration: CHANGE_MS, useNativeDriver: true }).start();
        }
        return;
      }
      setUndo({ session, step, id, previous: progress[id], stamp: Date.now() });
      onRate(id, value === 'remember' ? 'know' : 'forgot');
      setSession((s) => answer(s, value));
      void (
        value === 'remember'
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      ).catch(() => undefined);
    },
    [id, item, audio, currentStep, session, step, progress, onRate, fade],
  );

  const takeBack = useCallback(() => {
    if (!undo) return;
    onUndo(undo.id, undo.previous);
    setSession(undo.session);
    setStep(undo.step);
    setUndo(null);
  }, [undo, onUndo]);

  const close = () => {
    audio.stop();
    if (answered && !isFinished(session)) setConfirmExit(true);
    else onClose();
  };

  if (isFinished(session)) {
    const tomorrow = Object.values(progress).filter((entry) => entry.dueDay === today + 1).length;
    const next = buildStudyQueue(progress, request, today, textIds);
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.end}>
          <Text style={[styles.endTitle, { color: colors.textPrimary }]}>
            {t('study.end.title')}
          </Text>
          <Text style={[styles.endLine, { color: colors.textSecondary }]}>
            {t('study.end.seen', { n: summary(session).seen })}
          </Text>
          <Text style={[styles.endLine, { color: colors.textSecondary }]}>
            {tomorrow > 0
              ? t('study.end.tomorrow', { n: tomorrow })
              : t('study.end.nothingTomorrow')}
          </Text>
          <View style={styles.endButtons}>
            {next.length > 0 && (
              <BigButton
                label={t('study.end.more')}
                onPress={() => {
                  setSession(createSession(next));
                  setUndo(null);
                }}
              />
            )}
            <BigButton label={t('study.end.close')} primary onPress={onClose} />
          </View>
          {undo && <UndoLink onPress={takeBack} />}
        </View>
      </SafeAreaView>
    );
  }

  const hidden = layer === HIDDEN && !peek;
  const showTranslit = layer <= 1 || (layer === HIDDEN && peek);
  const showTranslation = layer === 0;
  const progressShare = session.queue.length ? session.position / session.queue.length : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t('study.close')}
          hitSlop={8}
          style={styles.closeButton}
        >
          <Feather name="x" size={22} color={colors.textSecondary} />
        </Pressable>
        <View style={[styles.track, { backgroundColor: colors.divider }]}>
          <View
            style={[
              styles.fill,
              { backgroundColor: colors.accent, width: `${progressShare * 100}%` },
            ]}
          />
        </View>
        <Text style={[styles.kind, { color: colors.textSecondary }]}>
          {item ? t(KIND_LABEL[item.kind]) : ' '}
        </Text>
      </View>

      <SwipeCard
        style={styles.cardArea}
        reduceMotion
        onSwipeRight={item ? () => respond('remember') : undefined}
        onSwipeLeft={item ? () => respond('again') : undefined}
        rightHint={{ label: t('study.remember'), color: colors.accent }}
        leftHint={{ label: t('study.again'), color: colors.textSecondary }}
      >
        <Animated.View
          style={[styles.fillFlex, { opacity: fade, transform: [{ translateX: shift }] }]}
        >
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {state.status === 'loading' && <ActivityIndicator color={colors.textSecondary} />}
            {state.status === 'error' && (
              <Pressable onPress={retry} accessibilityRole="button" style={styles.errorBox}>
                <Text style={[styles.errorText, { color: colors.textSecondary }]}>
                  {t('study.loadError')}
                </Text>
                <Text style={[styles.retry, { color: colors.accent }]}>{t('adhkar.retry')}</Text>
              </Pressable>
            )}
            {item && (
              <>
                {parts.length > 1 && (
                  <Text style={[styles.partLabel, { color: colors.textSecondary }]}>
                    {currentStep.whole
                      ? t('study.part.whole')
                      : currentStep.parts.length === 1
                        ? t('study.part.one', { n: currentStep.parts[0] + 1, total: parts.length })
                        : t('study.part.joined', { n: currentStep.parts.length })}
                  </Text>
                )}

                {hidden ? (
                  <Pressable
                    onPress={() => setPeek(true)}
                    accessibilityRole="button"
                    accessibilityLabel={t('study.peekA11y')}
                    style={styles.recall}
                  >
                    <Text style={[styles.recallWord, { color: colors.textSecondary }]}>
                      {t('study.recall')}
                    </Text>
                    <Text style={[styles.recallHint, { color: colors.textSecondary }]}>
                      {t('study.peekHint')}
                    </Text>
                  </Pressable>
                ) : (
                  <Text selectable={false} style={[styles.arabic, { color: colors.textPrimary }]}>
                    {parts.length > 1 && !currentStep.whole
                      ? currentStep.parts.map((part) => parts[part]?.words.join(' ')).join(' ')
                      : visibleSegments.map((index, position) => {
                          const segment = item.segments[index];
                          const lit = audio.playing === position;
                          return (
                            <Text key={index} style={lit ? { color: colors.accent } : undefined}>
                              {segment.arabic}
                              {segment.ayah ? (
                                <Text style={{ color: colors.accent }}> ﴿{segment.ayah}﴾ </Text>
                              ) : null}
                            </Text>
                          );
                        })}
                  </Text>
                )}

                {showTranslit &&
                  visibleSegments.some((index) => item.segments[index]?.translit) && (
                    <Text style={[styles.translit, { color: colors.textSecondary }]}>
                      {visibleSegments
                        .map((index) => item.segments[index]?.translit)
                        .filter(Boolean)
                        .map((line) => displayTranslit(line as string))
                        .join(' · ')}
                    </Text>
                  )}

                {showTranslation && (
                  <AnnotatedText style={[styles.translation, { color: colors.textSecondary }]}>
                    {visibleSegments
                      .map((index) => {
                        const segment = item.segments[index];
                        return (
                          (visibleSegments.length > 1 && segment.ayah ? `(${segment.ayah}) ` : '') +
                          segment.translation
                        );
                      })
                      .join(' ')}
                  </AnnotatedText>
                )}

                <Text style={[styles.source, { color: colors.textSecondary }]}>{item.source}</Text>
              </>
            )}
          </ScrollView>
        </Animated.View>
      </SwipeCard>

      <View style={styles.panel}>
        <View style={styles.tools}>
          {item?.audio && (
            <QuietButton
              icon={audio.playing !== null ? 'square' : 'play'}
              label={
                audio.failed
                  ? t('study.noSound')
                  : audio.playing !== null
                    ? t('study.stop')
                    : t('study.listen')
              }
              onPress={() => (audio.playing !== null ? audio.stop() : audio.play())}
            />
          )}
          <QuietButton
            icon="layers"
            label={t(LAYERS[layer])}
            onPress={() => {
              setPeek(false);
              setLayer((value) => (value + 1) % LAYERS.length);
            }}
            accessibilityLabel={t('study.layersA11y', { current: t(LAYERS[layer]) })}
          />
        </View>
        <View style={styles.answers}>
          <BigButton
            label={t('study.again')}
            icon="rotate-ccw"
            onPress={() => respond('again')}
            disabled={!item}
          />
          <BigButton
            label={t('study.remember')}
            icon="check"
            primary
            onPress={() => respond('remember')}
            disabled={!item}
          />
        </View>
        <View style={styles.undoSlot}>{undo && <UndoLink onPress={takeBack} />}</View>
      </View>

      {confirmExit && (
        <View
          style={[
            styles.confirm,
            { backgroundColor: colors.background, borderColor: colors.divider },
          ]}
        >
          <Text style={[styles.confirmText, { color: colors.textPrimary }]}>
            {t('study.exitQuestion')}
          </Text>
          <View style={styles.answers}>
            <BigButton label={t('study.stay')} onPress={() => setConfirmExit(false)} />
            <BigButton label={t('study.exit')} primary onPress={onClose} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

function QuietButton({
  icon,
  label,
  onPress,
  accessibilityLabel,
}: {
  icon: 'play' | 'square' | 'layers';
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.quiet,
        { backgroundColor: colors.surface },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Feather name={icon} size={16} color={colors.textPrimary} />
      <Text style={[styles.quietText, { color: colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

function BigButton({
  label,
  icon,
  primary,
  onPress,
  disabled,
}: {
  label: string;
  icon?: 'check' | 'rotate-ccw';
  primary?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.big,
        { backgroundColor: primary ? colors.textPrimary : colors.surface },
        disabled && { opacity: 0.4 },
        pressed && { opacity: 0.85 },
      ]}
    >
      {icon && (
        <Feather name={icon} size={18} color={primary ? colors.background : colors.textPrimary} />
      )}
      <Text style={[styles.bigText, { color: primary ? colors.background : colors.textPrimary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function UndoLink({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.undo, pressed && { opacity: 0.5 }]}
    >
      <Feather name="corner-up-left" size={15} color={colors.textSecondary} />
      <Text style={[styles.undoText, { color: colors.textSecondary }]}>{t('study.undo')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    paddingHorizontal: screenPadding,
    minHeight: 52,
  },
  closeButton: { width: 36, height: 44, justifyContent: 'center' },
  track: { flex: 1, height: 3, borderRadius: 1.5, overflow: 'hidden' },
  fill: { height: 3, borderRadius: 1.5 },
  kind: { fontSize: 13, minWidth: 44, textAlign: 'right' },
  cardArea: { flex: 1 },
  fillFlex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding + spacing.sm,
    paddingVertical: spacing.xl,
    rowGap: spacing.md,
  },
  partLabel: { fontSize: 13, textAlign: 'center', letterSpacing: 0.2 },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 34,
    lineHeight: 68,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  translit: { fontSize: 18, lineHeight: 26, fontStyle: 'italic' },
  translation: { fontSize: 16, lineHeight: 24, opacity: 0.85 },
  source: { fontSize: 12, lineHeight: 16, marginTop: spacing.xs },
  recall: { minHeight: 200, alignItems: 'center', justifyContent: 'center', rowGap: spacing.sm },
  recallWord: { fontSize: 26, fontWeight: '300', letterSpacing: 0.5 },
  recallHint: { fontSize: 13 },
  errorBox: { alignItems: 'center', rowGap: spacing.sm },
  errorText: { fontSize: 15, textAlign: 'center' },
  retry: { fontSize: 15, fontWeight: '600' },
  panel: { paddingHorizontal: screenPadding, paddingBottom: spacing.sm, rowGap: spacing.md },
  tools: { flexDirection: 'row', justifyContent: 'center', columnGap: spacing.sm },
  quiet: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
  },
  quietText: { fontSize: 14 },
  answers: { flexDirection: 'row', columnGap: spacing.sm },
  big: {
    flex: 1,
    minHeight: 60,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
  },
  bigText: { fontSize: 17, fontWeight: '600' },
  undoSlot: { minHeight: 32, justifyContent: 'center' },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 6,
    minHeight: 32,
  },
  undoText: { fontSize: 14 },
  end: { flex: 1, justifyContent: 'center', paddingHorizontal: screenPadding, rowGap: spacing.sm },
  endTitle: { fontSize: 26, fontWeight: '600', marginBottom: spacing.sm },
  endLine: { fontSize: 17, lineHeight: 24 },
  endButtons: { flexDirection: 'row', columnGap: spacing.sm, marginTop: spacing.xl },
  confirm: {
    position: 'absolute',
    left: screenPadding,
    right: screenPadding,
    bottom: spacing.xl,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    rowGap: spacing.md,
  },
  confirmText: { fontSize: 17, lineHeight: 24 },
});
