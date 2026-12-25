import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AnnotatedText } from '../../components/AnnotatedText';
import { ArabicText } from '../../components/ArabicText';
import { Rise, Tap } from '../../components/motion';
import { useTranslation, type TranslationKey } from '../../locales';
import type { AppLanguage } from '../../locales/types';
import type { Rating } from '../../services/hifz/schedule';
import { partsFromSegments } from '../../services/memo/parts';
import { cyrillicPieces } from '../../services/quran/cyrillic';
import { displayTranslit } from '../../services/quran/translitDisplay';
import {
  clipsOf,
  isClosed,
  pathOf,
  ratingFromHints,
  REPEATS,
  startOf,
  type HideLevel,
  type LearnStep,
} from '../../services/study/learn';
import { LONG_ITEM_WORDS } from '../../services/study/steps';
import { firstLetterCue, firstSyllableCue, wordTranslits } from '../../services/study/words';
import { withoutNumbers } from '../../services/text/presentation';
import { ARABIC_FONT, screenPadding, SERIF_FONT, spacing, type, useColors } from '../../theme';
import { BigButton, SmallButton } from './buttons';
import { useSelfRecording } from './useSelfRecording';
import type { StudyItem } from './useStudyItem';
import { useWordRecitation, type WordRecitation } from './useWordRecitation';

/** Up to so many words are written larger: there is room, and it is easier on the eyes. */
const SHORT = 8;

/** Every word of the item in order, and where it is: which ayah, which word of it. */
interface FlatWord {
  text: string;
  segment: number;
  index: number;
}

function flatten(item: StudyItem): FlatWord[] {
  return item.segments.flatMap((segment, s) =>
    segment.words.map((text, index) => ({ text, segment: s, index })),
  );
}

/** A long text (Ayat al-Kursi, the qunut) is learned part by part, then whole. */
function roundsOf(item: StudyItem, words: FlatWord[]): FlatWord[][] {
  if (words.length <= LONG_ITEM_WORDS) return [words];
  const parts = partsFromSegments(item.segments.map((segment) => segment.words.join(' ')));
  const total = parts.reduce((sum, part) => sum + part.words.length, 0);
  if (parts.length <= 1 || total !== words.length) return [words];
  let start = 0;
  const rounds = parts.map((part) => {
    const round = words.slice(start, start + part.words.length);
    start += part.words.length;
    return round;
  });
  return [...rounds, words];
}

/** How the words in sight are read, in letters the person knows. */
interface Reading {
  /** One for each word; null when Tanzil's Latin does not fall into the same words. */
  pieces: string[] | null;
  /** The whole line, for when it cannot be told word by word. */
  line: string;
}

/**
 * Only for ayahs: the rules it is made by are those of the Quran's own spelling.
 * A part cut inside an ayah keeps its last vowel, as the reciter says it there.
 */
function readingOf(item: StudyItem, shown: FlatWord[], language: AppLanguage): Reading {
  const whole = shown.length === item.segments.reduce((sum, { words }) => sum + words.length, 0);
  const line = whole
    ? item.segments.map(({ latin }) => displayTranslit(latin ?? '')).join(' ')
    : '';
  const pieces: string[] = [];
  for (const [at, segment] of item.segments.entries()) {
    const words = shown.filter((word) => word.segment === at);
    if (words.length === 0) continue;
    const from = words[0].index;
    const to = words[words.length - 1].index + 1;
    const own = !segment.ayah
      ? null
      : language === 'en'
        ? wordTranslits(displayTranslit(segment.latin ?? ''), segment.words.length)
            ?.slice(from, to)
            .map((word) => ` ${word}`)
        : cyrillicPieces(
            words.map((word) => word.text),
            language,
            { open: to < segment.words.length },
          );
    if (!own) return { pieces: null, line };
    if (pieces.length > 0) own[0] = `. ${own[0].trimStart()}`;
    pieces.push(...own);
  }
  return { pieces, line };
}

/**
 * One item, one thing to do at a time: what it is stands large at the top, one
 * sentence tells how, and one big button at the bottom does it or goes on. A
 * new item is heard, repeated, said with words closed and said by heart; a
 * review is only said by heart. What each step is for: hearing it right, one's
 * own voice, recalling with a little help, recalling with none.
 */
