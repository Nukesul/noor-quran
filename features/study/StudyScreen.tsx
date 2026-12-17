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
import { useMemoTexts } from '../../hooks/MemoTextsProvider';
import { useTranslation, type TranslationKey } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { dayNumber, type AyahProgress, type Rating } from '../../services/hifz/schedule';
import { partsFromSegments } from '../../services/memo/parts';
import { displayTranslit } from '../../services/quran/translitDisplay';
import { buildStudyQueue, refFromId, type StudyRequest } from '../../services/study/queue';
import {
  chooseWord,
  createRecall,
  pickOptions,
  ratingFromMistakes,
  type RecallState,
} from '../../services/study/recall';
import {
  answer,
  createSession,
  current,
  isFinished,
  summary,
  type Session,
} from '../../services/study/session';
import { LONG_ITEM_WORDS } from '../../services/study/steps';
import { firstLetterCue } from '../../services/study/words';
import {
  ARABIC_FONT,
  SERIF_FONT,
  SERIF_SEMI,
  screenPadding,
  spacing,
  useColors,
} from '../../theme';
import { useReduceMotion } from '../hifz/useReduceMotion';
import { useSelfRecording } from './useSelfRecording';
import { useStudyItem, type StudyItem } from './useStudyItem';
import { useWordRecitation } from './useWordRecitation';

interface StudyScreenProps {
  request: StudyRequest;
  progress: HifzProgressMap;
  onRate: (id: string, rating: Rating) => void;
  onUndo: (id: string, previous: AyahProgress | undefined) => void;
  onClose: () => void;
}

type Phase = 'listen' | 'recall' | 'say';

const KIND_LABEL: Record<StudyItem['kind'], TranslationKey> = {
  ayah: 'study.kind.ayah',
  dua: 'study.kind.dua',
  hadith: 'study.kind.hadith',
  text: 'study.kind.text',
};

const OPTIONS = 3;
const UNDO_MS = 4000;
const CHANGE_MS = 220;

/** Every word of the item in order, with its transliteration when known. */
interface FlatWord {
  text: string;
  translit: string | null;
  /** Where it is: which ayah of the item, which word of the ayah. */
  segment: number;
  index: number;
}

function flatten(item: StudyItem): FlatWord[] {
  return item.segments.flatMap((segment, s) =>
    segment.words.map((text, index) => ({
      text,
      translit: segment.wordTranslit?.[index] ?? null,
      segment: s,
      index,
    })),
  );
}

/**
 * Rounds of Recall, as word positions. A short item is one round. A long one
 * (Ayat al-Kursi, the qunut) is first recalled part by part, then whole —
 * but only when it is new; a review goes straight to the whole.
 */
function recallRounds(item: StudyItem, count: number, isNew: boolean): number[][] {
  const whole = Array.from({ length: count }, (_, index) => index);
  if (!isNew || count <= LONG_ITEM_WORDS) return [whole];
  const parts = partsFromSegments(item.segments.map((segment) => segment.words.join(' ')));
  const total = parts.reduce((sum, part) => sum + part.words.length, 0);
  if (parts.length <= 1 || total !== count) return [whole];
  let start = 0;
  const ranges = parts.map((part) => {
    const range = part.words.map((_, k) => start + k);
    start += part.words.length;
    return range;
  });
  return [...ranges, whole];
}

interface UndoRecord {
  session: Session;
  id: string;
  previous: AyahProgress | undefined;
}

