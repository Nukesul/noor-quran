import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Tap, tick, useReduceMotion } from '../../components/motion';
import type { HadithCollection } from '../../constants/hadithCollections';
import { SEARCH_TOPICS, topicTitle } from '../../constants/searchTopics';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { ReadingIn, useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useKeyboardTop } from '../../hooks/useKeyboardTop';
import { Speaking, useTranslation } from '../../locales';
import { AT, factsLike } from '../../services/ask/facts';
import { prepareQuran } from '../../services/ask/quranIndex';
import { languageOf } from '../../services/ask/spoken';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';
import { screenPadding, SERIF_FONT, spacing, useColors } from '../../theme';
import { AskField, FIELD } from './AskField';
import { Chip, rise, Thinking, type FeatherName } from './pieces';
import { Reply, type Doors, type Example } from './Reply';
import { openMosques, type Inside } from './rooms';
import { Star } from './Star';
import { useAnswer } from './useAnswer';

/** More choices than this at once are read, not seen. */
const HINTS = 4;

/**
 * One place to ask anything: how to pray, what one may do in a fast, an ayah, a
 * prayer's time, what to do with sorrow. The field comes down from Today to the
 * thumb, the star opens; the answer arrives word by word, and after that
 * nothing moves.
 *
 * It is a talk: a greeting is greeted back, a question is answered in two or
 * three sentences with one source under them, and the rest waits behind a tap.
 * Every answer is the app's own: its words were written beforehand, ayahs come
 * from the bundled Quran, hadiths from the stored books, times from the phone's
 * own reckoning. There is no AI behind it, and the screen says so.
 */