export function ItemFlow({
  item,
  kind,
  when,
  onDone,
}: {
  item: StudyItem;
  /** New, just answered "learn it more", or come back for review. */
  kind: 'new' | 'again' | 'review';
  /** When it comes back after this answer, in words. */
  when: (rating: Rating) => string;
  onDone: (rating: Rating) => void;
}) {
  const words = useMemo(() => flatten(item), [item]);
  const rounds = useMemo(() => roundsOf(item, words), [item, words]);
  const path = useMemo(() => pathOf(rounds.length, !!item.audio), [rounds.length, item.audio]);
  const timings = useMemo(() => item.segments.map((segment) => segment.timings), [item]);
  const audio = useWordRecitation(item.audio?.surah ?? 0, item.audio?.ayahs ?? [], timings);
  /** Where on the path, and whether the button "next" led here: then the sound begins by itself. */
  const [place, setPlace] = useState(() => ({ at: startOf(path, kind), led: false }));

  const { round, step } = path[place.at];
  const from = path.findIndex((item) => item.round === round);
  const own = path.filter((item) => item.round === round);
  const go = (at: number, led: boolean) => {
    audio.stop();
    setChecked(false);
    setPlace({ at, led });
  };
  const onlyReview = kind === 'review' && step === 'recite';
  /** Said by heart and opened: now it is compared, and the words at the top say so. */
  const [checked, setChecked] = useState(false);
  const title: TranslationKey = checked
    ? 'study.step.compare'
    : onlyReview
      ? 'study.step.review'
      : `study.step.${step}`;

  return (
    <View style={styles.flow}>
      <StepHead
        steps={onlyReview ? [] : own.map((item) => item.step)}
        at={place.at - from}
        title={title}
        sub={checked ? 'study.step.compareSub' : (`study.step.${step}Sub` as TranslationKey)}
        part={rounds.length > 1 && !onlyReview ? { at: round, of: rounds.length } : undefined}
        onPick={(index) => go(from + index, false)}
      />
      <Rise key={place.at} distance={8} style={styles.flow}>
        {step === 'recite' ? (
          <Recite
            item={item}
            words={words}
            audio={audio}
            when={when}
            checked={checked}
            onCheck={() => setChecked(true)}
            onDone={(rating) => {
              audio.stop();
              onDone(rating);
            }}
          />
        ) : (
          <Practice
            step={step}
            led={place.led}
            item={item}
            shown={rounds[round]}
            audio={audio}
            onNext={() => go(place.at + 1, true)}
          />
        )}
      </Rise>
    </View>
  );
}

