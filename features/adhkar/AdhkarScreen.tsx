import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';

import { AnnotatedText } from '../../components/AnnotatedText';
import { BackButton } from '../../components/BackButton';
import { SafeArea } from '../../components/SafeArea';
import { SwipeCard } from '../../components/SwipeCard';
import { useScreenEdges } from '../../components/TabBar';
import { ADHKAR_CATEGORIES, type AdhkarCategoryId, type Dhikr } from '../../constants/adhkar';
import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { meaningOf, readingOf } from '../../constants/spokenWords';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation, type TranslationKey } from '../../locales';
import {
  countKey,
  loadAdhkarDay,
  saveAdhkarDay,
  type AdhkarDay,
} from '../../services/adhkar/adhkarProgress';
import { firstUnfinished } from '../../services/gestures/swipe';
import { hadithStudyId } from '../../services/study/queue';
import { isShortHadith } from '../../services/study/shortHadith';
import { dayNumber } from '../../services/hifz/schedule';
import {
  ARABIC_FONT,
  SERIF_SEMI,
  screenPadding,
  spacing,
  type,
  typography,
  useColors,
} from '../../theme';
import { HadithText } from '../hadith/HadithText';
import { useReduceMotion } from '../hifz/useReduceMotion';
import { useDhikrContent } from './useDhikrContent';
import { useAdhkarOrder } from './useAdhkarOrder';
import { useWordRecitation } from '../study/useWordRecitation';
import { usePrayerState } from '../../services/prayer/prayerStore';
import { adhkarNow } from '../prayer/adhkarNow';

interface AdhkarScreenProps {
  /** The list to open; by the hour when absent. */
  initialCategory?: AdhkarCategoryId;
  onCategoryChange?: (category: AdhkarCategoryId) => void;
  onOpenHadith: (collection: HadithCollection['id'], book: number, number: number) => void;
  /** Opens the study screen for this text, when it can be learned. */
  onStudy?: (id: string) => void;
  /** Absent at the root of a tab. */
  onBack?: () => void;
  /** Inside the Dhikr tab, under its own switch: no title, no safe area of its own. */
  embedded?: boolean;
}

const CATEGORY_LABEL: Record<AdhkarCategoryId, TranslationKey> = {
  morning: 'adhkar.cat.morning',
  evening: 'adhkar.cat.evening',
  sleep: 'adhkar.cat.sleep',
  waking: 'adhkar.cat.waking',
  prayer: 'adhkar.cat.prayer',
  day: 'adhkar.cat.day',
};

/** In the order of a day. One row that scrolls: three rows of pills read as a puzzle. */
const ORDER: readonly AdhkarCategoryId[] = [
  'morning',
  'prayer',
  'evening',
  'sleep',
  'waking',
  'day',
];

/** Pause on a finished card before the next one slides in, so the "done" is seen. */
const ADVANCE_MS = 450;

/**
 * Adhkar one card at a time.
 *
 * The large button counts each repetition; when the count is reached the card
 * marks itself done and the next one comes. The arrows beside it move between
 * cards, and so does a swipe. Long texts scroll inside the card. Counts are per day.
 */