export function AskScreen({
  question: first,
  from,
  onBack,
  onOpenAyah,
  onOpenHadith,
  onOpen,
}: {
  /** Asked before leaving for an ayah: shown again on the way back. */
  question?: string;
  /** Where the field stood on Today: it comes down from there. */
  from?: number;
  onBack: () => void;
  onOpenAyah: (surah: number, ayah: number, question: string) => void;
  onOpenHadith: (
    collection: HadithCollection['id'],
    book: number,
    number: number,
    question: string,
  ) => void;
  /** Another part of the app, where the answer leads. */
  onOpen: (room: Inside, question: string) => void;
}) {
  const { t, language, surahName } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const screen = useWindowDimensions().height;
  const { selected } = useQuranTranslation();
  const { question, reply, busy, ask, clear } = useAnswer(
    selected.editions.translation.language === 'ky',
    first,
  );
  const [text, setText] = useState('');
  const field = useRef<TextInput>(null);
  const scroll = useRef<ScrollView>(null);

  // The keyboard's top edge, and how much of this screen it covers. Where the
  // system already shrinks the window, that is nothing.
  const [height, setHeight] = useState(screen);
  const keyboard = useKeyboardTop();
  const covered = keyboard === null ? 0 : Math.max(0, height - keyboard);
  const foot = keyboard === null ? Math.max(insets.bottom, 12) + 8 : covered + 10;

  // The field comes down from its place on Today.
  const fall = useSharedValue(
    first || reduce || from === undefined
      ? 0
      : Math.min(0, from - (screen - FIELD - Math.max(insets.bottom, 12) - 8)),
  );
  useEffect(() => {
    if (first) return;
    fall.value = withTiming(0, { duration: 460, easing: Easing.bezier(0.3, 0.9, 0.25, 1) });
    // The keyboard waits until the field has landed, so the two do not fight.
    const timer = setTimeout(() => field.current?.focus(), 620);
    return () => clearTimeout(timer);
  }, [fall, first]);
  const fallen = useAnimatedStyle(() => ({ transform: [{ translateY: fall.value }] }));

  // The words of the Quran are made ready once the screen has arrived.
  useEffect(() => {
    const timer = setTimeout(() => void prepareQuran(), 700);
    return () => clearTimeout(timer);
  }, []);

  const send = (value: string) => {
    if (!value.trim()) return;
    tick('tap');
    Keyboard.dismiss();
    setText('');
    scroll.current?.scrollTo({ y: 0, animated: false });
    void ask(value);
  };
  const again = () => {
    clear();
    setText('');
    field.current?.focus();
  };

  const typed = text.trim();
  const hints = useMemo(() => {
    if (typed.length < 2) return [];
    // Offered in the language it is typed in, as it will be answered.
    const spoken = languageOf(typed, language);
    const at = AT[spoken];
    const surahs = findSurahs(typed, SURAH_NAMES, 2).map((number) => ({
      key: `s${number}`,
      icon: 'book-open' as FeatherName,
      title: `${number}. ${surahName(SURAH_INDEX[number - 1])}`,
      open: () => onOpenAyah(number, 1, question),
    }));
    const questions = factsLike(typed, at, HINTS).map((fact) => ({
      key: fact.id,
      icon: 'help-circle' as FeatherName,
      title: fact.q[at],
      open: () => send(fact.q[at]),
    }));
    const low = typed.toLowerCase();
    const topics = SEARCH_TOPICS.filter((topic) =>
      topicTitle(topic, spoken)
        .toLowerCase()
        .split(/[\s()-]+/)
        .some((word) => word.startsWith(low)),
    )
      .slice(0, 1)
      .map((topic) => ({
        key: topic.id,
        icon: topic.icon as FeatherName,
        title: topicTitle(topic, spoken),
        // The topic's first word is enough for it to be understood.
        open: () => send(topicTitle(topic, spoken).split(/\s/)[0]),
      }));
    return [...surahs, ...topics, ...questions].slice(0, HINTS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, language]);

  const examples: Example[] = [
    { icon: 'help-circle', title: t('ask.ex1') },
    { icon: 'sun', title: t('ask.ex2') },
    { icon: 'help-circle', title: t('ask.ex3') },
    { icon: 'heart', title: t('ask.ex4') },
  ];
  const doors: Doors = {
    onAyah: (surah, ayah) => onOpenAyah(surah, ayah, question),
    onHadith: (collection, book, number) => onOpenHadith(collection, book, number, question),
    onRoom: (room) => (room === 'map' ? openMosques(language) : onOpen(room, question)),
    onAsk: send,
  };

  const writing = keyboard !== null;
  return (
    <View
      style={[styles.container, { backgroundColor: colors.background }]}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
    >
      <View style={[styles.head, { paddingTop: insets.top + 4 }]}>
        <Tap
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          radius={24}
          style={styles.back}
        >
          <Feather name="chevron-left" size={28} color={colors.textPrimary} />
        </Tap>
        {question !== '' && (
          <Tap onPress={again} accessibilityRole="button" radius={20} style={styles.again}>
            <Text style={[styles.againText, { color: colors.highlight }]}>{t('ask.new')}</Text>
          </Tap>
        )}
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={[styles.content, { paddingBottom: foot + FIELD + 28 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {question === '' ? (
          <View style={styles.greeting}>
            {!writing && (
              <View style={styles.welcome}>
                <Star size={76} mode="open" />
                <Reanimated.View entering={rise(2)}>
                  <Text
                    style={[styles.title, { color: colors.textPrimary }]}
                    accessibilityRole="header"
                    maxFontSizeMultiplier={1.2}
                  >
                    {t('ask.title')}
                  </Text>
                </Reanimated.View>
                <Reanimated.View entering={rise(3)}>
                  <Text style={[styles.about, { color: colors.textSecondary }]}>
                    {t('ask.lead')}
                  </Text>
                </Reanimated.View>
              </View>
            )}
            <View style={styles.chips}>
              {typed.length < 2
                ? examples.map((item, index) => (
                    <Chip
                      key={item.title}
                      {...item}
                      index={index + 4}
                      onPress={() => send(item.title)}
                    />
                  ))
                : hints.map(({ key, icon, title, open }) => (
                    <Chip key={key} icon={icon} title={title} index={0} onPress={open} />
                  ))}
            </View>
          </View>
        ) : (
          <>
            <Reanimated.View
              key={question}
              entering={rise(0)}
              style={[styles.bubble, { backgroundColor: colors.surface }]}
            >
              <Text style={[styles.asked, { color: colors.textPrimary }]}>{question}</Text>
            </Reanimated.View>
            {busy && <Thinking />}
            {reply && (
              <Speaking language={reply.language}>
                <ReadingIn language={reply.language === language ? null : reply.language}>
                  <Reply key={question} reply={reply} examples={examples} doors={doors} />
                </ReadingIn>
              </Speaking>
            )}
          </>
        )}
      </ScrollView>

      {/* Answers slide under the field, not through it. */}
      <View pointerEvents="none" style={[styles.veil, { height: foot + FIELD + 34 }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="veil" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
              <Stop offset="0.4" stopColor={colors.background} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#veil)" />
        </Svg>
      </View>
      <Reanimated.View style={[styles.dock, { bottom: foot }, fallen]}>
        <AskField
          input={field}
          value={text}
          onChange={setText}
          onSend={() => send(text)}
          busy={busy}
        />
      </Reanimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  again: { marginLeft: 'auto', minHeight: 48, justifyContent: 'center', paddingHorizontal: 14 },
  againText: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  content: { flexGrow: 1, paddingHorizontal: screenPadding, paddingTop: 8 },
  greeting: { flex: 1, justifyContent: 'flex-end' },
  welcome: { flex: 1, justifyContent: 'center', rowGap: 14, paddingBottom: spacing.lg },
  title: { fontFamily: SERIF_FONT, fontSize: 38, lineHeight: 46 },
  about: { fontSize: 17, lineHeight: 25 },
  chips: { rowGap: 8, alignItems: 'flex-start' },
  bubble: {
    alignSelf: 'flex-end',
    maxWidth: '82%',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    borderBottomRightRadius: 8,
    marginBottom: 26,
  },
  asked: { fontSize: 18, lineHeight: 25 },
  veil: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  dock: { position: 'absolute', left: screenPadding, right: screenPadding },
});
