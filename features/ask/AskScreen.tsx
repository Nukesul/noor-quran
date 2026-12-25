import Feather from '@expo/vector-icons/Feather';
import type React from 'react';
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
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { ArabicText } from '../../components/ArabicText';
import { Tap, tick, useReduceMotion } from '../../components/motion';
import { AnnotatedText } from '../../components/AnnotatedText';
import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { SEARCH_TOPICS, topicTitle } from '../../constants/searchTopics';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation, type TranslationKey } from '../../locales';
import { prepareQuran, worth, type Found } from '../../services/ask/quranIndex';
import type { Act } from '../../services/ask/talk';
import { quranService } from '../../services/quran';
import type { HadithEntry } from '../../services/search/corpus';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';
import { splitNarration } from '../../services/text/presentation';
import {
  ARABIC_FONT,
  screenPadding,
  SERIF_FONT,
  spacing,
  tabular,
  type,
  useColors,
} from '../../theme';
import { clock, countdown } from '../prayer/format';
import { ScanIcon } from '../halal/ScanIcon';
import { useSearchCorpus } from '../search/useSearchCorpus';
import { AskField, FIELD } from './AskField';
import { Star } from './Star';
import { useAnswer, type Answer } from './useAnswer';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

const FIRST = 3;
const STEP = 5;
/** Bukhari and Muslim first; the other collections need their grades beside them. */
const TRUSTED: HadithCollection['id'][] = ['bukhari', 'muslim'];
const BUKHARI_MB = { ru: 8, en: 5 };

const rise = (index: number) =>
  FadeInDown.duration(340)
    .delay(index * 70)
    .easing(Easing.out(Easing.cubic));

/**
 * One place to ask: an ayah, a hadith, a prayer's time. The field comes down
 * from Today to the thumb, the star opens; while the books are searched light
 * runs round the field, and the answer arrives word by word. After that
 * nothing moves.
 *
 * It is a talk: a greeting is greeted back, and a question is answered in
 * words first, with one ayah under them; more ayahs and the hadiths wait
 * behind a tap. Every answer is the app's own: ayahs from the bundled Quran,
 * hadiths from the stored books, times from the phone's own reckoning. There
 * is no AI behind it, and the screen says so.
 */