export function AdhkarScreen({
  initialCategory,
  onCategoryChange,
  onOpenHadith,
  onStudy,
  onBack,
  embedded,
}: AdhkarScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const reduceMotion = useReduceMotion();
  const today = dayNumber(new Date());
  const prayer = usePrayerState();
  const [category, setCategory] = useState<AdhkarCategoryId>(
    () => initialCategory ?? adhkarNow(prayer, new Date()),
  );
  // Once the city is read from storage, follow the real prayer times — unless a list was chosen.
  const picked = useRef(!!initialCategory);
  useEffect(() => {
    if (prayer?.place && !picked.current) setCategory(adhkarNow(prayer, new Date()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prayer?.place]);
  const [progress, setProgress] = useState<AdhkarDay>({ day: today, counts: {} });
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0);
  const row = useRef<ScrollView>(null);
  const chipX = useRef<Partial<Record<AdhkarCategoryId, number>>>({});
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);

  const list = (ADHKAR_CATEGORIES.find((item) => item.id === category) ?? ADHKAR_CATEGORIES[0])
    .items;
  const doneFlags = useMemo(
    () => list.map((item) => (progress.counts[countKey(category, item.id)] ?? 0) >= item.count),
    [list, progress, category],
  );
  const allDone = doneFlags.every(Boolean);

  useEffect(() => {
    let alive = true;
    void loadAdhkarDay(today).then((day) => {
      if (!alive) return;
      setProgress(day);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [today]);

  // Each list opens on its first unfinished card.
  useEffect(() => {
    if (!loaded) return;
    // A finished list opens on its end state.
    setIndex(doneFlags.every(Boolean) ? list.length - 1 : firstUnfinished(doneFlags));
    // Only when the list changes or progress first arrives, not on every count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, loaded]);

  useEffect(
    () => () => {
      if (advance.current) clearTimeout(advance.current);
    },
    [],
  );

  const choose = (id: AdhkarCategoryId) => {
    picked.current = true;
    setCategory(id);
    onCategoryChange?.(id);
  };

  const setCount = useCallback(
    (key: string, value: number) => {
      setProgress((current) => {
        const base = current.day === today ? current : { day: today, counts: {} };
        const next = { day: today, counts: { ...base.counts, [key]: value } };
        void saveAdhkarDay(next);
        return next;
      });
    },
    [today],
  );

  // When the list of now arrives with the city, keep its chip in view.
  useEffect(() => {
    const x = chipX.current[category];
    if (x !== undefined) row.current?.scrollTo({ x: Math.max(0, x - 24) });
  }, [category]);

  const dhikr = list[Math.min(index, list.length - 1)];
  const key = countKey(category, dhikr.id);
  const count = progress.counts[key] ?? 0;

  const tap = () => {
    if (count >= dhikr.count) return;
    const next = count + 1;
    setCount(key, next);
    if (next < dhikr.count) {
      void Haptics.selectionAsync().catch(() => undefined);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    if (index < list.length - 1) {
      advance.current = setTimeout(() => setIndex((value) => value + 1), ADVANCE_MS);
    }
  };

  const Container = embedded ? View : SafeArea;

  return (
    <Container
      style={[styles.container, { backgroundColor: colors.background }]}
      {...(embedded ? {} : { edges })}
    >
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />}
      {!embedded && (
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('adhkar.title')}</Text>
      )}

      <ScrollView
        ref={row}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
        style={styles.tabsRow}
        accessibilityRole="tablist"
      >
        {ORDER.map((id) => (
          <View
            key={id}
            onLayout={(event) => {
              chipX.current[id] = event.nativeEvent.layout.x;
              // The list of now may sit off to the right: bring it into view once.
              if (id === category) {
                row.current?.scrollTo({ x: Math.max(0, event.nativeEvent.layout.x - 24) });
              }
            }}
          >
            <Chip
              label={t(CATEGORY_LABEL[id])}
              active={id === category}
              onPress={() => choose(id)}
            />
          </View>
        ))}
      </ScrollView>

      <View
        style={styles.place}
        accessible
        accessibilityLabel={t('adhkar.place', { n: index + 1, total: list.length })}
      >
        {list.map((item, i) => (
          <View
            key={item.id}
            style={[
              styles.part,
              {
                backgroundColor: doneFlags[i]
                  ? colors.accent
                  : i === index
                    ? colors.textSecondary
                    : colors.accentSoft,
              },
            ]}
          />
        ))}
        <Text style={[type.small, styles.placeText, { color: colors.textSecondary }]}>
          {t('adhkar.place', { n: index + 1, total: list.length })}
        </Text>
      </View>

      {allDone && index === list.length - 1 ? (
        <DoneState
          onRestart={() => {
            list.forEach((item) => setCount(countKey(category, item.id), 0));
            setIndex(0);
          }}
        />
      ) : (
        <SwipeCard
          key={category}
          style={styles.pager}
          reduceMotion={reduceMotion}
          onSwipeLeft={index < list.length - 1 ? () => setIndex(index + 1) : undefined}
          onSwipeRight={index > 0 ? () => setIndex(index - 1) : undefined}
        >
          <DhikrCard
            key={key}
            dhikr={dhikr}
            count={count}
            onTap={tap}
            onBack={index > 0 ? () => setIndex(index - 1) : undefined}
            onNext={index < list.length - 1 ? () => setIndex(index + 1) : undefined}
            onOpenHadith={onOpenHadith}
            onStudy={onStudy}
          />
        </SwipeCard>
      )}
    </Container>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: active ? colors.accent : colors.surface },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: active ? colors.onAccent : colors.textSecondary },
          active && styles.chipActive,
        ]}
      >
        {label}
      </Text>
    </Tap>
  );
}

