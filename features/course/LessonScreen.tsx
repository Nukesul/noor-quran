import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation } from '../../locales';
import type { AppLanguage } from '../../locales/types';
import { LESSONS, LETTERS, MARKS, RULES } from '../../services/course/content';
import {
  answerExercise,
  buildLesson,
  createRun,
  highlight,
  isScored,
  nextLesson,
  rightAnswer,
  runFinished,
  worthRepeating,
  wordsOfSpan,
  type CourseAyah,
  type Exercise,
  type Run,
  type Scored,
  type Target,
  type WordRef,
} from '../../services/course/engine';
import {
  ARABIC_FONT,
  centeredArabic,
  SERIF_FONT,
  screenPadding,
  spacing,
  useColors,
} from '../../theme';
import { ColoredArabic, type ColorRange } from './ColoredArabic';
import { COURSE_DATA, courseAyah } from './courseData';
import { saveLessonResult, useCourseProgress } from './courseStore';
import { letterInfo, ruleColor, targetFromKey, targetName } from './labels';
import { useClip, wordsClip, type ClipPlayer } from './useClip';

const RIGHT = '#3E8E5A';
const WRONG = '#C0504D';
const AUTO_NEXT_MS = 700;

interface LessonScreenProps {
  lessonId: string;
  onNext: (id: string) => void;
  onClose: () => void;
}

/** One lesson: exercises one by one, every answer checked by the app. */
export function LessonScreen({ lessonId, onNext, onClose }: LessonScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const progress = useCourseProgress();
  const lesson = LESSONS.find((item) => item.id === lessonId) ?? LESSONS[0];
  const audio = useClip();

  // Built once per opening; earlier mistakes come first as a warm-up.
  const [run, setRun] = useState<Run | null>(null);
  useEffect(() => {
    if (!progress || run) return;
    setRun(createRun(buildLesson(lesson, COURSE_DATA, Math.random, progress.weak, LETTERS)));
  }, [progress, run, lesson]);

  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (run && runFinished(run) && !saved) {
      saveLessonResult(lesson.id, { wrong: run.wrong, right: run.right });
      setSaved(true);
    }
  }, [run, saved, lesson.id]);

  if (!run)
    return <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} />;

  const exercise = run.queue[run.position];
  const share = run.queue.length ? run.position / run.queue.length : 0;

  const advance = (correct: boolean) => {
    audio.stop();
    setRun((value) => (value ? answerExercise(value, correct) : value));
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <Tap
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('course.close')}
          hitSlop={8}
          style={styles.close}
        >
          <Feather name="x" size={22} color={colors.textSecondary} />
        </Tap>
        <View style={[styles.track, { backgroundColor: colors.divider }]}>
          <View
            style={[styles.fill, { backgroundColor: colors.accent, width: `${share * 100}%` }]}
          />
        </View>
      </View>

      {exercise ? (
        <ExerciseView key={`${run.position}`} exercise={exercise} audio={audio} onDone={advance} />
      ) : (
        <EndCard
          run={run}
          onAgain={() => onNext(lesson.id)}
          onNext={() => {
            const next = progress ? nextLesson(progress, LESSONS) : null;
            if (next) onNext(next.id);
            else onClose();
          }}
          onClose={onClose}
        />
      )}
    </SafeAreaView>
  );
}

function ExerciseView({
  exercise,
  audio,
  onDone,
}: {
  exercise: Exercise;
  audio: ClipPlayer;
  onDone: (correct: boolean) => void;
}) {
  if (exercise.kind === 'intro')
    return <Intro exercise={exercise} audio={audio} onDone={() => onDone(true)} />;
  if (exercise.kind === 'readThenHear')
    return <ReadThenHear exercise={exercise} audio={audio} onDone={() => onDone(true)} />;
  return <Question exercise={exercise} audio={audio} onDone={onDone} />;
}

/** Colour ranges for a target inside a word. */
function wordRanges(word: string, target: Target | null, color: string): ColorRange[] {
  if (!target) return [];
  return highlight(word, target).map(([start, end]) => ({ start, end, color }));
}

function ayahOf(ref: { surah: number; ayah: number }): CourseAyah {
  return courseAyah(ref.surah, ref.ayah)!;
}