/** The bars show how far; the title says what to do now; one sentence, how. */
function StepHead({
  steps,
  at,
  title,
  sub,
  part,
  onPick,
}: {
  /** None for a review: there is only one thing to do. */
  steps: readonly LearnStep[];
  at: number;
  title: TranslationKey;
  sub: TranslationKey;
  part?: { at: number; of: number };
  onPick: (index: number) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const where = [
    part &&
      (part.at === part.of - 1
        ? t('study.part.whole')
        : t('study.part.one', { n: part.at + 1, total: part.of - 1 })),
    steps.length > 0 && t('study.step.count', { n: at + 1, total: steps.length }),
  ].filter(Boolean);
  return (
    <View style={styles.head}>
      {steps.length > 0 && (
        <View style={styles.bars}>
          {steps.map((step, index) => (
            <Tap
              key={step}
              onPress={() => onPick(index)}
              accessibilityRole="button"
              accessibilityState={{ selected: index === at }}
              accessibilityLabel={`${index + 1}. ${t(`study.step.${step}`)}`}
              hitSlop={6}
              radius={8}
              style={styles.barTap}
            >
              <View
                style={[
                  styles.bar,
                  { backgroundColor: index <= at ? colors.accent : colors.divider },
                ]}
              />
            </Tap>
          ))}
        </View>
      )}
      {where.length > 0 && (
        <Text style={[type.small, styles.center, { color: colors.textSecondary }]}>
          {where.join(', ')}
        </Text>
      )}
      <Text
        style={[styles.title, { color: colors.textPrimary }]}
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        maxFontSizeMultiplier={1.3}
      >
        {t(title)}
      </Text>
      <Text style={[type.body, styles.center, { color: colors.textSecondary }]}>{t(sub)}</Text>
    </View>
  );
}

/** Hearing, repeating, reading aloud, and saying it with words closed. */
function Practice({
  step,
  led,
  item,
  shown,
  audio,
  onNext,
}: {
  step: Exclude<LearnStep, 'recite'>;
  led: boolean;
  item: StudyItem;
  shown: FlatWord[];
  audio: WordRecitation;
  onNext: () => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const [level, setLevel] = useState<HideLevel>(step === 'hide' ? 'half' : 'all');
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());
  /** It has been heard, or read aloud, as often as this step asks. */
  const [done, setDone] = useState(false);
  const [reads, setReads] = useState(0);

  const { playing, failed } = audio;
  const sizes = item.segments.map((segment) => segment.words.length);
  const timings = item.segments.map((segment) => segment.timings);
  const sound = () => audio.play(clipsOf(shown, sizes, timings), step === 'repeat' ? REPEATS : 1);

  // Led here by "next": the reciter begins at once, one tap less.
  const start = useRef(led && step === 'repeat' ? sound : null);
  useEffect(() => {
    start.current?.();
    start.current = null;
  }, []);
  // Heard to the end, or stopped on purpose: either way one may go on.
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !playing) setDone(true);
    was.current = !!playing;
  }, [playing]);

  const press = (word: FlatWord, at: number, closed: boolean) => {
    if (closed) setOpened((value) => new Set(value).add(at));
    else audio.playWord(word.segment, word.index);
  };
  const reading = useMemo(() => readingOf(item, shown, language), [item, shown, language]);
  const isShut = (at: number) => isClosed(level, at) && !opened.has(at);
  const isLit = (word: FlatWord) => playing?.ayah === word.segment && playing.word === word.index;

  const next = <BigButton primary label={t('study.step.next')} onPress={onNext} />;
  const listen = (label: TranslationKey, primary: boolean) => (
    <BigButton
      icon={label === 'study.listen' ? 'volume-2' : undefined}
      primary={primary}
      label={t(label)}
      onPress={sound}
    />
  );
  const buttons = () => {
    if (step === 'hide') {
      return (
        <>
          {item.audio && !failed && !playing && listen('study.listen', false)}
          {playing && <BigButton icon="square" label={t('study.stop')} onPress={audio.stop} />}
          {level === 'half' ? (
            <BigButton
              primary
              label={t('study.hideMore')}
              onPress={() => {
                setLevel('letters');
                setOpened(new Set());
              }}
            />
          ) : (
            next
          )}
        </>
      );
    }
    if (step === 'read' || failed) {
      return reads < REPEATS ? (
        <BigButton
          primary
          label={`${t('study.step.readDone')}, ${reads + 1}/${REPEATS}`}
          onPress={() => (reads + 1 < REPEATS ? setReads(reads + 1) : onNext())}
        />
      ) : (
        next
      );
    }
    if (playing) {
      return <BigButton icon="square" label={t('study.stop')} onPress={audio.stop} />;
    }
    return done ? (
      <>
        {listen('study.step.again', false)}
        {next}
      </>
    ) : (
      listen('study.listen', true)
    );
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Words arabic={item.inArabic} few={shown.length <= SHORT}>
            {shown.map((word, at) => {
              const closed = isShut(at);
              return (
                <Text
                  key={at}
                  onPress={() => press(word, at, closed)}
                  style={isLit(word) || closed ? { color: colors.accent } : undefined}
                >
                  {closed ? `${firstLetterCue(word.text)}…` : word.text}{' '}
                </Text>
              );
            })}
          </Words>
          <ReadingLine
            reading={reading}
            words={shown}
            isShut={isShut}
            isLit={isLit}
            onPress={(word, at) => press(word, at, isShut(at))}
          />
        </View>
        {/* Said once, on the first step: letters cannot carry every sound. */}
        {step !== 'hide' && step !== 'repeat' && !!(reading.pieces?.length || reading.line) && (
          <Text style={[type.small, { color: colors.textSecondary }]}>
            {t('study.readingNote')}
          </Text>
        )}
        {/* While repeating, only the words and one's own voice. */}
        {step !== 'repeat' && <Meaning item={item} />}
      </ScrollView>

      <View style={styles.panel}>
        {failed && (
          <Text style={[type.small, styles.center, { color: colors.textSecondary }]}>
            {t('study.noSound')}
          </Text>
        )}
        {step === 'repeat' && playing && (
          <Turn yours={playing.turn} pass={playing.pass} passes={playing.passes} />
        )}
        <View style={styles.row}>{buttons()}</View>
      </View>
    </>
  );
}

/** The words to learn, large: Arabic in its own hand, any other language as it is always written. */
function Words({
  arabic,
  few,
  children,
}: {
  arabic: boolean;
  /** There is room to make them larger still. */
  few: boolean;
  children: ReactNode;
}) {
  const { textPrimary: color } = useColors();
  return arabic ? (
    <ArabicText style={[styles.arabic, few && styles.arabicLarge, { color }]}>
      {children}
    </ArabicText>
  ) : (
    <Text style={[styles.plain, few && styles.plainLarge, { color }]}>{children}</Text>
  );
}

