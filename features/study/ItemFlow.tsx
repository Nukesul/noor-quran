import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AnnotatedText } from '../../components/AnnotatedText';
import { ArabicText } from '../../components/ArabicText';
import { Rise, Tap } from '../../components/motion';
import { useTranslation, type TranslationKey } from '../../locales';
import type { Rating } from '../../services/hifz/schedule';
import { partsFromSegments } from '../../services/memo/parts';
import { displayTranslit } from '../../services/quran/translitDisplay';
import {
  clipsOf,
  DEFAULT_REPEATS,
  HIDE_LEVELS,
  isClosed,
  ratingFromHints,
  REPEATS,
  type HideLevel,
} from '../../services/study/learn';
import { LONG_ITEM_WORDS } from '../../services/study/steps';
import { firstLetterCue } from '../../services/study/words';
import { ARABIC_FONT, screenPadding, spacing, useColors } from '../../theme';
import { BigButton, SmallButton } from './buttons';
import { useSelfRecording } from './useSelfRecording';
import type { StudyItem } from './useStudyItem';
import { useWordRecitation, type WordRecitation } from './useWordRecitation';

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

const LEVEL_LABEL: Record<HideLevel, TranslationKey> = {
  all: 'study.level.all',
  half: 'study.level.half',
  letters: 'study.level.letters',
};

const RATINGS: readonly Rating[] = ['forgot', 'unsure', 'know'];

/** How many times to repeat is chosen once, not for every ayah. */
let repeatsChosen: number = DEFAULT_REPEATS;

/**
 * One item. A new one is learned first — heard, repeated aloud, closed word by
 * word — then recited; a review goes straight to reciting.
 */
export function ItemFlow({
  item,
  isNew,
  when,
  onDone,
}: {
  item: StudyItem;
  isNew: boolean;
  /** When it comes back after this answer, in words. */
  when: (rating: Rating) => string;
  onDone: (rating: Rating) => void;
}) {
  const [reciting, setReciting] = useState(!isNew);
  const words = useMemo(() => flatten(item), [item]);
  const timings = useMemo(() => item.segments.map((segment) => segment.timings), [item]);
  const audio = useWordRecitation(item.audio?.surah ?? 0, item.audio?.ayahs ?? [], timings);

  const move = (to: boolean) => {
    audio.stop();
    setReciting(to);
  };
  const Step = reciting ? Recite : Learn;
  return (
    <Rise key={String(reciting)} distance={8} style={styles.flow}>
      <Step
        item={item}
        words={words}
        audio={audio}
        when={when}
        onMove={() => move(!reciting)}
        onDone={(rating) => {
          audio.stop();
          onDone(rating);
        }}
      />
    </Rise>
  );
}

interface StepProps {
  item: StudyItem;
  words: FlatWord[];
  audio: WordRecitation;
  when: (rating: Rating) => string;
  /** To reciting, or back to learning. */
  onMove: () => void;
  onDone: (rating: Rating) => void;
}