export function AskScreen({
  question: first,
  from,
  onBack,
  onOpenAyah,
  onOpenHadith,
  onOpenQibla,
  onOpenHalal,
  onOpenSetup,
  onOpenGuide,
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
  onOpenQibla: () => void;
  onOpenHalal: () => void;
  onOpenSetup: () => void;
  onOpenGuide: () => void;
}) {
  const { t, language, surahName } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const screen = useWindowDimensions().height;
  const { selected } = useQuranTranslation();
  const { question, answer, greeted, busy, ask, clear } = useAnswer(
    selected.editions.translation.language === 'ky',
    first,
  );
  const [text, setText] = useState('');
  const field = useRef<TextInput>(null);
  const scroll = useRef<ScrollView>(null);

  // The keyboard's top edge, and how much of this screen it covers. Where the
  // system already shrinks the window, that is nothing.
  const [height, setHeight] = useState(screen);
  const [keyboard, setKeyboard] = useState<number | null>(null);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) =>
      setKeyboard(event.endCoordinates.screenY),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(null));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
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

  // The books are made ready once the screen has arrived.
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
    const surahs = findSurahs(typed, SURAH_NAMES, 3).map((number) => ({
      key: `s${number}`,
      icon: 'book-open' as FeatherName,
      title: `${number}. ${surahName(SURAH_INDEX[number - 1])}`,
      open: () => onOpenAyah(number, 1, question),
    }));
    const low = typed.toLowerCase();
    const topics = SEARCH_TOPICS.filter((topic) =>
      topicTitle(topic, language)
        .toLowerCase()
        .split(/[\s()-]+/)
        .some((word) => word.startsWith(low)),
    )
      .slice(0, 2)
      .map((topic) => ({
        key: topic.id,
        icon: topic.icon as FeatherName,
        title: topicTitle(topic, language),
        // The topic's first word is enough for it to be understood.
        open: () => send(topicTitle(topic, language).split(/\s/)[0]),
      }));
    return [...surahs, ...topics].slice(0, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, language]);

  const examples: { icon: FeatherName; title: string }[] = [
    { icon: 'book-open', title: t('ask.ex1') },
    { icon: 'sun', title: t('ask.ex2') },
    { icon: 'bookmark', title: t('ask.ex3') },
    { icon: 'help-circle', title: t('ask.ex4') },
  ];
  const chip = (item: { icon: FeatherName; title: string }, index: number, onPress: () => void) => (
    <Chip key={item.title} {...item} index={index} onPress={onPress} />
  );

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
                ? examples.map((item, index) => chip(item, index + 4, () => send(item.title)))
                : hints.map((item) => chip(item, 0, item.open))}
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
            {answer && greeted.length > 0 && <Say>{wordsBack(greeted, t)}</Say>}
            {answer && (
              <Reply
                key={question}
                answer={answer}
                onAyah={(surah, ayah) => onOpenAyah(surah, ayah, question)}
                onHadith={(entry) =>
                  onOpenHadith(entry.collection, entry.book, entry.number, question)
                }
                onOpenQibla={onOpenQibla}
                onOpenHalal={onOpenHalal}
                onOpenSetup={onOpenSetup}
                onOpenGuide={onOpenGuide}
                examples={examples}
                onAsk={send}
              />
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

/** Something to ask or open, in one tap. */
function Chip({
  icon,
  title,
  index,
  onPress,
}: {
  icon: FeatherName;
  title: string;
  index: number;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Reanimated.View entering={rise(index)}>
      <Tap
        onPress={onPress}
        accessibilityRole="button"
        radius={26}
        style={[styles.chip, { backgroundColor: colors.raised }]}
      >
        <Feather name={icon} size={19} color={colors.accent} />
        <Text style={[type.body, styles.shrink, { color: colors.textPrimary }]}>{title}</Text>
      </Tap>
    </Reanimated.View>
  );
}

/** The star turning, and three bars where the answer will stand. */
function Thinking() {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <Reanimated.View entering={FadeIn.duration(200)} style={styles.thinking}>
      <View style={styles.lead}>
        <Star size={34} mode="think" />
        <Text style={[type.body, { color: colors.textSecondary }]} accessibilityLiveRegion="polite">
          {t('ask.busy')}
        </Text>
      </View>
      {[100, 86, 58].map((share) => (
        <View
          key={share}
          style={[styles.bar, { width: `${share}%`, backgroundColor: colors.surface }]}
        />
      ))}
    </Reanimated.View>
  );
}

/** A line said word by word; a screen reader hears it whole. */
function Say({ children }: { children: string }) {
  const colors = useColors();
  const reduce = useReduceMotion();
  return (
    <View style={styles.lead}>
      <Star size={34} mode="still" />
      <View style={styles.words} accessible accessibilityLabel={children}>
        {reduce ? (
          <Text style={[styles.said, { color: colors.textPrimary }]}>{children}</Text>
        ) : (
          children.split(' ').map((word, index) => (
            <Reanimated.Text
              key={index}
              entering={FadeIn.duration(260).delay(Math.min(index, 24) * 40)}
              style={[styles.said, { color: colors.textPrimary }]}
            >
              {`${word} `}
            </Reanimated.Text>
          ))
        )}
      </View>
    </View>
  );
}

/** What is said back to a greeting, to thanks, to "who are you". */
function wordsBack(acts: Act[], t: (key: TranslationKey) => string): string {
  return acts.map((act) => t(`ask.talk.${act}`)).join(' ');
}

function Reply({
  answer,
  onAyah,
  onHadith,
  onOpenQibla,
  onOpenHalal,
  onOpenSetup,
  onOpenGuide,
  examples,
  onAsk,
}: {
  answer: Answer;
  onAyah: (surah: number, ayah: number) => void;
  onHadith: (entry: HadithEntry) => void;
  onOpenQibla: () => void;
  onOpenHalal: () => void;
  onOpenSetup: () => void;
  onOpenGuide: () => void;
  examples: { icon: FeatherName; title: string }[];
  onAsk: (question: string) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const button = (title: string, icon: React.ReactNode, onPress: () => void) => (
    <Reanimated.View entering={rise(3)}>
      <Tap
        onPress={onPress}
        accessibilityRole="button"
        radius={26}
        style={[styles.button, { backgroundColor: colors.accent }]}
      >
        {icon}
        <Text style={[type.body, styles.strong, { color: colors.onAccent }]}>{title}</Text>
      </Tap>
    </Reanimated.View>
  );
  const picture = (name: FeatherName) => <Feather name={name} size={20} color={colors.onAccent} />;

  switch (answer.kind) {
    case 'talk': {
      // After a greeting alone: what may one ask here?
      const open = answer.acts.every((act) => act === 'salam' || act === 'hello');
      const more = answer.acts.some((act) => act !== 'bye' && act !== 'thanks');
      // "And how are you?" — two ways to answer that the books speak to.
      const next = answer.acts.includes('how')
        ? (['ask.feel1', 'ask.feel2'] as const).map((key) => ({
            icon: 'heart' as FeatherName,
            title: t(key),
          }))
        : examples;
      return (
        <>
          <Say>{`${wordsBack(answer.acts, t)}${open ? ` ${t('ask.talk.open')}` : ''}`}</Say>
          {more && (
            <View style={[styles.chips, styles.after]}>
              {next.map((item, index) => (
                <Chip
                  key={item.title}
                  index={index + 3}
                  {...item}
                  onPress={() => onAsk(item.title)}
                />
              ))}
            </View>
          )}
        </>
      );
    }
    case 'guide':
      return (
        <>
          <Say>{t(answer.rakats ? 'ask.rakats' : 'ask.guide')}</Say>
          {button(t('guide.title'), picture('compass'), onOpenGuide)}
        </>
      );
    case 'time': {
      const name = t(`prayer.${answer.name}`);
      return (
        <>
          <Say>{t(answer.tomorrow ? 'ask.timeTomorrow' : 'ask.time', { name })}</Say>
          <Reanimated.View entering={rise(2)}>
            <Text style={[styles.clock, tabular, { color: colors.textPrimary }]}>
              {clock(answer.at)}
            </Text>
            <Text style={[styles.said, tabular, { color: colors.textPrimary }]}>
              {countdown(new Date(), answer.at, t)}
            </Text>
          </Reanimated.View>
          <Note index={4}>{t('ask.counted', { place: answer.place })}</Note>
        </>
      );
    }
    case 'noCity':
      return (
        <>
          <Say>{t('ask.noCity')}</Say>
          {button(t('ask.pickCity'), picture('map-pin'), onOpenSetup)}
        </>
      );
    case 'qibla':
      return (
        <>
          <Say>{t('ask.qibla')}</Say>
          {button(t('ask.openQibla'), picture('navigation'), onOpenQibla)}
        </>
      );
    case 'halal':
      return (
        <>
          <Say>{t('ask.halal')}</Say>
          {button(t('ask.openHalal'), <ScanIcon size={22} color={colors.onAccent} />, onOpenHalal)}
        </>
      );
    case 'ruling':
      return (
        <>
          <Say>{t(answer.ayahs.length > 0 ? 'ask.rulingAyahs' : 'ask.ruling')}</Say>
          {answer.ayahs.map((found, index) => (
            <AyahCard
              key={`${found.surah}:${found.ayah}`}
              found={found}
              index={index + 2}
              onOpen={onAyah}
            />
          ))}
          {answer.ayahs.length === 0 &&
            answer.words !== '' &&
            button(t('ask.searchWords', { words: answer.words }), picture('search'), () =>
              onAsk(answer.words),
            )}
        </>
      );
    case 'verse':
      return <VerseReply surah={answer.surah} ayah={answer.ayah} onOpen={onAyah} />;
    case 'found':
      return <FoundReply answer={answer} onAyah={onAyah} onHadith={onHadith} />;
    case 'nothing':
      return <Say>{t('ask.nothing')}</Say>;
  }
}

function Note({ children, index }: { children: string; index: number }) {
  const colors = useColors();
  return (
    <Reanimated.View entering={rise(index)}>
      <Text style={[type.small, { color: colors.textSecondary }]}>{children}</Text>
    </Reanimated.View>
  );
}

/** An ayah as the books have it: its place, the Arabic, the translation chosen for reading. */
function AyahCard({
  found,
  index,
  onOpen,
}: {
  found: Found;
  index: number;
  onOpen: (surah: number, ayah: number) => void;
}) {
  const { surahName } = useTranslation();
  const colors = useColors();
  const { selected } = useQuranTranslation();
  const verse = useMemo(() => {
    const own = quranService.getSurahSync(found.surah, selected.editions);
    if (own) return own.verses[found.ayah - 1];
    // This translation is not on the phone: the Arabic alone rather than another translation.
    const arabic = quranService.getSurahSync(found.surah)?.verses[found.ayah - 1];
    return arabic ? { ...arabic, translation: '' } : undefined;
  }, [found.surah, found.ayah, selected.editions]);
  if (!verse) return null;
  return (
    <Reanimated.View entering={rise(index)}>
      <Tap
        onPress={() => onOpen(found.surah, found.ayah)}
        accessibilityRole="button"
        sink={0.99}
        radius={16}
        style={styles.card}
      >
        <View style={styles.place}>
          <Text style={[styles.ref, styles.flex, { color: colors.highlight }]}>
            {`${surahName(SURAH_INDEX[found.surah - 1])}, ${found.surah}:${found.ayah}`}
          </Text>
          <Feather name="chevron-right" size={20} color={colors.highlight} />
        </View>
        <ArabicText style={[styles.arabic, { color: colors.textPrimary }]}>
          {verse.arabic}
        </ArabicText>
        {verse.translation !== '' && (
          <AnnotatedText style={[styles.translation, { color: colors.textPrimary }]}>
            {verse.translation}
          </AnnotatedText>
        )}
      </Tap>
    </Reanimated.View>
  );
}

function VerseReply({
  surah,
  ayah,
  onOpen,
}: {
  surah: number;
  ayah?: number;
  onOpen: (surah: number, ayah: number) => void;
}) {
  const { t, surahName, versesLabel } = useTranslation();
  const colors = useColors();
  const summary = SURAH_INDEX[surah - 1];
  const name = surahName(summary);
  return (
    <>
      <Say>
        {ayah
          ? t('ask.ayah', { surah: name, n: ayah })
          : `${name} — ${t('ask.surah', { n: surah })}, ${versesLabel(summary.versesCount)}`}
      </Say>
      <AyahCard found={{ surah, ayah: ayah ?? 1 }} index={2} onOpen={onOpen} />
      <Reanimated.View entering={rise(4)}>
        <Tap
          onPress={() => onOpen(surah, ayah ?? 1)}
          accessibilityRole="button"
          radius={26}
          style={[styles.button, { backgroundColor: colors.accent }]}
        >
          <Feather name="book-open" size={20} color={colors.onAccent} />
          <Text style={[type.body, styles.strong, { color: colors.onAccent }]}>
            {t('ask.open')}
          </Text>
        </Tap>
      </Reanimated.View>
    </>
  );
}

function FoundReply({
  answer,
  onAyah,
  onHadith,
}: {
  answer: Extract<Answer, { kind: 'found' }>;
  onAyah: (surah: number, ayah: number) => void;
  onHadith: (entry: HadithEntry) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  // Answered in words, one ayah is enough to begin with; the nearest ones only when asked for.
  const first = answer.near || answer.hadithFirst ? 0 : answer.summary ? 1 : FIRST;
  const [ayahs, setAyahs] = useState(first);
  const [hadiths, setHadiths] = useState(answer.hadithFirst ? FIRST : 0);
  const books = language === 'en' ? 'en' : 'ru';
  const corpus = useSearchCorpus('ru', books);

  const found = useMemo(() => {
    // Ranked like the ayahs, and all of them: the number said is the real one.
    return TRUSTED.flatMap((id) => corpus.hadith[id] ?? [])
      .map((entry) => ({
        entry,
        score:
          entry.collection === answer.known?.collection && entry.number === answer.known.number
            ? Infinity
            : worth(entry.search, answer.terms[books], !answer.byTopic),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.entry);
  }, [answer, books, corpus.hadith]);

  const more = (onPress: () => void) => (
    <Tap onPress={onPress} accessibilityRole="button" radius={20} style={styles.more}>
      <Text style={[type.body, styles.strong, { color: colors.accent }]}>{t('ask.more')}</Text>
    </Tap>
  );
  const heading = (title: string) => (
    <Text style={[type.heading, styles.heading, { color: colors.textPrimary }]}>{title}</Text>
  );

  const state = corpus.hadithState.bukhari;
  const hadithPart = (
    <View key="hadith" style={styles.part}>
      {hadiths > 0 && found.length > 0 && heading(t('ask.hadith'))}
      {found.slice(0, hadiths).map((entry, index) => (
        <Reanimated.View key={`${entry.collection}${entry.number}`} entering={rise(index % STEP)}>
          <Tap
            onPress={() => onHadith(entry)}
            accessibilityRole="button"
            sink={0.99}
            radius={16}
            style={styles.card}
          >
            <View style={styles.place}>
              <Text style={[styles.ref, styles.flex, { color: colors.highlight }]}>
                {`${bookName(entry.collection, language)}, № ${entry.number}`}
              </Text>
              <Feather name="chevron-right" size={20} color={colors.highlight} />
            </View>
            {/* The report, not the chain of narrators before it. */}
            <AnnotatedText style={[styles.translation, { color: colors.textPrimary }]}>
              {short(splitNarration(entry.text).body)}
            </AnnotatedText>
          </Tap>
        </Reanimated.View>
      ))}
      {hadiths > 0 && found.length > hadiths && more(() => setHadiths((n) => n + STEP))}
      {hadiths === 0 && found.length > 0 && (
        <Chip
          icon="book"
          title={t('ask.hadithOn', { n: found.length })}
          index={4}
          onPress={() => setHadiths(FIRST)}
        />
      )}
      {state === 'loading' ? (
        <Text style={[type.small, { color: colors.textSecondary }]}>{t('ask.gettingHadith')}</Text>
      ) : (
        state !== 'ready' && (
          <Tap
            onPress={() => corpus.downloadHadith('bukhari')}
            accessibilityRole="button"
            radius={26}
            style={[styles.chip, { backgroundColor: colors.raised }]}
          >
            <Feather name="download" size={19} color={colors.accent} />
            <Text style={[type.body, styles.shrink, { color: colors.textPrimary }]}>
              {t('ask.getHadith', { n: BUKHARI_MB[books] })}
            </Text>
          </Tap>
        )
      )}
    </View>
  );
  const ayahPart = answer.ayahs.length > 0 && (
    <View key="ayahs" style={styles.part}>
      {answer.hadithFirst && ayahs > 0 && heading(t('ask.ayahs'))}
      {answer.ayahs.slice(0, ayahs).map((item, index) => (
        <AyahCard
          key={`${item.surah}:${item.ayah}`}
          found={item}
          index={ayahs === first ? index + 2 : index % STEP}
          onOpen={onAyah}
        />
      ))}
      {answer.ayahs.length > ayahs &&
        (ayahs > 1 ? (
          more(() => setAyahs((n) => n + STEP))
        ) : (
          <Chip
            icon="book-open"
            title={
              answer.near
                ? t('ask.showNear')
                : t('ask.moreAyahs', { n: answer.ayahs.length - ayahs })
            }
            index={3}
            onPress={() => setAyahs(FIRST)}
          />
        ))}
    </View>
  );

  const nothing = answer.ayahs.length === 0 && found.length === 0 && state === 'ready';
  return (
    <>
      <Say>
        {nothing
          ? t('ask.nothing')
          : answer.summary && !answer.hadithFirst
            ? answer.summary
            : answer.ayahs.length === 0
              ? t('ask.onlyHadith', { words: answer.about })
              : answer.hadithFirst
                ? found.length > 0
                  ? t('ask.foundBoth', {
                      about: answer.about,
                      h: found.length,
                      n: answer.ayahs.length,
                    })
                  : state === 'missing' || state === 'error'
                    ? t('ask.hadithNeeded', { n: answer.ayahs.length })
                    : t('ask.foundWords', { words: answer.about, n: answer.ayahs.length })
                : answer.byTopic
                  ? t('ask.foundTopic', { topic: answer.about, n: answer.ayahs.length })
                  : t(answer.near ? 'ask.foundNear' : 'ask.foundWords', {
                      words: answer.about,
                      n: answer.ayahs.length,
                    })}
      </Say>
      {answer.hadithFirst ? [hadithPart, ayahPart] : [ayahPart, hadithPart]}
      {answer.summary && !answer.hadithFirst ? (
        <Note index={5}>{t('ask.inShort')}</Note>
      ) : (
        ayahs + hadiths > 0 && <Note index={5}>{t('ask.byWords')}</Note>
      )}
    </>
  );
}

function bookName(id: HadithCollection['id'], language: string): string {
  const book = HADITH_COLLECTIONS.find((item) => item.id === id);
  return book ? (language === 'en' ? book.nameEn : book.nameRu) : id;
}

/** A long report is cut at a word, with a mark: the whole of it is one tap away. */
function short(text: string): string {
  if (text.length <= 420) return text;
  return `${text.slice(0, text.lastIndexOf(' ', 400))} …`;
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
  about: { fontSize: 16, lineHeight: 24 },
  chips: { rowGap: 8, alignItems: 'flex-start' },
  after: { marginTop: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    columnGap: 12,
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 26,
  },
  shrink: { flexShrink: 1 },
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
  thinking: { rowGap: 14 },
  bar: { height: 14, borderRadius: 7 },
  lead: { flexDirection: 'row', columnGap: 12, alignItems: 'flex-start', marginBottom: 12 },
  words: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', paddingTop: 4 },
  said: { fontSize: 18, lineHeight: 27 },
  clock: { fontFamily: SERIF_FONT, fontSize: 76, lineHeight: 88 },
  card: { paddingVertical: 10, marginBottom: 6 },
  place: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  ref: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  flex: { flex: 1 },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 27,
    lineHeight: 58,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 6,
  },
  translation: { fontSize: 17, lineHeight: 27 },
  strong: { fontWeight: '600' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 10,
    minHeight: 54,
    borderRadius: 27,
    paddingHorizontal: 20,
    marginTop: 14,
    marginBottom: 12,
  },
  more: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 16 },
  part: { marginBottom: 14, rowGap: 2 },
  heading: { marginTop: 10, marginBottom: 6 },
  veil: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  dock: { position: 'absolute', left: screenPadding, right: screenPadding },
});