/** The tajweed colours of an ayah, for the given rules. */
function ruleRanges(ayah: CourseAyah, rules: readonly string[]): ColorRange[] {
  return ayah.spans
    .filter((span) => rules.includes(span.rule))
    .map((span) => ({ start: span.start, end: span.end, color: ruleColor(span.rule) }));
}

function Intro({
  exercise,
  audio,
  onDone,
}: {
  exercise: Extract<Exercise, { kind: 'intro' }>;
  audio: ClipPlayer;
  onDone: () => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const { target } = exercise;
  const letter = target.type === 'letter' ? letterInfo(target.id) : undefined;
  const what =
    target.type === 'mark'
      ? MARKS.find((mark) => mark.id === target.id)?.what[language]
      : target.type === 'rule'
        ? RULES.find((rule) => rule.id === target.id)?.what[language]
        : letter?.sound[language];
  const ayah = exercise.ayah ? ayahOf(exercise.ayah) : null;
  const color = target.type === 'rule' ? ruleColor(target.id) : colors.accent;

  return (
    <>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text
          style={[styles.kicker, { color: colors.textSecondary, backgroundColor: colors.surface }]}
        >
          {t('course.new')}
        </Text>
        {letter && (
          <Text
            style={[
              styles.bigLetter,
              centeredArabic(110, 'letter', letter.char),
              { color: colors.textPrimary },
            ]}
          >
            {letter.char}
          </Text>
        )}
        <Text style={[styles.introName, { color: colors.textPrimary }]}>
          {targetName(target, language)}
        </Text>
        {what && <Text style={[styles.introWhat, { color: colors.textSecondary }]}>{what}</Text>}
        {letter && !letter.joinsForward && (
          <Text style={[styles.introWhat, { color: colors.textSecondary }]}>
            {t('course.noJoin')}
          </Text>
        )}

        {ayah && (
          <ColoredArabic
            text={ayah.text}
            ranges={ruleRanges(ayah, [target.id])}
            style={[styles.ayah, { color: colors.textPrimary }]}
            inline={false}
            onPress={() => audio.play({ surah: ayah.surah, ayah: ayah.ayah })}
          />
        )}

        <Text style={[styles.examplesLabel, { color: colors.textSecondary }]}>
          {t('course.tapToHear')}
        </Text>
        <View style={styles.chips}>
          {exercise.examples.map((ref) => (
            <WordChip
              key={`${ref.surah}:${ref.ayah}:${ref.index}`}
              word={ref.word}
              ranges={
                target.type === 'rule'
                  ? spanRangesInWord(ayahOf(ref), target.id, ref.index)
                  : wordRanges(ref.word, target, color)
              }
              playing={isPlaying(audio, ref)}
              onPress={() => audio.play(wordsClip(ayahOf(ref), ref.index))}
            />
          ))}
        </View>
      </ScrollView>
      <Footer>
        <BigButton label={t('course.continue')} primary onPress={onDone} />
      </Footer>
    </>
  );
}

function isPlaying(audio: ClipPlayer, ref: WordRef): boolean {
  const clip = audio.clip;
  if (!clip || clip.surah !== ref.surah || clip.ayah !== ref.ayah) return false;
  const timing = courseAyah(ref.surah, ref.ayah)?.timings?.[ref.index];
  return !!timing && audio.ms >= timing[0] && audio.ms < timing[1];
}

function ReadThenHear({
  exercise,
  audio,
  onDone,
}: {
  exercise: Extract<Exercise, { kind: 'readThenHear' }>;
  audio: ClipPlayer;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const ayah = ayahOf(exercise);
  const [heard, setHeard] = useState(false);
  const playingWord = ayah.words.findIndex((_, index) =>
    isPlaying(audio, { ...exercise, index, word: '' }),
  );
  const ranges = ruleRanges(ayah, exercise.rules);

  return (
    <>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text
          style={[styles.kicker, { color: colors.textSecondary, backgroundColor: colors.surface }]}
        >
          {t('course.readYourself')}
        </Text>
        <View style={styles.ayahWords}>
          {ayah.words.map((word, index) => {
            const offset = ayah.words.slice(0, index).reduce((sum, w) => sum + w.length + 1, 0);
            const own = ranges
              .filter((range) => range.start < offset + word.length && range.end > offset)
              .map((range) => ({
                start: Math.max(0, range.start - offset),
                end: Math.min(word.length, range.end - offset),
                color: range.color,
              }));
            return (
              <Tap key={index} onPress={() => audio.play(wordsClip(ayah, index))} hitSlop={2}>
                <ColoredArabic
                  text={word}
                  ranges={own}
                  style={[
                    styles.ayahWord,
                    { color: playingWord === index ? colors.accent : colors.textPrimary },
                  ]}
                />
              </Tap>
            );
          })}
          <ArabicText inline style={[styles.ayahWord, { color: colors.accent }]}>
            ﴿{ayah.ayah}﴾
          </ArabicText>
        </View>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('course.readHint')}</Text>
      </ScrollView>
      <Footer>
        <BigButton
          icon={audio.clip ? 'square' : 'play'}
          label={
            audio.failed ? t('course.noSound') : audio.clip ? t('course.stop') : t('course.listen')
          }
          onPress={() => {
            setHeard(true);
            if (audio.clip) audio.stop();
            else audio.play({ surah: ayah.surah, ayah: ayah.ayah });
          }}
        />
        <BigButton label={t('course.continue')} primary={heard || audio.failed} onPress={onDone} />
      </Footer>
    </>
  );
}

function Question({
  exercise,
  audio,
  onDone,
}: {
  exercise: Scored;
  audio: ClipPlayer;
  onDone: (correct: boolean) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const [chosen, setChosen] = useState<number | null>(null);
  const correct = chosen !== null && rightAnswer(exercise, chosen);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const heard =
    exercise.kind === 'hearFirstLetter' || exercise.kind === 'hearPickWord' ? exercise.word : null;
  const playHeard = () => {
    if (heard) audio.play(wordsClip(ayahOf(heard), heard.index));
  };
  // The word to recognise plays by itself, after a breath: the screen settles first.
  useEffect(() => {
    const start = setTimeout(playHeard, 450);
    return () => clearTimeout(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (index: number) => {
    if (chosen !== null) return;
    setChosen(index);
    const right = rightAnswer(exercise, index);
    if (right) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      if (exercise.kind === 'spotRule') {
        const ayah = ayahOf(exercise);
        const touched = exercise.answers;
        audio.play(wordsClip(ayah, touched[0], touched[touched.length - 1]));
      }
      timer.current = setTimeout(
        () => onDone(true),
        exercise.kind === 'spotRule' ? AUTO_NEXT_MS * 2.5 : AUTO_NEXT_MS,
      );
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    }
  };

  const optionColor = (index: number) => {
    if (chosen === null) return colors.surface;
    if (rightAnswer(exercise, index))
      return chosen === index || !correct ? `${RIGHT}33` : colors.surface;
    return chosen === index ? `${WRONG}33` : colors.surface;
  };

  let prompt = '';
  let shown: React.ReactNode = null;
  if (exercise.kind === 'letterName') {
    prompt = t('course.q.letterName', { name: letterInfo(exercise.letter)?.name[language] ?? '' });
  } else if (exercise.kind === 'pickWord') {
    const name = targetName(exercise.target, language);
    prompt =
      exercise.target.type === 'letter'
        ? t('course.q.wordWithLetter', { name })
        : t('course.q.wordWithMark', { name });
  } else if (exercise.kind === 'hearFirstLetter') {
    prompt = t('course.q.firstLetter');
  } else if (exercise.kind === 'hearPickWord') {
    prompt = t('course.q.whichWord');
  } else {
    prompt = t('course.q.spotRule', {
      name: targetName({ type: 'rule', id: exercise.rule }, language),
    });
  }

  if (exercise.kind === 'pickWord' && exercise.target.type === 'letter') {
    // The letter itself, in the Arabic font: inside a sentence alif reads as a Latin "I".
    shown = (
      <Text
        style={[
          styles.promptLetter,
          centeredArabic(72, 'letter', exercise.target.id),
          { color: colors.textPrimary },
        ]}
      >
        {exercise.target.id}
      </Text>
    );
  }
  if (heard) {
    shown = (
      <View style={styles.heardBox}>
        <Tap
          onPress={playHeard}
          accessibilityRole="button"
          accessibilityLabel={t('course.again')}
          style={({ pressed }) => [
            styles.playCircle,
            { backgroundColor: colors.accent },
            pressed && styles.pressed,
          ]}
        >
          <Feather name={audio.clip ? 'volume-2' : 'play'} size={30} color={colors.onAccent} />
        </Tap>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {audio.failed ? t('course.noSound') : t('course.again')}
        </Text>
        {chosen !== null && exercise.kind === 'hearFirstLetter' && (
          <ColoredArabic
            text={exercise.word.word}
            ranges={wordRanges(
              exercise.word.word,
              { type: 'letter', id: exercise.options[exercise.answer] },
              RIGHT,
            ).slice(0, 1)}
            style={[styles.revealWord, { color: colors.textPrimary }]}
          />
        )}
      </View>
    );
  }

  return (
    <>
      <View style={styles.questionTop}>
        <Text style={[styles.prompt, { color: colors.textPrimary }]}>{prompt}</Text>
        {shown}
      </View>
      <View style={styles.answers}>
        {exercise.kind === 'letterName' || exercise.kind === 'hearFirstLetter' ? (
          <View style={styles.letterRow}>
            {exercise.options.map((letter, index) => (
              <Tap
                key={letter}
                onPress={() => choose(index)}
                accessibilityRole="button"
                accessibilityLabel={letter}
                style={({ pressed }) => [
                  styles.letterOption,
                  { backgroundColor: optionColor(index) },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[centeredArabic(52, 'letter', letter), { color: colors.textPrimary }]}>
                  {letter}
                </Text>
              </Tap>
            ))}
          </View>
        ) : exercise.kind === 'spotRule' ? (
          <View style={styles.ayahWords}>
            {exercise.options.map((ref, index) => (
              <Tap
                key={index}
                onPress={() => choose(index)}
                accessibilityRole="button"
                accessibilityLabel={ref.word}
                style={({ pressed }) => [
                  styles.wordChip,
                  { backgroundColor: optionColor(index) },
                  pressed && styles.pressed,
                ]}
              >
                <ColoredArabic
                  text={ref.word}
                  ranges={
                    chosen !== null ? spanRangesInWord(ayahOf(exercise), exercise.rule, index) : []
                  }
                  style={[styles.chipText, { color: colors.textPrimary }]}
                />
              </Tap>
            ))}
          </View>
        ) : (
          exercise.options.map((ref, index) => (
            <Tap
              key={`${ref.word}:${index}`}
              onPress={() => choose(index)}
              accessibilityRole="button"
              accessibilityLabel={ref.word}
              style={({ pressed }) => [
                styles.wordOption,
                { backgroundColor: optionColor(index) },
                pressed && styles.pressed,
              ]}
            >
              <ColoredArabic
                text={ref.word}
                ranges={
                  chosen !== null && exercise.kind === 'pickWord' && index === exercise.answer
                    ? wordRanges(
                        ref.word,
                        exercise.target.type === 'rule' ? null : exercise.target,
                        RIGHT,
                      )
                    : []
                }
                style={[styles.optionWord, { color: colors.textPrimary }]}
              />
            </Tap>
          ))
        )}
      </View>
      <Footer>
        {chosen !== null && !correct ? (
          <BigButton label={t('course.continue')} primary onPress={() => onDone(false)} />
        ) : (
          <Text style={[styles.feedback, { color: correct ? RIGHT : colors.textSecondary }]}>
            {correct ? t('course.right') : ' '}
          </Text>
        )}
      </Footer>
    </>
  );
}

/** The part of a rule's spans that falls in one word of the ayah. */
function spanRangesInWord(ayah: CourseAyah, rule: string, index: number): ColorRange[] {
  const offset = ayah.words.slice(0, index).reduce((sum, w) => sum + w.length + 1, 0);
  const word = ayah.words[index];
  return ayah.spans
    .filter((span) => span.rule === rule && wordsOfSpan(ayah, span).includes(index))
    .map((span) => ({
      start: Math.max(0, span.start - offset),
      end: Math.min(word.length, span.end - offset),
      color: ruleColor(rule),
    }));
}

function EndCard({
  run,
  onAgain,
  onNext,
  onClose,
}: {
  run: Run;
  onAgain: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const again = worthRepeating(run);
  const { t, language } = useTranslation();
  const colors = useColors();
  const scored = run.queue.filter(isScored).length;
  const missed = [...new Set(run.wrong)]
    .map((key) => targetFromKey(key))
    .filter((target): target is Target => !!target)
    .map((target) =>
      target.type === 'letter'
        ? `${target.id} ${targetName(target, language as AppLanguage)}`
        : targetName(target, language),
    );

  return (
    <>
      <View style={styles.endBody}>
        <Feather name={again ? 'rotate-ccw' : 'check-circle'} size={44} color={colors.accent} />
        <Text style={[styles.endTitle, { color: colors.textPrimary }]}>
          {t(again ? 'course.shaky' : 'course.done')}
        </Text>
        <Text style={[styles.endLine, { color: colors.textSecondary }]}>
          {run.wrong.length === 0
            ? t('course.noMistakes')
            : t('course.mistakes', { n: run.wrong.length, total: scored })}
        </Text>
        {!again && missed.length > 0 && (
          <Text style={[styles.endLine, { color: colors.textSecondary }]}>
            {t('course.repeatNext', { list: missed.join(', ') })}
          </Text>
        )}
      </View>
      <Footer>
        {again ? (
          <>
            <BigButton label={t('course.nextLesson')} onPress={onNext} />
            <BigButton label={t('course.tryAgain')} primary onPress={onAgain} />
          </>
        ) : (
          <>
            <BigButton label={t('course.toMap')} onPress={onClose} />
            <BigButton label={t('course.nextLesson')} primary onPress={onNext} />
          </>
        )}
      </Footer>
    </>
  );
}

function WordChip({
  word,
  ranges,
  playing,
  onPress,
}: {
  word: string;
  ranges: ColorRange[];
  playing: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={word}
      style={({ pressed }) => [
        styles.exampleChip,
        { backgroundColor: colors.surface, borderColor: playing ? colors.accent : 'transparent' },
        pressed && styles.pressed,
      ]}
    >
      <ColoredArabic
        text={word}
        ranges={ranges}
        style={[styles.exampleText, { color: colors.textPrimary }]}
      />
      <Feather name="volume-2" size={14} color={colors.textSecondary} />
    </Tap>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return <View style={styles.footer}>{children}</View>;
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
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.big,
        { backgroundColor: primary ? colors.accent : colors.surface },
        pressed && styles.pressed,
      ]}
    >
      {icon && (
        <Feather name={icon} size={18} color={primary ? colors.onAccent : colors.textPrimary} />
      )}
      <Text style={[styles.bigText, { color: primary ? colors.onAccent : colors.textPrimary }]}>
        {label}
      </Text>
    </Tap>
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
  close: { width: 36, height: 44, justifyContent: 'center' },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  body: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding + spacing.sm,
    paddingVertical: spacing.lg,
    rowGap: spacing.sm,
  },
  kicker: {
    fontSize: 15,
    textAlign: 'center',
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  bigLetter: { textAlign: 'center' },
  introName: { fontFamily: SERIF_FONT, fontSize: 32, textAlign: 'center' },
  introWhat: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  ayah: {
    fontFamily: ARABIC_FONT,
    fontSize: 30,
    lineHeight: 62,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing.md,
  },
  examplesLabel: { fontSize: 15, textAlign: 'center', marginTop: spacing.md },
  chips: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  exampleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    borderRadius: 16,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 2,
  },
  exampleText: centeredArabic(30, 'word'),
  ayahWords: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  ayahWord: { fontFamily: ARABIC_FONT, fontSize: 32, lineHeight: 66 },
  hint: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  questionTop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
    rowGap: spacing.lg,
  },
  promptLetter: { textAlign: 'center' },
  prompt: { fontFamily: SERIF_FONT, fontSize: 32, lineHeight: 43, textAlign: 'center' },
  heardBox: { alignItems: 'center', rowGap: spacing.sm },
  playCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revealWord: { fontFamily: ARABIC_FONT, fontSize: 36, lineHeight: 70 },
  answers: { paddingHorizontal: screenPadding, rowGap: spacing.sm, paddingBottom: spacing.sm },
  letterRow: { flexDirection: 'row-reverse', justifyContent: 'center', gap: spacing.sm },
  letterOption: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 120,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordOption: { minHeight: 68, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  optionWord: centeredArabic(32, 'word'),
  wordChip: { borderRadius: 14, paddingHorizontal: spacing.sm },
  chipText: centeredArabic(28, 'word'),
  footer: {
    flexDirection: 'row',
    columnGap: spacing.sm,
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.sm,
    minHeight: 66,
    alignItems: 'center',
  },
  feedback: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center' },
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
  endBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
    rowGap: spacing.sm,
  },
  endTitle: { fontFamily: SERIF_FONT, fontSize: 32 },
  endLine: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  pressed: { opacity: 0.7 },
});