function DoneState({ onRestart }: { onRestart: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <View style={styles.done}>
      <View style={[styles.doneMark, { backgroundColor: colors.surface }]}>
        <Feather name="check" size={28} color={colors.accent} />
      </View>
      <Text style={[styles.doneText, { color: colors.textPrimary }]}>{t('adhkar.allDone')}</Text>
      <Tap onPress={onRestart} accessibilityRole="button" style={styles.restart}>
        <Text style={[styles.restartText, { color: colors.textSecondary }]}>
          {t('adhkar.restart')}
        </Text>
      </Tap>
    </View>
  );
}

function collectionName(id: HadithCollection['id'], language: string): string {
  const collection = HADITH_COLLECTIONS.find((item) => item.id === id);
  if (!collection) return id;
  return language === 'en' ? collection.nameEn : collection.nameRu;
}

/** One dhikr filling the screen. The text counts on tap; links inside keep their own taps. */
function DhikrCard({
  dhikr,
  count,
  onTap,
  onBack,
  onNext,
  onOpenHadith,
  onStudy,
}: {
  dhikr: Dhikr;
  count: number;
  onTap: () => void;
  /** The neighbours in the list; absent at its ends. */
  onBack?: () => void;
  onNext?: () => void;
  onOpenHadith: AdhkarScreenProps['onOpenHadith'];
  onStudy?: (id: string) => void;
}) {
  const { t, language, surahName } = useTranslation();
  const colors = useColors();
  const { state, retry } = useDhikrContent(dhikr.source);
  const [order, setOrder] = useAdhkarOrder();
  const meaningFirst = order === 'meaning';

  /**
   * The three parts of a dhikr in the order the person reads best: for most,
   * what it means and how to say it come first and the Arabic after; for one
   * who reads Arabic, the Arabic first.
   */
  const ordered = (arabic: ReactNode, translit: string | null, meaning: ReactNode) =>
    meaningFirst ? (
      <>
        {meaning}
        {!!translit && (
          <>
            <Text style={[styles.caption, { color: colors.textSecondary }]}>
              {t('adhkar.howToSay')}
            </Text>
            <Text style={[styles.translitFirst, { color: colors.textPrimary }]}>{translit}</Text>
          </>
        )}
        <View style={styles.arabicGap} />
        {arabic}
      </>
    ) : (
      <>
        {arabic}
        {!!translit && (
          <Text style={[styles.wordsTranslit, { color: colors.textPrimary }]}>{translit}</Text>
        )}
        {meaning}
      </>
    );
  const meaningStyle = meaningFirst
    ? [styles.meaningFirst, { color: colors.textPrimary }]
    : [styles.translation, { color: colors.textSecondary }];
  const arabicStyle = [
    meaningFirst ? styles.arabicAfter : styles.wordsArabic,
    { color: colors.textPrimary },
  ];

  const complete = count >= dhikr.count;
  // Learnable once its text is here: Quran ayahs, or a hadith short enough to learn.
  const studyId =
    state.status !== 'ready'
      ? null
      : dhikr.source.kind === 'quran'
        ? dhikr.source.from === dhikr.source.to
          ? `${dhikr.source.surah}:${dhikr.source.from}`
          : `dua:${dhikr.source.surah}:${dhikr.source.from}-${dhikr.source.to}`
        : state.content.kind === 'hadith' && isShortHadith(state.content.hadith.arabic)
          ? hadithStudyId(dhikr.source.collection, dhikr.source.book, dhikr.source.number)
          : null;
  const title =
    language === 'en'
      ? dhikr.titleEn
      : language === 'ky'
        ? (dhikr.titleKy ?? dhikr.titleRu)
        : dhikr.titleRu;
  const countNote = language === 'en' ? dhikr.countNoteEn : dhikr.countNoteRu;
  const source = dhikr.source;
  const sourceLine =
    source.kind === 'quran'
      ? `${surahName(SURAH_INDEX[source.surah - 1])} · ${source.surah}:${source.from}${
          source.to > source.from ? `–${source.to}` : ''
        }`
      : `${collectionName(source.collection, language)}, № ${source.number}`;

  // A whole hadith exists only in Russian; say so plainly in the Kyrgyz
  // interface rather than let it look like a mistake.
  const russianNote =
    language === 'ky' ? (
      <Text style={[styles.caption, { color: colors.textSecondary }]}>{t('adhkar.inRussian')}</Text>
    ) : null;

  let body: ReactNode = null;
  if (dhikr.words) {
    // Just the words to say, cut from the hadith itself; the whole hadith is under "Источник".
    body = ordered(
      <ArabicText style={arabicStyle}>{dhikr.words.arabic}</ArabicText>,
      readingOf(dhikr.words, language),
      <Text style={meaningStyle}>{meaningOf(dhikr.words, language)}</Text>,
    );
  } else if (state.status === 'loading') {
    body = <ActivityIndicator style={styles.loading} color={colors.textSecondary} />;
  } else if (state.status === 'error') {
    body = (
      <Tap onPress={retry} accessibilityRole="button" style={styles.errorRow}>
        <Text style={[styles.errorText, { color: colors.textSecondary }]}>
          {t('adhkar.loadError')}
        </Text>
        <Text style={[styles.retry, { color: colors.accent }]}>{t('adhkar.retry')}</Text>
      </Tap>
    );
  } else if (state.content.kind === 'quran') {
    const ayahs = state.content.ayahs;
    const translit = ayahs.some((ayah) => ayah.translit)
      ? ayahs
          .map((ayah) =>
            ayah.translit ? (ayahs.length > 1 ? `(${ayah.number}) ` : '') + ayah.translit : '',
          )
          .filter(Boolean)
          .join(' ')
      : null;
    body = ordered(
      <ArabicText
        style={[meaningFirst ? styles.ayahAfter : styles.ayah, { color: colors.textPrimary }]}
      >
        {ayahs.map((ayah) => (
          <Text key={ayah.number}>
            {ayah.arabic}
            <Text style={{ color: colors.accent }}> ﴿{ayah.number}﴾ </Text>
          </Text>
        ))}
      </ArabicText>,
      translit,
      <AnnotatedText style={meaningStyle}>
        {ayahs
          .map((ayah) => (ayahs.length > 1 ? `(${ayah.number}) ` : '') + ayah.translation)
          .join(' ')}
      </AnnotatedText>,
    );
  } else {
    const hadith = state.content.hadith;
    body = (
      <HadithText hadith={hadith} emphasizeTranslit>
        {russianNote}
        {hadith.grades.length > 0 && (
          <Text style={[styles.grade, { color: colors.textSecondary }]}>
            {hadith.grades.map((item) => `${item.grade} · ${item.name}`).join('  ·  ')}
          </Text>
        )}
      </HadithText>
    );
  }

  const hasArabic = source.kind === 'quran' || !!dhikr.words;

  return (
    <View style={styles.card}>
      <ScrollView contentContainerStyle={styles.cardContent} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{title}</Text>
          {complete && <Feather name="check-circle" size={26} color={colors.accent} />}
        </View>
        <Text style={[styles.sourceLine, { color: colors.textSecondary }]}>
          {sourceLine}
          {countNote ? ` · ${countNote}` : ''}
        </Text>
        {/* Only where Alafasy's recording exists: the ayahs of the Quran. */}
        {source.kind === 'quran' && (
          <Listen
            surah={source.surah}
            from={source.from}
            to={source.to}
            key={`${source.surah}:${source.from}`}
          />
        )}
        <Tap onPress={onTap} accessibilityRole="button" accessibilityLabel={title} sink={0.995}>
          {body}
        </Tap>
        <View style={styles.links}>
          {studyId && onStudy && (
            <LinkButton
              icon="edit-3"
              label={t('study.learn')}
              onPress={() => onStudy(studyId)}
              strong
            />
          )}
          {source.kind === 'hadith' && (
            <LinkButton
              label={t('adhkar.openSource')}
              onPress={() => onOpenHadith(source.collection, source.book, source.number)}
            />
          )}
          {dhikr.basis && (
            <LinkButton
              label={t('adhkar.basis', {
                source: `${collectionName(dhikr.basis.collection, language)}, № ${dhikr.basis.number}`,
              })}
              onPress={() =>
                dhikr.basis &&
                onOpenHadith(dhikr.basis.collection, dhikr.basis.book, dhikr.basis.number)
              }
            />
          )}
          {hasArabic && (
            <LinkButton
              icon="repeat"
              label={t(meaningFirst ? 'adhkar.arabicFirst' : 'adhkar.meaningFirst')}
              onPress={() => setOrder(meaningFirst ? 'arabic' : 'meaning')}
            />
          )}
        </View>
      </ScrollView>

      <View style={styles.counterRow}>
        <Step icon="chevron-left" label={t('adhkar.previous')} onPress={onBack} />
        <Tap
          onPress={onTap}
          disabled={complete}
          accessibilityRole="button"
          accessibilityLabel={
            complete ? t('adhkar.done') : t('adhkar.counterA11y', { count, total: dhikr.count })
          }
          style={({ pressed }) => [
            styles.counter,
            { backgroundColor: complete ? colors.background : colors.accent },
            pressed && { opacity: 0.85 },
          ]}
        >
          {!complete && dhikr.count > 1 && (
            <View
              style={[
                styles.counterFill,
                { width: `${(count / dhikr.count) * 100}%`, backgroundColor: colors.onAccent },
              ]}
            />
          )}
          {complete ? (
            <>
              <Feather name="check" size={22} color={colors.accent} />
              <Text style={[styles.counterText, { color: colors.accent }]}>{t('adhkar.done')}</Text>
            </>
          ) : (
            <Text style={[styles.counterText, { color: colors.onAccent }]}>
              {dhikr.count > 1
                ? t('adhkar.markCount', { count, total: dhikr.count })
                : t('adhkar.markRead')}
            </Text>
          )}
        </Tap>
        <Step icon="chevron-right" label={t('adhkar.next')} onPress={onNext} />
      </View>
    </View>
  );
}