/**
 * The reading under the Arabic, word for word with it: the one being said is
 * lit here too, the closed ones are closed, so a person who does not know the
 * letters yet goes through every step with the same help as one who does.
 */
function ReadingLine({
  reading: { pieces, line },
  words,
  isShut,
  isLit,
  onPress,
}: {
  reading: Reading;
  /** As many of them as are in sight. */
  words: FlatWord[];
  isShut?: (at: number) => boolean;
  isLit: (word: FlatWord) => boolean;
  onPress: (word: FlatWord, at: number) => void;
}) {
  const colors = useColors();
  if (!pieces) {
    // It cannot be closed word by word, and whole it would give everything away.
    if (!line || words.some((_, at) => isShut?.(at))) return null;
    return <Text style={[styles.translit, { color: colors.textPrimary }]}>{line}</Text>;
  }
  if (pieces.length === 0) return null;
  return (
    <Text style={[styles.translit, { color: colors.textPrimary }]}>
      {words.map((word, at) => {
        const closed = isShut?.(at) ?? false;
        const joined = !/^[\s.]/.test(pieces[at + 1] ?? ' ');
        return (
          <Text
            key={at}
            onPress={() => onPress(word, at)}
            style={closed || isLit(word) ? { color: colors.accent } : undefined}
          >
            {closed ? `${firstSyllableCue(pieces[at])}…${joined ? ' ' : ''}` : pieces[at]}
          </Text>
        );
      })}
    </Text>
  );
}

/** Whose voice it is now, large enough to see from a prayer mat. */
function Turn({ yours, pass, passes }: { yours: boolean; pass: number; passes: number }) {
  const { t } = useTranslation();
  const colors = useColors();
  const ink = yours ? colors.accent : colors.textPrimary;
  return (
    <View
      style={[styles.turn, { backgroundColor: yours ? colors.accentSoft : 'transparent' }]}
      accessible
      accessibilityLiveRegion="polite"
    >
      <Feather name={yours ? 'mic' : 'volume-2'} size={24} color={ink} />
      <Text style={[type.heading, styles.flex, { color: ink }]}>
        {t(yours ? 'study.turn.you' : 'study.turn.reciter')}
      </Text>
      <Text style={[type.body, { color: colors.textSecondary }]}>{`${pass}/${passes}`}</Text>
    </View>
  );
}

