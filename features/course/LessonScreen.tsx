import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';
import { SafeArea } from '../../components/SafeArea';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { AppLanguage } from '../../locales/types';
import { LESSONS, LETTERS, MARKS, RULES, type Lesson } from '../../services/course/content';
import {
  answerExercise,
  buildLesson,
  createRun,
  finishLesson,
  highlight,
  isScored,
  nextLesson,
  placeAt,
  rightAnswer,
  runFinished,
  toRepeat,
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
  type,
  useColors,
} from '../../theme';
import { cyrillicReading } from '../../services/quran/cyrillic';
import type { ColorRange } from '../../services/quran/joining';
import { ColoredArabic } from './ColoredArabic';
import { COURSE_DATA, courseAyah } from './courseData';
import { saveLessonResult, useCourseProgress } from './courseStore';
import { lessonTitle, letterInfo, ruleColor, targetFromKey, targetName } from './labels';
import { TracePad } from './TracePad';
import { BigButton } from '../study/buttons';
import { useClip, wordsClip, type ClipPlayer } from './useClip';

const RIGHT = '#3E8E5A';
const WRONG = '#C0504D';
const AUTO_NEXT_MS = 900;
/** A sign in the middle of the stroke that joins Arabic letters: its place, without a letter. */
const onLine = (sign: string) => `\u0640\u0640\u0640${sign}\u0640\u0640`;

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
    const repeat = toRepeat(progress.weak, lesson, LESSONS);
    setRun(createRun(buildLesson(lesson, COURSE_DATA, Math.random, repeat, LETTERS)));
  }, [progress, run, lesson]);

  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (run && runFinished(run) && !saved) {
      saveLessonResult(lesson.id, { wrong: run.wrong, right: run.right });
      setSaved(true);
    }
  }, [run, saved, lesson.id]);

  if (!run) return <SafeArea style={[styles.container, { backgroundColor: colors.background }]} />;

  const exercise = run.queue[run.position];
  const share = run.queue.length ? run.position / run.queue.length : 0;

  // As it stands once this lesson is written down, which happens a moment later.
  const after = progress && finishLesson(progress, lesson.id, run);
  const next = after && nextLesson(after, LESSONS);

  const advance = (correct: boolean) => {
    audio.stop();
    setRun((value) => (value ? answerExercise(value, correct) : value));
  };

  return (
    <SafeArea style={[styles.container, { backgroundColor: colors.background }]}>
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
          lesson={lesson}
          run={run}
          repeats={next ? toRepeat(after.weak, next, LESSONS) : []}
          onAgain={() => onNext(lesson.id)}
          onNext={() => (next ? onNext(next.id) : onClose())}
          onClose={onClose}
        />
      )}
    </SafeArea>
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
  /** A letter is met first, then written; a mark or a rule is only met. */
  const [writing, setWriting] = useState(false);
  const letter = target.type === 'letter' ? letterInfo(target.id) : undefined;
  const mark = target.type === 'mark' ? MARKS.find((item) => item.id === target.id) : undefined;
  const what =
    mark?.what[language] ??
    letter?.sound[language] ??
    RULES.find((rule) => rule.id === target.id)?.what[language];
  const ayah = exercise.ayah ? ayahOf(exercise.ayah) : null;
  const color = target.type === 'rule' ? ruleColor(target.id) : colors.accent;

  const first = exercise.examples[0];
  const hear = () => {
    if (first) audio.play(wordsClip(ayahOf(first), first.index));
  };
  // The sound comes with the sight: eye and ear learn it together.
  useEffect(() => {
    const start = setTimeout(hear, 600);
    return () => clearTimeout(start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (letter && writing) return <Write char={letter.char} onDone={onDone} />;

  return (
    <>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {letter && (
          <Text
            style={[
              styles.bigLetter,
              centeredArabic(130, 'letter', letter.char),
              { color: colors.textPrimary },
            ]}
          >
            {letter.char}
          </Text>
        )}
        {mark && (
          <View style={styles.sample}>
            <ColoredArabic
              text={mark.sample}
              ranges={wordRanges(mark.sample, target, color)}
              style={[styles.sampleText, { color: colors.textPrimary }]}
            />
            <Text style={[styles.sampleReads, { color }]}>«{mark.reads[language]}»</Text>
          </View>
        )}
        <Text style={[styles.introName, { color: colors.textPrimary }]}>
          {targetName(target, language)}
        </Text>
        {what && <Text style={[styles.introWhat, { color: colors.textPrimary }]}>{what}</Text>}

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
          {t('course.inWords')}
        </Text>
        <View style={styles.chips}>
          {exercise.examples.map((ref) => (
            <WordChip
              key={`${ref.surah}:${ref.ayah}:${ref.index}`}
              word={ref.word}
              reading={
                language === 'en'
                  ? ''
                  : cyrillicReading([ref.word], language, { open: true }).toLowerCase()
              }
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
        <BigButton icon="volume-2" label={t('course.listen')} onPress={hear} />
        <BigButton
          label={t('course.continue')}
          primary
          onPress={() => {
            audio.stop();
            if (letter) setWriting(true);
            else onDone();
          }}
        />
      </Footer>
    </>
  );
}

/** The letter under one's own finger, and how it looks inside a word. */
function Write({ char, onDone }: { char: string; onDone: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const joins = letterInfo(char)?.joinsForward ?? true;
  const forms: [string, string][] = joins
    ? [
        [`${char}ـ`, t('course.form.start')],
        [`ـ${char}ـ`, t('course.form.middle')],
        [`ـ${char}`, t('course.form.end')],
      ]
    : [
        [char, t('course.form.start')],
        [`ـ${char}`, t('course.form.after')],
      ];
  return (
    <>
      <View style={styles.write}>
        <Text style={[styles.writeTitle, { color: colors.textPrimary }]} accessibilityRole="header">
          {t('course.write')}
        </Text>
        <Text style={[styles.introWhat, { color: colors.textSecondary }]}>
          {t('course.writeHow')}
        </Text>
        <TracePad char={char} />
        <Text style={[styles.examplesLabel, { color: colors.textSecondary }]}>
          {t('course.forms')}
        </Text>
        {/* Right to left, as the word is written. */}
        <View style={styles.forms}>
          {forms.map(([text, label]) => (
            <View key={label} style={styles.form}>
              <Text style={[centeredArabic(40), { color: colors.textPrimary }]}>{text}</Text>
              <Text style={[styles.formLabel, { color: colors.textSecondary }]}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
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
        <Text style={[styles.prompt, { color: colors.textPrimary }]} accessibilityRole="header">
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
        <Text style={[styles.hint, styles.readHint, { color: colors.textSecondary }]}>
          {t('course.readHint')}
        </Text>
      </ScrollView>
      <Footer>
        <BigButton
          icon={audio.clip ? 'square' : 'play'}
          label={
            audio.failed ? t('course.noSound') : audio.clip ? t('course.stop') : t('course.listen')
          }
          primary={!heard && !audio.failed}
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

  /** How a rule sounds at the word tapped; after a mistake, at the first right one. */
  const playPlace = (index: number) => {
    if (exercise.kind !== 'spotRule') return;
    const ayah = ayahOf(exercise);
    const [from, to] = placeAt(ayah, exercise.rule, index);
    audio.play(wordsClip(ayah, from, to));
  };

  const choose = (index: number) => {
    if (chosen !== null) return;
    setChosen(index);
    const right = rightAnswer(exercise, index);
    void Haptics.notificationAsync(
      right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
    ).catch(() => undefined);
    if (!right) return;
    // A rule is to be looked at and heard to the end: one goes on when ready.
    if (exercise.kind === 'spotRule') playPlace(index);
    else timer.current = setTimeout(() => onDone(true), AUTO_NEXT_MS);
  };

  /** After the answer: the right one, and the one taken for it. */
  const verdict = (index: number): 'right' | 'wrong' | null => {
    if (chosen === null) return null;
    if (rightAnswer(exercise, index)) return chosen === index || !correct ? 'right' : null;
    return chosen === index ? 'wrong' : null;
  };
  const optionColors = (index: number) => {
    const said = verdict(index);
    const color = said && (said === 'right' ? RIGHT : WRONG);
    return {
      backgroundColor: color ? `${color}33` : colors.surface,
      borderColor: color ?? 'transparent',
    };
  };
  /** Said by a sign as well: not everyone tells red from green. */
  const sign = (index: number, style: StyleProp<TextStyle>) => {
    const said = verdict(index);
    return said ? (
      <Feather
        name={said === 'right' ? 'check' : 'x'}
        size={22}
        color={said === 'right' ? RIGHT : WRONG}
        style={style}
      />
    ) : null;
  };

  const asked =
    exercise.kind === 'letterName'
      ? exercise.letter
      : exercise.kind === 'hearFirstLetter'
        ? exercise.options[exercise.answer]
        : exercise.kind === 'pickWord' && exercise.target.type === 'letter'
          ? exercise.target.id
          : undefined;
  const letter = asked ? letterInfo(asked) : undefined;
  const mark =
    exercise.kind === 'pickWord' && exercise.target.type === 'mark'
      ? MARKS.find((item) => item.id === exercise.target.id)
      : undefined;
  const rule =
    exercise.kind === 'spotRule' ? RULES.find((item) => item.id === exercise.rule) : undefined;
  const about = letter
    ? `${letter.name[language]}: ${letter.sound[language]}`
    : mark
      ? `${mark.name[language]}: ${mark.what[language]}`
      : rule?.what[language];

  let prompt = '';
  let shown: React.ReactNode = null;
  if (exercise.kind === 'letterName') {
    prompt = t('course.q.letterName', { name: letterInfo(exercise.letter)?.name[language] ?? '' });
  } else if (exercise.kind === 'pickWord') {
    const name = targetName(exercise.target, language);
    prompt =
      exercise.target.type === 'letter'
        ? t('course.q.wordWithLetter', { name })
        : sentence(t('course.q.wordWithMark', { name: name.toLowerCase() }));
  } else if (exercise.kind === 'hearFirstLetter') {
    prompt = t('course.q.firstLetter');
  } else if (exercise.kind === 'hearPickWord') {
    prompt = t('course.q.whichWord');
  } else {
    prompt = sentence(
      t('course.q.spotRule', {
        name: targetName({ type: 'rule', id: exercise.rule }, language).toLowerCase(),
      }),
    );
    if (chosen === null || correct) {
      shown = (
        <Text
          style={[
            styles.introWhat,
            correct && styles.strong,
            { color: correct ? RIGHT : colors.textSecondary },
          ]}
          accessibilityLiveRegion="polite"
        >
          {t(correct ? 'course.right' : 'course.q.tapWord')}
        </Text>
      );
    }
  }

  if (exercise.kind === 'pickWord' && (letter || mark)) {
    // What to look for, in the Arabic font: a letter as it is, a sign over (or
    // under) a bare line that stands for any letter.
    const silent = {
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no',
    } as const;
    shown = letter ? (
      <Text
        style={[centeredArabic(72, 'letter', letter.char), { color: colors.textPrimary }]}
        {...silent}
      >
        {letter.char}
      </Text>
    ) : (
      <ArabicText inline style={[styles.bareSign, { color: colors.textPrimary }]} {...silent}>
        {onLine(mark?.char ?? '')}
      </ArabicText>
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
      {/* On a small phone with large letters a long ayah does not fit: then it scrolls. */}
      <ScrollView contentContainerStyle={styles.question} showsVerticalScrollIndicator={false}>
        <View style={styles.questionTop}>
          <Text style={[styles.prompt, { color: colors.textPrimary }]}>{prompt}</Text>
          {shown}
          {/* A mistake is the moment to say how it really is. */}
          {chosen !== null && !correct && about && (
            <Text style={[styles.introWhat, { color: colors.textPrimary }]}>{about}</Text>
          )}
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
                    optionColors(index),
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[centeredArabic(52, 'letter', letter), { color: colors.textPrimary }]}
                  >
                    {letter}
                  </Text>
                  {sign(index, styles.cornerSign)}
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
                    optionColors(index),
                    pressed && styles.pressed,
                  ]}
                >
                  <ColoredArabic
                    text={ref.word}
                    ranges={
                      chosen !== null
                        ? spanRangesInWord(ayahOf(exercise), exercise.rule, index, RIGHT)
                        : []
                    }
                    style={[styles.chipText, { color: colors.textPrimary }]}
                  />
                  {verdict(index) && (
                    <View
                      style={[
                        styles.chipSign,
                        { backgroundColor: verdict(index) === 'right' ? RIGHT : WRONG },
                      ]}
                    >
                      <Feather
                        name={verdict(index) === 'right' ? 'check' : 'x'}
                        size={16}
                        color="#fff"
                      />
                    </View>
                  )}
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
                  optionColors(index),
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
                {sign(index, styles.sideSign)}
              </Tap>
            ))
          )}
        </View>
      </ScrollView>
      <Footer>
        {chosen !== null && exercise.kind === 'spotRule' && (
          <BigButton
            icon={audio.clip ? 'square' : 'play'}
            label={
              audio.failed
                ? t('course.noSound')
                : audio.clip
                  ? t('course.stop')
                  : t('course.listen')
            }
            onPress={() =>
              audio.clip ? audio.stop() : playPlace(correct ? chosen : exercise.answers[0])
            }
          />
        )}
        {chosen !== null && (!correct || exercise.kind === 'spotRule') ? (
          <BigButton label={t('course.continue')} primary onPress={() => onDone(correct)} />
        ) : (
          <Text style={[styles.feedback, { color: correct ? RIGHT : colors.textSecondary }]}>
            {correct ? t('course.right') : ' '}
          </Text>
        )}
      </Footer>
    </>
  );
}

/** A name put into a question may come first in it. */
function sentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The part of a rule's spans that falls in one word of the ayah. */
function spanRangesInWord(
  ayah: CourseAyah,
  rule: string,
  index: number,
  color = ruleColor(rule),
): ColorRange[] {
  const offset = ayah.words.slice(0, index).reduce((sum, w) => sum + w.length + 1, 0);
  const word = ayah.words[index];
  return ayah.spans
    .filter((span) => span.rule === rule && wordsOfSpan(ayah, span).includes(index))
    .map((span) => ({
      start: Math.max(0, span.start - offset),
      end: Math.min(word.length, span.end - offset),
      color,
    }));
}

/** The end of a lesson: what is now known, how it went, and one button to go on by. */
function EndCard({
  lesson,
  run,
  repeats,
  onAgain,
  onNext,
  onClose,
}: {
  lesson: Lesson;
  run: Run;
  /** What the next lesson begins with: only that is promised. */
  repeats: readonly string[];
  onAgain: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const again = worthRepeating(run);
  const { t, language, surahName } = useTranslation();
  const colors = useColors();
  const scored = run.queue.filter(isScored).length;
  const missed = [...new Set(run.wrong)]
    .filter((key) => repeats.includes(key))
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
        <View style={[styles.endMark, { backgroundColor: colors.accentSoft }]}>
          <Feather name={again ? 'rotate-ccw' : 'check'} size={36} color={colors.accent} />
        </View>
        <Text
          style={[styles.endTitle, { color: colors.textPrimary }]}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
        >
          {t(again ? 'course.shaky' : 'course.done')}
        </Text>
        {lesson.kind === 'letters' ? (
          <View style={styles.endLetters}>
            {lesson.letters.map((letter) => (
              <View key={letter} style={styles.endLetter}>
                <Text style={[centeredArabic(48, 'letter', letter), { color: colors.textPrimary }]}>
                  {letter}
                </Text>
                <Text style={[type.small, { color: colors.textSecondary }]}>
                  {letterInfo(letter)?.name[language]}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[type.heading, styles.endLine, { color: colors.textPrimary }]}>
            {lessonTitle(lesson, language, (n) => surahName(SURAH_INDEX[n - 1]))}
          </Text>
        )}
        {scored > 0 && (
          <Text style={[styles.endLine, { color: colors.textSecondary }]}>
            {run.wrong.length === 0
              ? t('course.noMistakes')
              : t('course.rightOf', { n: scored - run.wrong.length, total: scored })}
          </Text>
        )}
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
  reading,
  ranges,
  playing,
  onPress,
}: {
  word: string;
  /** The same word in letters the person knows. */
  reading: string;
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
      {!!reading && (
        <Text style={[styles.exampleReads, { color: colors.textPrimary }]}>{reading}</Text>
      )}
    </Tap>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return <View style={styles.footer}>{children}</View>;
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
  close: { width: 48, height: 48, marginRight: -spacing.sm, justifyContent: 'center' },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  body: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding + spacing.sm,
    paddingVertical: spacing.lg,
    rowGap: spacing.sm,
  },
  bigLetter: { textAlign: 'center' },
  sample: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', columnGap: 24 },
  sampleText: centeredArabic(76, 'word'),
  sampleReads: { fontSize: 36, lineHeight: 46, fontWeight: '600' },
  introName: { fontFamily: SERIF_FONT, fontSize: 34, textAlign: 'center' },
  introWhat: { fontSize: 18, lineHeight: 26, textAlign: 'center' },
  strong: { fontWeight: '600' },
  write: {
    flex: 1,
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.md,
    rowGap: spacing.sm,
  },
  writeTitle: { fontFamily: SERIF_FONT, fontSize: 27, lineHeight: 34, textAlign: 'center' },
  forms: { flexDirection: 'row-reverse', justifyContent: 'space-around' },
  form: { alignItems: 'center', rowGap: 2, minWidth: 90 },
  formLabel: { fontSize: 15, lineHeight: 20 },
  ayah: {
    fontFamily: ARABIC_FONT,
    fontSize: 30,
    lineHeight: 62,
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing.md,
  },
  examplesLabel: { fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: spacing.md },
  chips: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  exampleChip: {
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 2,
    minWidth: 96,
    minHeight: 72,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    // Clear of the small alif over a word, the highest sign there is.
    paddingTop: 14,
    paddingBottom: 8,
  },
  exampleText: centeredArabic(34, 'word'),
  exampleReads: { fontSize: 16, lineHeight: 22 },
  ayahWords: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  ayahWord: { fontFamily: ARABIC_FONT, fontSize: 38, lineHeight: 78 },
  hint: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  readHint: { marginTop: spacing.sm },
  question: { flexGrow: 1 },
  questionTop: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.md,
    rowGap: spacing.lg,
  },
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
  answers: { paddingHorizontal: screenPadding, rowGap: spacing.sm, paddingBottom: spacing.lg },
  letterRow: { flexDirection: 'row-reverse', justifyContent: 'center', gap: spacing.sm },
  letterOption: {
    borderWidth: 2,
    flex: 1,
    aspectRatio: 1,
    maxWidth: 120,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // High enough for the tallest signs over a word.
  wordOption: {
    minHeight: 84,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideSign: { position: 'absolute', left: 20 },
  cornerSign: { position: 'absolute', left: 8, top: 8 },
  optionWord: centeredArabic(32, 'word'),
  wordChip: {
    borderRadius: 18,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    // As in the examples: room for the small alif.
    paddingTop: 12,
    paddingBottom: 6,
  },
  /** On the edge of the word, never over it. */
  chipSign: {
    position: 'absolute',
    top: -10,
    left: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: centeredArabic(30, 'word'),
  footer: {
    flexDirection: 'row',
    columnGap: spacing.sm,
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.sm,
    minHeight: 64 + spacing.sm,
    alignItems: 'center',
  },
  feedback: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  endBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
    rowGap: spacing.sm,
  },
  bareSign: { ...centeredArabic(64, 'word'), textAlign: 'center' },
  endMark: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  endTitle: { fontFamily: SERIF_FONT, fontSize: 32, lineHeight: 40, textAlign: 'center' },
  endLetters: { flexDirection: 'row-reverse', columnGap: spacing.lg, marginBottom: spacing.sm },
  // Wide enough for ح and ج, whose tails reach out of a box as wide as their name.
  endLetter: { alignItems: 'center', minWidth: 72 },
  endLine: { fontSize: 17, lineHeight: 24, textAlign: 'center' },
  pressed: { opacity: 0.7 },
});