/** Alafasy's recitation of these ayahs, one after another. */
function Listen({ surah, from, to }: { surah: number; from: number; to: number }) {
  const { t } = useTranslation();
  const colors = useColors();
  const ayahs = useMemo(
    () => Array.from({ length: to - from + 1 }, (_, i) => from + i),
    [from, to],
  );
  const timings = useMemo(() => ayahs.map(() => null), [ayahs]);
  const audio = useWordRecitation(surah, ayahs, timings);
  const playing = audio.playing !== null;
  return (
    <Tap
      onPress={
        playing
          ? audio.stop
          : () =>
              audio.play(
                ayahs.map((_, ayah) => ({ ayah })),
                1,
              )
      }
      haptic="select"
      accessibilityRole="button"
      style={[styles.listen, { backgroundColor: playing ? colors.accent : colors.accentSoft }]}
    >
      <Feather
        name={playing ? 'square' : 'play'}
        size={15}
        color={playing ? colors.onAccent : colors.accent}
      />
      <Text style={[styles.listenText, { color: playing ? colors.onAccent : colors.accent }]}>
        {audio.failed ? t('adhkar.listenFailed') : playing ? t('adhkar.stop') : t('study.listen')}
      </Text>
    </Tap>
  );
}

/** To the dhikr before or after; faded when there is none, so the big button never moves. */
function Step({
  icon,
  label,
  onPress,
}: {
  icon: 'chevron-left' | 'chevron-right';
  label: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      radius={26}
      style={[styles.step, { backgroundColor: colors.surface }, !onPress && styles.off]}
    >
      <Feather name={icon} size={26} color={colors.accent} />
    </Tap>
  );
}