/** Hear it, repeat it, close the words little by little. */
function Learn({ item, words, audio, onMove }: StepProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const rounds = useMemo(() => roundsOf(item, words), [item, words]);
  const [round, setRound] = useState(0);
  const [level, setLevel] = useState<HideLevel>('all');
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());
  const [repeats, setRepeats] = useState(repeatsChosen);

  const shown = rounds[round];
  const sizes = item.segments.map((segment) => segment.words.length);
  const timings = item.segments.map((segment) => segment.timings);
  const { playing } = audio;
  const lastRound = round === rounds.length - 1;
  const levelAt = HIDE_LEVELS.indexOf(level);
  const lastLevel = levelAt === HIDE_LEVELS.length - 1;

  const close = (to: HideLevel) => {
    setLevel(to);
    setOpened(new Set());
  };
  const next = () => {
    if (!lastLevel) return close(HIDE_LEVELS[levelAt + 1]);
    if (lastRound) return onMove();
    audio.stop();
    setRound(round + 1);
    close('all');
  };
  const press = (word: FlatWord, at: number, closed: boolean) => {
    if (closed) setOpened((value) => new Set(value).add(at));
    else audio.playWord(word.segment, word.index);
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {rounds.length > 1 && (
          <Text style={[styles.center, { color: colors.textSecondary }]}>
            {lastRound
              ? t('study.part.whole')
              : t('study.part.one', { n: round + 1, total: rounds.length - 1 })}
          </Text>
        )}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <ArabicText style={[styles.arabic, { color: colors.textPrimary }]}>
            {shown.map((word, at) => {
              const closed = isClosed(level, at) && !opened.has(at);
              const lit = playing?.ayah === word.segment && playing.word === word.index;
              return (
                <Text
                  key={at}
                  onPress={() => press(word, at, closed)}
                  style={lit || closed ? { color: colors.accent } : undefined}
                >
                  {closed ? `${firstLetterCue(word.text)}…` : word.text}{' '}
                </Text>
              );
            })}
          </ArabicText>
          {level === 'all' && lastRound && item.segments.some((segment) => segment.translit) && (
            <Text style={[styles.translit, { color: colors.textSecondary }]}>
              {item.segments
                .map((segment) => (segment.translit ? displayTranslit(segment.translit) : ''))
                .filter(Boolean)
                .join(' · ')}
            </Text>
          )}
        </View>
        <Meaning item={item} />
      </ScrollView>

      <View style={styles.panel}>
        <Text
          style={[
            styles.center,
            { color: playing?.turn ? colors.highlight : colors.textSecondary },
          ]}
        >
          {audio.failed
            ? t('study.noSound')
            : playing?.turn
              ? t('study.repeat.turn')
              : playing && playing.passes > 1
                ? t('study.repeat.status', { n: playing.pass, total: playing.passes })
                : t(item.audio ? 'study.learn.hint' : 'study.learn.read')}
        </Text>
        {item.audio && (
          <View style={styles.rowWrap}>
            <SmallButton
              icon={playing ? 'square' : 'play'}
              label={playing ? t('study.stop') : t('study.listen')}
              active={!playing && level === 'all'}
              onPress={() =>
                playing ? audio.stop() : audio.play(clipsOf(shown, sizes, timings), repeats)
              }
            />
            <SmallButton
              icon="repeat"
              label={`×${repeats}`}
              accessibilityLabel={t('study.repeat.a11y', { n: repeats })}
              onPress={() => {
                const at = REPEATS.indexOf(repeats as (typeof REPEATS)[number]);
                repeatsChosen = REPEATS[(at + 1) % REPEATS.length];
                setRepeats(repeatsChosen);
              }}
            />
          </View>
        )}
        <View style={[styles.levels, { backgroundColor: colors.surface }]}>
          {HIDE_LEVELS.map((option) => {
            const active = option === level;
            return (
              <Tap
                key={option}
                onPress={() => close(option)}
                haptic="select"
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                radius={13}
                style={[styles.level, active && { backgroundColor: colors.background }]}
              >
                <Text
                  style={[
                    styles.levelText,
                    { color: active ? colors.textPrimary : colors.textSecondary },
                    active && styles.strong,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {t(LEVEL_LABEL[option])}
                </Text>
              </Tap>
            );
          })}
        </View>
        <View style={styles.row}>
          <BigButton
            primary
            label={t(
              !lastLevel ? 'study.hideMore' : lastRound ? 'study.toRecite' : 'study.nextPart',
            )}
            onPress={next}
          />
        </View>
      </View>
    </>
  );
}

/** Nothing in sight: recite aloud, ask for a word if stuck, check, and say how it went. */
function Recite({ item, words, audio, when, onMove, onDone }: StepProps) {
  const { t } = useTranslation();
  const colors = useColors();
  // After the end of the ayah before, no word is needed to begin; otherwise one is given.
  // A single word is the whole answer, so it is never given.
  const given = item.before || words.length < 2 ? 0 : 1;
  const [seen, setSeen] = useState(given);
  const [checked, setChecked] = useState(false);
  const recording = useSelfRecording(item.source);
  const sizes = item.segments.map((segment) => segment.words.length);
  const timings = item.segments.map((segment) => segment.timings);
  const hints = seen - given;
  const { playing } = audio;

  const hint = () => {
    const word = words[seen];
    if (word) audio.playWord(word.segment, word.index);
    setSeen(seen + 1);
    if (seen + 1 >= words.length) setChecked(true);
  };
  const check = () => {
    if (recording.recording) recording.stop();
    setChecked(true);
  };

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!checked && (
          <Text style={[styles.lead, { color: colors.textPrimary }]}>
            {t('study.recite.intro')}
          </Text>
        )}
        {item.before && (
          <View>
            <Text style={[styles.source, { color: colors.textSecondary }]}>
              {t('study.recite.after')}
            </Text>
            <ArabicText style={[styles.before, { color: colors.textSecondary }]}>
              {item.before}
            </ArabicText>
          </View>
        )}
        <View style={[styles.card, styles.cardTall, { backgroundColor: colors.surface }]}>
          <ArabicText style={[styles.arabic, { color: colors.textPrimary }]}>
            {words.slice(0, checked ? words.length : seen).map((word, at) => {
              const lit = playing?.ayah === word.segment && playing.word === word.index;
              const asked = at >= given && at < seen;
              return (
                <Text
                  key={at}
                  onPress={() => audio.playWord(word.segment, word.index)}
                  style={lit || asked ? { color: colors.accent } : undefined}
                >
                  {word.text}{' '}
                </Text>
              );
            })}
            {!checked && <Text style={{ color: colors.textSecondary }}>…</Text>}
          </ArabicText>
        </View>
        {checked ? (
          <Meaning item={item} />
        ) : (
          <Text style={[styles.source, { color: colors.textSecondary }]}>{item.source}</Text>
        )}
      </ScrollView>

      <View style={styles.panel}>
        <View style={styles.rowWrap}>
          {!recording.denied && !checked && (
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
          {checked && item.audio && (
            <SmallButton
              icon={playing ? 'square' : 'volume-2'}
              label={audio.failed ? t('study.noSound') : t('study.say.reciter')}
              onPress={() =>
                playing ? audio.stop() : audio.play(clipsOf(words, sizes, timings), 1)
              }
            />
          )}
          {(checked || !recording.denied) && (
            <SmallButton
              icon="corner-up-left"
              label={t('study.recite.learnMore')}
              onPress={onMove}
            />
          )}
        </View>
        {recording.denied && !checked && (
          <Text style={[styles.center, { color: colors.textSecondary }]}>
            {t('study.say.micDenied')}
          </Text>
        )}
        {checked ? (
          <>
            <Text style={[styles.center, styles.strong, { color: colors.textPrimary }]}>
              {t('hifz.rateQuestion')}
            </Text>
            <View style={styles.row}>
              {RATINGS.map((rating) => (
                <Tap
                  key={rating}
                  onPress={() => onDone(rating)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(`hifz.rate.${rating}`)}, ${when(rating)}`}
                  radius={18}
                  style={[
                    styles.rate,
                    { backgroundColor: colors.surface, borderColor: 'transparent' },
                    // The words asked for point at an answer; the choice stays with the reader.
                    rating === ratingFromHints(hints) && { borderColor: colors.accent },
                  ]}
                >
                  <Text
                    style={[styles.rateText, { color: colors.textPrimary }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {t(`hifz.rate.${rating}`)}
                  </Text>
                  <Text
                    style={[styles.rateWhen, { color: colors.textSecondary }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {when(rating)}
                  </Text>
                </Tap>
              ))}
            </View>
          </>
        ) : (
          <View style={styles.row}>
            <BigButton icon="help-circle" label={t('study.recite.hint')} onPress={hint} />
            <BigButton primary label={t('study.recite.check')} onPress={check} />
          </View>
        )}
      </View>
    </>
  );
}

function Meaning({ item }: { item: StudyItem }) {
  const colors = useColors();
  return (
    <>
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
    </>
  );
}

const styles = StyleSheet.create({
  flow: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.md,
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
  before: {
    fontFamily: ARABIC_FONT,
    fontSize: 24,
    lineHeight: 48,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  lead: { fontSize: 20, lineHeight: 28, fontWeight: '600', textAlign: 'center' },
  translit: { fontSize: 17, lineHeight: 25, fontStyle: 'italic' },
  translation: { fontSize: 17, lineHeight: 26 },
  source: { fontSize: 15, lineHeight: 20 },
  center: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  strong: { fontWeight: '600' },
  panel: { paddingHorizontal: screenPadding, paddingBottom: spacing.xs, rowGap: spacing.sm },
  row: { flexDirection: 'row', columnGap: spacing.sm },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  levels: { flexDirection: 'row', borderRadius: 16, padding: 3 },
  level: {
    flex: 1,
    minHeight: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  levelText: { fontSize: 15, lineHeight: 20 },
  rate: {
    flex: 1,
    minHeight: 64,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  rateText: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  rateWhen: { fontSize: 14, lineHeight: 19 },
});