/**
 * The study screen: Listen → Recall → Say.
 *
 * Listen: the reciter, each word lit as it sounds; tap a word to hear it alone.
 * Recall: the text is hidden; choose the next word from real ones. The app
 *   knows the order, so it never misjudges — and the next review is set by
 *   the mistakes, not by a "remember" button.
 * Say: only the first letter of each word is left; recite aloud, tap a letter
 *   to see the word, record yourself and listen next to the reciter.
 * A new item gets all three; a review starts at Recall.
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
  const [undo, setUndo] = useState<UndoRecord | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);

  const id = current(session);
  const ref = id ? refFromId(id, textIds) : null;
  const { state, retry } = useStudyItem(ref);
  const item = state.status === 'ready' ? state.item : null;

  useEffect(() => {
    if (id && !ref) setSession((value) => answer(value, 'remember'));
  }, [id, ref]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  const finishItem = useCallback(
    (mistakes: number) => {
      if (!id) return;
      const rating = ratingFromMistakes(mistakes);
      setUndo({ session, id, previous: progress[id] });
      onRate(id, rating);
      setSession((value) => answer(value, rating === 'forgot' ? 'again' : 'remember'));
    },
    [id, session, progress, onRate],
  );

  const takeBack = useCallback(() => {
    if (!undo) return;
    onUndo(undo.id, undo.previous);
    setSession(undo.session);
    setUndo(null);
  }, [undo, onUndo]);

  const close = () => {
    if (session.position > 0 && !isFinished(session)) setConfirmExit(true);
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
          <View style={styles.row}>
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

  const share = session.queue.length ? session.position / session.queue.length : 0;
  // Seen earlier in this session (a requeue) or already in the schedule: a review.
  const isNew = !!id && !progress[id] && !session.queue.slice(0, session.position).includes(id);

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
            style={[styles.fill, { backgroundColor: colors.accent, width: `${share * 100}%` }]}
          />
        </View>
        <Text
          style={[
            styles.kind,
            { color: colors.textSecondary, backgroundColor: item ? colors.surface : 'transparent' },
          ]}
        >
          {item ? t(KIND_LABEL[item.kind]) : ' '}
        </Text>
      </View>

      {state.status === 'loading' && (
        <ActivityIndicator style={styles.loading} color={colors.textSecondary} />
      )}
      {state.status === 'error' && (
        <Pressable onPress={retry} accessibilityRole="button" style={styles.errorBox}>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            {t('study.loadError')}
          </Text>
          <Text style={[styles.retry, { color: colors.accent }]}>{t('adhkar.retry')}</Text>
        </Pressable>
      )}
      {item && id && (
        <ItemFlow
          key={`${id}:${session.position}`}
          item={item}
          isNew={isNew}
          reduceMotion={reduceMotion}
          onDone={finishItem}
        />
      )}

      <View style={styles.undoSlot}>{undo && <UndoLink onPress={takeBack} />}</View>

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
          <View style={styles.row}>
            <BigButton label={t('study.stay')} onPress={() => setConfirmExit(false)} />
            <BigButton label={t('study.exit')} primary onPress={onClose} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

/** One item through its phases. Remounted for every item, so nothing leaks between them. */
function ItemFlow({
  item,
  isNew,
  reduceMotion,
  onDone,
}: {
  item: StudyItem;
  isNew: boolean;
  reduceMotion: boolean;
  onDone: (mistakes: number) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const words = useMemo(() => flatten(item), [item]);
  const pool = useMemo(
    () => (item.pool.length > 0 ? item.pool : words.map((word) => word.text)),
    [item, words],
  );
  const rounds = useMemo(
    () => recallRounds(item, words.length, isNew),
    [item, words.length, isNew],
  );
  const timings = useMemo(() => item.segments.map((segment) => segment.timings), [item]);

  const [phase, setPhase] = useState<Phase>(isNew ? 'listen' : 'recall');
  const [round, setRound] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  const audio = useWordRecitation(item.audio?.surah ?? 0, item.audio?.ayahs ?? [], timings);

  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion) return;
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: CHANGE_MS, useNativeDriver: true }).start();
  }, [phase, round, fade, reduceMotion]);

  const go = (next: Phase) => {
    audio.stop();
    setPhase(next);
  };

  // A new ayah plays by itself: listening is the first step, not a button to find.
  useEffect(() => {
    if (phase !== 'listen' || !item.audio) return;
    const timer = setTimeout(audio.playAll, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finishRound = useCallback(
    (roundMistakes: number) => {
      if (round < rounds.length - 1) {
        setRound(round + 1);
        return;
      }
      // Only the whole text counts for the schedule; parts are practice.
      setMistakes(roundMistakes);
      audio.stop();
      setPhase('say');
    },
    [round, rounds.length, audio],
  );

  const hasTimings = timings.some(Boolean);

  return (
    <Animated.View style={[styles.flow, { opacity: fade }]}>
      <PhaseLine phase={phase} isNew={isNew} />

      {phase === 'listen' && (
        <>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              <ArabicWords item={item} playing={audio.playing} onWord={audio.playWord} />
              {item.segments.some((segment) => segment.translit) && (
                <Text style={[styles.translit, { color: colors.textSecondary }]}>
                  {item.segments
                    .map((segment) => (segment.translit ? displayTranslit(segment.translit) : ''))
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              )}
            </View>
            <AnnotatedText style={[styles.translation, { color: colors.textSecondary }]}>
              {item.segments
                .map(
                  (segment) =>
                    (item.segments.length > 1 && segment.ayah ? `(${segment.ayah}) ` : '') +
                    segment.translation,
                )
                .join(' ')}
            </AnnotatedText>
            <Text style={[styles.source, { color: colors.textSecondary }]}>{item.source}</Text>
          </ScrollView>
          <View style={styles.panel}>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              {item.audio
                ? hasTimings
                  ? t('study.listen.hintWords')
                  : t('study.listen.hint')
                : t('study.read.hint')}
            </Text>
            <View style={styles.row}>
              {item.audio && (
                <BigButton
                  icon={audio.playing ? 'square' : 'play'}
                  label={
                    audio.failed
                      ? t('study.noSound')
                      : audio.playing
                        ? t('study.stop')
                        : t('study.listen')
                  }
                  onPress={() => (audio.playing ? audio.stop() : audio.playAll())}
                />
              )}
              <BigButton label={t('study.next')} primary onPress={() => go('recall')} />
            </View>
          </View>
        </>
      )}

      {phase === 'recall' && (
        <RecallRound
          key={round}
          words={words}
          positions={rounds[round]}
          pool={pool}
          label={
            rounds.length > 1
              ? round === rounds.length - 1
                ? t('study.part.whole')
                : t('study.part.round', { n: round + 1, total: rounds.length })
              : null
          }
          translation={item.segments.map((segment) => segment.translation).join(' ')}
          onSpeak={
            hasTimings
              ? (word) => {
                  if (item.segments[word.segment]?.timings)
                    audio.playWord(word.segment, word.index);
                }
              : undefined
          }
          onFinish={finishRound}
        />
      )}

      {phase === 'say' && (
        <SayStep
          item={item}
          words={words}
          audio={audio}
          mistakes={mistakes}
          onDone={() => onDone(mistakes)}
        />
      )}
    </Animated.View>
  );
}

function PhaseLine({ phase, isNew }: { phase: Phase; isNew: boolean }) {
  const { t } = useTranslation();
  const colors = useColors();
  const phases: Phase[] = isNew ? ['listen', 'recall', 'say'] : ['recall', 'say'];
  const label: Record<Phase, TranslationKey> = {
    listen: 'study.phase.listen',
    recall: 'study.phase.recall',
    say: 'study.phase.say',
  };
  const current = phases.indexOf(phase);
  return (
    <View style={styles.phases}>
      {phases.map((entry, index) => {
        const active = index === current;
        const done = index < current;
        return (
          <View
            key={entry}
            style={[styles.phase, active && { backgroundColor: colors.textPrimary }]}
          >
            <View
              style={[
                styles.phaseMark,
                {
                  backgroundColor: active
                    ? colors.background
                    : done
                      ? colors.accent
                      : 'transparent',
                  borderColor: active || done ? 'transparent' : colors.divider,
                },
              ]}
            >
              {done ? (
                <Feather name="check" size={12} color={colors.onAccent} />
              ) : (
                <Text
                  style={[
                    styles.phaseNumber,
                    { color: active ? colors.textPrimary : colors.textSecondary },
                  ]}
                >
                  {index + 1}
                </Text>
              )}
            </View>
            <Text
              style={[
                styles.phaseText,
                {
                  color: active
                    ? colors.background
                    : done
                      ? colors.textPrimary
                      : colors.textSecondary,
                },
              ]}
            >
              {t(label[entry])}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** The Arabic word by word: a word with a known timing can be tapped to hear it; the sounding word is lit. */
function ArabicWords({
  item,
  playing,
  onWord,
}: {
  item: StudyItem;
  playing: { ayah: number; word: number | null } | null;
  onWord: (segment: number, word: number) => void;
}) {
  const colors = useColors();
  return (
    <Text style={[styles.arabic, { color: colors.textPrimary }]}>
      {item.segments.map((segment, s) => (
        <Text key={s}>
          {segment.words.map((word, w) => (
            <Text
              key={w}
              onPress={segment.timings ? () => onWord(s, w) : undefined}
              style={
                playing?.ayah === s && playing.word === w ? { color: colors.accent } : undefined
              }
            >
              {word}{' '}
            </Text>
          ))}
          {segment.ayah ? <Text style={{ color: colors.accent }}>﴿{segment.ayah}﴾ </Text> : null}
        </Text>
      ))}
    </Text>
  );
}

/** Recall: the next word from a few real ones, until the round's words are all in place. */
function RecallRound({
  words,
  positions,
  pool,
  label,
  translation,
  onSpeak,
  onFinish,
}: {
  words: FlatWord[];
  positions: number[];
  pool: string[];
  label: string | null;
  translation: string;
  /** Plays one word in the reciter's voice; absent where there is no recording. */
  onSpeak?: (word: FlatWord) => void;
  onFinish: (mistakes: number) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const roundWords = useMemo(
    () => positions.map((position) => words[position]),
    [positions, words],
  );
  const [state, setState] = useState<RecallState>(() =>
    createRecall(
      roundWords.map((word) => word.text),
      1,
    ),
  );
  const [wrong, setWrong] = useState<string[]>([]);
  const [showMeaning, setShowMeaning] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;

  const correct = roundWords[state.position];
  // New options only when the place changes, not after a wrong tap.
  const options = useMemo(
    () => (correct ? pickOptions(correct.text, pool, OPTIONS) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.position],
  );

  useEffect(() => {
    if (!state.done) return;
    const timer = setTimeout(() => onFinish(state.mistakes), 450);
    return () => clearTimeout(timer);
  }, [state.done, state.mistakes, onFinish]);

  // The given first word sounds as the step opens: recall starts from hearing.
  useEffect(() => {
    if (!onSpeak || !roundWords[0]) return;
    const timer = setTimeout(() => onSpeak(roundWords[0]), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (word: string) => {
    if (state.done) return;
    const next = chooseWord(state, word);
    // Each word sounds as it falls into place — chosen or shown after two misses.
    if (next.position > state.position) onSpeak?.(roundWords[state.position]);
    const right = next.mistakes === state.mistakes;
    if (right) {
      void Haptics.selectionAsync().catch(() => undefined);
      setWrong([]);
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
        () => undefined,
      );
      // Two misses reveal the word and move on: the wrong marks go with the place.
      setWrong(next.position === state.position ? [...wrong, word] : []);
      shake.setValue(0);
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -1, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
    }
    setState(next);
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {label && <Text style={[styles.partLabel, { color: colors.textSecondary }]}>{label}</Text>}
        <View style={[styles.card, styles.cardTall, { backgroundColor: colors.surface }]}>
          <Text style={[styles.arabic, { color: colors.textPrimary }]}>
            {roundWords.slice(0, state.position).map((word, index) => (
              <Text
                key={index}
                onPress={onSpeak ? () => onSpeak(word) : undefined}
                style={state.revealed.includes(index) ? { color: colors.textSecondary } : undefined}
              >
                {word.text}{' '}
              </Text>
            ))}
            {!state.done && <Text style={{ color: colors.textSecondary }}>…</Text>}
          </Text>
        </View>
        {showMeaning ? (
          <AnnotatedText style={[styles.translation, { color: colors.textSecondary }]}>
            {translation}
          </AnnotatedText>
        ) : (
          <Pressable onPress={() => setShowMeaning(true)} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.quietLink, { color: colors.textSecondary }]}>
              {t('study.recall.showMeaning')}
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <View style={styles.panel}>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {state.done ? t('study.recall.done') : t('study.recall.question')}
        </Text>
        <Animated.View
          style={[
            styles.options,
            {
              transform: [
                { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }) },
              ],
            },
          ]}
        >
          {!state.done &&
            options.map((option) => {
              const isWrong = wrong.includes(option);
              return (
                <Pressable
                  key={option}
                  onPress={() => choose(option)}
                  disabled={isWrong}
                  accessibilityRole="button"
                  accessibilityLabel={option}
                  style={({ pressed }) => [
                    styles.option,
                    { backgroundColor: colors.surface },
                    isWrong && styles.optionWrong,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={[styles.optionArabic, { color: colors.textPrimary }]}>{option}</Text>
                </Pressable>
              );
            })}
        </Animated.View>
        <Text style={[styles.mistakes, { color: colors.textSecondary }]}>
          {state.mistakes > 0 ? t('study.recall.mistakes', { n: state.mistakes }) : ' '}
        </Text>
      </View>
    </>
  );
}

/** Say: only first letters; recite aloud, open words by tapping, record and compare. */
function SayStep({
  item,
  words,
  audio,
  mistakes,
  onDone,
}: {
  item: StudyItem;
  words: FlatWord[];
  audio: ReturnType<typeof useWordRecitation>;
  mistakes: number;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const recording = useSelfRecording(item.source);
  const rating = ratingFromMistakes(mistakes);
  const allOpen = open.size === words.length;

  const toggle = (index: number) =>
    setOpen((value) => {
      const next = new Set(value);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.sayIntro, { color: colors.textSecondary }]}>
          {t('study.say.intro')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.arabic, { color: colors.textPrimary }]}>
            {words.map((word, index) => (
              <Text
                key={index}
                onPress={() => toggle(index)}
                style={open.has(index) ? undefined : { color: colors.accent }}
              >
                {open.has(index) ? word.text : `${firstLetterCue(word.text)}…`}{' '}
              </Text>
            ))}
          </Text>
        </View>
        <Pressable
          onPress={() => setOpen(allOpen ? new Set() : new Set(words.map((_, index) => index)))}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Text style={[styles.quietLink, { color: colors.textSecondary }]}>
            {allOpen ? t('study.say.hideAll') : t('study.say.showAll')}
          </Text>
        </Pressable>
        <Text style={[styles.result, { color: colors.textSecondary }]}>
          {rating === 'know'
            ? t('study.result.clean')
            : rating === 'unsure'
              ? t('study.result.few', { n: mistakes })
              : t('study.result.again', { n: mistakes })}
        </Text>
      </ScrollView>

      <View style={styles.panel}>
        <View style={styles.rowWrap}>
          {!recording.denied && (
            <SmallButton
              icon={recording.recording ? 'square' : 'mic'}
              label={recording.recording ? t('study.say.stopRecording') : t('study.say.record')}
              onPress={() => (recording.recording ? recording.stop() : recording.start())}
              active={recording.recording}
            />
          )}
          {recording.hasRecording && !recording.recording && (
            <SmallButton icon="user" label={t('study.say.mine')} onPress={recording.playBack} />
          )}
          {item.audio && (
            <SmallButton
              icon="volume-2"
              label={audio.failed ? t('study.noSound') : t('study.say.reciter')}
              onPress={() => (audio.playing ? audio.stop() : audio.playAll())}
            />
          )}
        </View>
        {recording.denied && (
          <Text style={[styles.hint, { color: colors.textSecondary }]}>
            {t('study.say.micDenied')}
          </Text>
        )}
        <View style={styles.row}>
          <BigButton
            label={t('study.next')}
            primary
            onPress={() => {
              audio.stop();
              if (recording.recording) recording.stop();
              onDone();
            }}
          />
        </View>
      </View>
    </>
  );
}

function SmallButton({
  icon,
  label,
  onPress,
  active,
}: {
  icon: 'mic' | 'square' | 'user' | 'volume-2';
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.small,
        { backgroundColor: active ? colors.accent : colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <Feather name={icon} size={16} color={active ? colors.onAccent : colors.textPrimary} />
      <Text style={[styles.smallText, { color: active ? colors.onAccent : colors.textPrimary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function BigButton({
  label,
  icon,
  primary,
  onPress,
}: {
  label: string;
  icon?: 'play' | 'square';
  primary?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.big,
        { backgroundColor: primary ? colors.textPrimary : colors.surface },
        pressed && styles.pressed,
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
      style={({ pressed }) => [styles.undo, pressed && styles.pressed]}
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
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  kind: {
    fontSize: 13,
    minWidth: 44,
    textAlign: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  loading: { flex: 1 },
  errorBox: { flex: 1, alignItems: 'center', justifyContent: 'center', rowGap: spacing.sm },
  errorText: { fontSize: 15, textAlign: 'center', paddingHorizontal: screenPadding },
  retry: { fontSize: 15, fontWeight: '600' },
  flow: { flex: 1 },
  phases: {
    flexDirection: 'row',
    justifyContent: 'center',
    columnGap: spacing.xs,
    paddingTop: spacing.xs,
  },
  phase: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    paddingLeft: 5,
    paddingRight: 12,
    minHeight: 32,
    borderRadius: 16,
  },
  phaseMark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseNumber: { fontSize: 12, fontWeight: '700' },
  phaseText: { fontFamily: SERIF_SEMI, fontSize: 15 },
  // Room for the line to grow word by word without the layout jumping.
  cardTall: { minHeight: 108, justifyContent: 'center' },
  card: {
    borderRadius: 22,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    rowGap: spacing.sm,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding + spacing.sm,
    paddingVertical: spacing.lg,
    rowGap: spacing.md,
  },
  partLabel: { fontSize: 14, textAlign: 'center' },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 34,
    lineHeight: 68,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  translit: { fontSize: 17, lineHeight: 25, fontStyle: 'italic' },
  translation: { fontSize: 16, lineHeight: 24 },
  source: { fontSize: 13, lineHeight: 18 },
  quietLink: { fontSize: 15, textDecorationLine: 'underline', textAlign: 'center' },
  sayIntro: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  result: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  panel: { paddingHorizontal: screenPadding, paddingBottom: spacing.xs, rowGap: spacing.sm },
  hint: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  row: { flexDirection: 'row', columnGap: spacing.sm, justifyContent: 'center' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  options: { rowGap: spacing.sm },
  option: {
    minHeight: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
  },
  optionWrong: { opacity: 0.3 },
  optionArabic: { fontFamily: ARABIC_FONT, fontSize: 28, lineHeight: 52 },
  mistakes: { fontSize: 14, textAlign: 'center', minHeight: 20 },
  pressed: { opacity: 0.7 },
  small: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
  },
  smallText: { fontSize: 15 },
  big: {
    flex: 1,
    minHeight: 58,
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
  endTitle: { fontFamily: SERIF_FONT, fontSize: 26, marginBottom: spacing.sm },
  endLine: { fontSize: 17, lineHeight: 24 },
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