function LinkButton({
  icon = 'book-open',
  label,
  onPress,
  strong,
}: {
  icon?: 'book-open' | 'edit-3' | 'repeat';
  label: string;
  onPress: () => void;
  strong?: boolean;
}) {
  const colors = useColors();
  const color = strong ? colors.accent : colors.textSecondary;
  return (
    <Tap onPress={onPress} accessibilityRole="link" radius={14} style={styles.link}>
      <Feather name={icon} size={18} color={color} />
      <Text style={[type.body, strong && styles.learn, { color }]}>{label}</Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { ...typography.surahName, marginTop: spacing.sm, paddingHorizontal: screenPadding },
  tabsRow: { flexGrow: 0 },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
  },
  chip: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 24,
    justifyContent: 'center',
  },
  chipText: { fontSize: 17, lineHeight: 24 },
  chipActive: { fontWeight: '600' },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.md,
  },
  part: { flex: 1, height: 5, borderRadius: 2.5 },
  placeText: { marginLeft: 6 },
  pager: { paddingHorizontal: screenPadding, paddingBottom: spacing.md },
  // No box: the dhikr has the screen's whole width.
  card: { flex: 1 },
  cardContent: { paddingTop: spacing.xs, paddingBottom: spacing.lg },
  listen: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    columnGap: 8,
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: 20,
    marginTop: spacing.md,
  },
  listenText: { fontSize: 17, fontWeight: '600' },
  caption: { fontSize: 15, lineHeight: 20, fontWeight: '600', marginTop: spacing.lg },
  meaningFirst: { fontSize: 20, lineHeight: 30, marginTop: spacing.lg },
  translitFirst: { fontSize: 19, lineHeight: 29, marginTop: 4 },
  arabicGap: { height: spacing.lg },
  arabicAfter: {
    fontFamily: ARABIC_FONT,
    fontSize: 24,
    lineHeight: 48,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  ayahAfter: {
    fontFamily: ARABIC_FONT,
    fontSize: 24,
    lineHeight: 48,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md },
  cardTitle: { flex: 1, fontFamily: SERIF_SEMI, fontSize: 28, lineHeight: 36 },
  sourceLine: { fontSize: 15, lineHeight: 20, marginTop: 2 },
  loading: { marginVertical: spacing.xl },
  errorRow: { paddingVertical: spacing.md, rowGap: 4 },
  errorText: { fontSize: 15, lineHeight: 21 },
  retry: { fontSize: 15, fontWeight: '600' },
  ayah: {
    fontFamily: ARABIC_FONT,
    fontSize: 28,
    lineHeight: 56,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing.md,
  },
  translation: { fontSize: 17, lineHeight: 27, marginTop: spacing.sm },
  wordsArabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 28,
    lineHeight: 56,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing.sm,
  },
  wordsTranslit: { fontSize: 19, lineHeight: 29, marginTop: spacing.sm },
  grade: { fontSize: 15, lineHeight: 20, marginTop: spacing.sm },
  links: { marginTop: spacing.md },
  link: { flexDirection: 'row', alignItems: 'center', columnGap: 10, minHeight: 48 },
  learn: { fontWeight: '600' },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    paddingTop: spacing.md,
    // Clear of the seal below: this button is tapped fast, a hundred times over.
    paddingBottom: spacing.xxl,
  },
  counter: {
    flex: 1,
    minHeight: 60,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    overflow: 'hidden',
  },
  counterFill: { position: 'absolute', left: 0, top: 0, bottom: 0, opacity: 0.2 },
  counterText: { fontSize: 18, fontWeight: '600' },
  step: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: 0.35 },
  done: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: spacing.md,
    padding: spacing.xl,
  },
  doneMark: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontSize: 20, lineHeight: 29, textAlign: 'center' },
  restart: { minHeight: 48, justifyContent: 'center' },
  restartText: { fontSize: 17 },
});