/** Nothing in sight: say it aloud, open a word if stuck, check, and say how it went. */
function Recite({
  item,
  words,
  audio,
  when,
  checked,
  onCheck,
  onDone,
}: {
  item: StudyItem;
  words: FlatWord[];
  audio: WordRecitation;
  when: (rating: Rating) => string;
  checked: boolean;
  onCheck: () => void;
  onDone: (rating: Rating) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  // After the end of the ayah before, no word is needed to begin; otherwise one is given.
  // A single word is the whole answer, so it is never given.
  const given = item.before || words.length < 2 ? 0 : 1;
  const [seen, setSeen] = useState(given);
  const recording = useSelfRecording(item.source);
  const sizes = item.segments.map((segment) => segment.words.length);
  const timings = item.segments.map((segment) => segment.timings);
  const { playing } = audio;
  // Words opened on the way: remembered, but not surely. It then comes back sooner.
  const good: Rating = seen > given ? 'unsure' : 'know';
  const shaky = ratingFromHints(seen - given) === 'forgot';
  const reading = useMemo(() => readingOf(item, words, language), [item, words, language]);
  const inSight = words.slice(0, checked ? words.length : seen);
  const isLit = (word: FlatWord) => playing?.ayah === word.segment && playing.word === word.index;

  const hint = () => {
    const word = words[seen];
    if (word) audio.playWord(word.segment, word.index);
    setSeen(seen + 1);
    if (seen + 1 >= words.length) onCheck();
  };
  const check = () => {
    if (recording.recording) recording.stop();
    onCheck();
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {item.before && !checked && (
          <View>
            <Text style={[type.small, { color: colors.textSecondary }]}>
              {t('study.recite.after')}
            </Text>
            <ArabicText style={[styles.before, { color: colors.textSecondary }]}>
              {item.before}
            </ArabicText>
            {!!item.beforeReading && (
              <Text style={[styles.translit, { color: colors.textSecondary }]}>
                {item.beforeReading}
              </Text>
            )}
          </View>
        )}
        <View style={[styles.card, styles.cardTall, { backgroundColor: colors.surface }]}>
          <Words arabic={item.inArabic} few={words.length <= SHORT}>
            {inSight.map((word, at) => {
              const asked = at >= given && at < seen;
              return (
                <Text
                  key={at}
                  onPress={() => audio.playWord(word.segment, word.index)}
                  style={isLit(word) || asked ? { color: colors.accent } : undefined}
                >
                  {word.text}{' '}
                </Text>
              );
            })}
            {!checked && <Text style={{ color: colors.textSecondary }}>…</Text>}
          </Words>
          {(checked || !!reading.pieces) && inSight.length > 0 && (
            <ReadingLine
              reading={reading}
              words={inSight}
              isLit={isLit}
              onPress={(word) => audio.playWord(word.segment, word.index)}
            />
          )}
        </View>
        {/* One's own voice beside the reciter's: the best ear for a mistake. */}
        <View style={styles.voices}>
          {!checked && !recording.denied && (
            <SmallButton
              icon={recording.recording ? 'square' : 'mic'}
              label={t(recording.recording ? 'study.say.stopRecording' : 'study.say.record')}
              onPress={() => (recording.recording ? recording.stop() : recording.start())}
              active={recording.recording}
            />
          )}
          {recording.hasRecording && !recording.recording && (
            <SmallButton icon="user" label={t('study.say.mine')} onPress={recording.playBack} />
          )}
          {checked && item.audio && !audio.failed && (
            <SmallButton
              icon={playing ? 'square' : 'volume-2'}
              label={t('study.say.reciter')}
              onPress={() =>
                playing ? audio.stop() : audio.play(clipsOf(words, sizes, timings), 1)
              }
            />
          )}
        </View>
        {recording.denied && !checked && (
          <Text style={[type.small, styles.center, { color: colors.textSecondary }]}>
            {t('study.say.micDenied')}
          </Text>
        )}
        {checked && <Meaning item={item} />}
      </ScrollView>

      <View style={styles.panel}>
        {checked ? (
          <View style={styles.row}>
            <BigButton
              label={t('study.answer.again')}
              sub={when('forgot')}
              primary={shaky}
              onPress={() => onDone('forgot')}
            />
            <BigButton
              label={t('study.answer.good')}
              sub={when(good)}
              primary={!shaky}
              onPress={() => onDone(good)}
            />
          </View>
        ) : (
          <View style={styles.row}>
            <BigButton label={t('study.recite.hint')} onPress={hint} />
            <BigButton primary label={t('study.recite.check')} onPress={check} />
          </View>
        )}
      </View>
    </>
  );
}

/** What it means; the translator's footnote numbers lead nowhere here, so they are left out. */
function Meaning({ item }: { item: StudyItem }) {
  const colors = useColors();
  return (
    <AnnotatedText style={[styles.translation, { color: colors.textSecondary }]}>
      {item.segments
        .map(
          (segment) =>
            (item.segments.length > 1 && segment.ayah ? `(${segment.ayah}) ` : '') +
            withoutNumbers(segment.translation),
        )
        .join(' ')}
    </AnnotatedText>
  );
}

const styles = StyleSheet.create({
  flow: { flex: 1 },
  flex: { flex: 1 },
  head: { paddingHorizontal: screenPadding, paddingBottom: spacing.sm },
  bars: { flexDirection: 'row', columnGap: 6, marginBottom: spacing.sm },
  barTap: { flex: 1, minHeight: 32, justifyContent: 'center' },
  bar: { height: 6, borderRadius: 3 },
  title: {
    fontFamily: SERIF_FONT,
    fontSize: 27,
    lineHeight: 34,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 4,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.sm,
    rowGap: spacing.md,
  },
  card: {
    borderRadius: 22,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    rowGap: spacing.sm,
  },
  // Room for the words to open one by one without the layout jumping.
  cardTall: { minHeight: 120, justifyContent: 'center' },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 34,
    lineHeight: 68,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  arabicLarge: { fontSize: 40, lineHeight: 80 },
  plain: { fontSize: 24, lineHeight: 37 },
  plainLarge: { fontSize: 28, lineHeight: 42 },
  before: {
    fontFamily: ARABIC_FONT,
    fontSize: 24,
    lineHeight: 48,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  translit: { fontSize: 18, lineHeight: 27 },
  translation: { fontSize: 17, lineHeight: 26 },
  center: { textAlign: 'center' },
  voices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  panel: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    rowGap: spacing.md,
  },
  row: { flexDirection: 'row', columnGap: spacing.sm },
  turn: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 60,
    borderRadius: 20,
    paddingHorizontal: spacing.lg,
  },
});
