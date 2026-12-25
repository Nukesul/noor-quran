import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';
import { HADITH_COLLECTIONS } from '../../constants/hadithCollections';
import { meaningOf, readingOf } from '../../constants/spokenWords';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import {
  countToday,
  increment,
  milestone,
  ROUND,
  setToday,
} from '../../services/dhikr/tasbihLogic';
import { loadTasbih, saveTasbih, type TasbihState } from '../../services/dhikr/tasbihStore';
import { classifyGesture } from '../../services/gestures/intent';
import { dayNumber } from '../../services/hifz/schedule';
import { ARABIC_FONT, screenPadding, spacing, type, useColors } from '../../theme';
import { cyrillicReading } from '../../services/quran/cyrillic';
import { quranWords, wordTranslits } from '../../services/study/words';
import { useDhikrContent, type DhikrAyah } from '../adhkar/useDhikrContent';
import { useReduceMotion } from '../hifz/useReduceMotion';
import { BeadRing } from './BeadRing';
import { entryFor, FIRST_DHIKR, prophetName, targetOf, type DhikrEntry } from './dhikrList';
import { DhikrPicker } from './DhikrPicker';

const UNDO_MS = 6000;
const KEEP_AWAKE_TAG = 'tasbih';
const KEEP_AWAKE_MS = 2 * 60 * 1000;
const RING_MAX = 320;
const RING_MIN = 140;

type OpenHadith = (
  collection: 'bukhari' | 'muslim' | 'abudawud',
  book: number,
  number: number,
) => void;

/**
 * The electronic tasbih: the words on top, the beads under them.
 *
 * The whole middle of the screen counts: tap anywhere, or draw the finger down
 * as if moving a bead. Everything else is a button with its name on it — no
 * gesture has to be known. The ring takes the room the words leave it, so long
 * words and small screens never lie over each other.
 */
export function TasbihView({ onOpenHadith }: { onOpenHadith: OpenHadith }) {
  const { t } = useTranslation();
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const day = dayNumber(new Date());

  const [state, setState] = useState<TasbihState>({ selected: FIRST_DHIKR, counts: {} });
  const [choosing, setChoosing] = useState(false);
  const [undo, setUndo] = useState<{ key: string; count: number } | null>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let alive = true;
    void loadTasbih(FIRST_DHIKR).then((loaded) => {
      if (alive) setState(loaded);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  const commit = useCallback((next: TasbihState) => {
    stateRef.current = next;
    setState(next);
    void saveTasbih(next);
  }, []);

  const entry = entryFor(state.selected);
  const target = targetOf(entry);
  const count = countToday(state.counts, entry.key, day);
  const total = state.counts[entry.key]?.total ?? 0;

  // The words slide in when the dhikr changes, so the change is felt.
  const slide = useRef(new Animated.Value(0)).current;
  const select = (key: string) => {
    setChoosing(false);
    commit({ ...stateRef.current, selected: key });
    if (reduceMotion) return;
    slide.setValue(24);
    Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }).start();
  };

  const awakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (awakeTimer.current) clearTimeout(awakeTimer.current);
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
    },
    [],
  );

  const bead = useCallback(() => {
    const current = stateRef.current;
    const key = current.selected;
    const next = increment(current.counts, key, day);
    commit({ ...current, counts: next });
    // The screen stays on while counting, and may sleep again two minutes after
    // the last bead — a hundred or a thousand should not be cut off by the lock.
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
    if (awakeTimer.current) clearTimeout(awakeTimer.current);
    awakeTimer.current = setTimeout(() => {
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
    }, KEEP_AWAKE_MS);
    const reached = milestone(next[key].today, targetOf(entryFor(key)));
    const felt =
      reached === 'target'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(
            reached === 'round'
              ? Haptics.ImpactFeedbackStyle.Medium
              : Haptics.ImpactFeedbackStyle.Light,
          );
    void felt.catch(() => undefined);
  }, [commit, day]);

  const setCount = (key: string, value: number) => {
    const current = stateRef.current;
    commit({ ...current, counts: setToday(current.counts, key, day, value) });
  };
  const reset = () => {
    setUndo({ key: entry.key, count });
    setCount(entry.key, 0);
  };

  // One touch, one bead: a tap or a swipe down. A slip to the side is neither.
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderRelease: (_, { dx, dy }) => {
          const meant = classifyGesture({ dx, dy });
          if (meant === 'tap' || meant === 'down') bead();
        },
      }),
    [bead],
  );

  const ring = Math.max(
    RING_MIN,
    Math.min(room.width - screenPadding * 2, room.height - spacing.md * 2, RING_MAX),
  );
  // Hundreds must fit between the beads of the smallest ring too.
  const digits = Math.min(76, Math.round(ring * 0.26));

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.head,
          entry.kind === 'prophet' && styles.headLong,
          { transform: [{ translateX: slide }] },
        ]}
      >
        {/* What does not fit scrolls, and the bar at the side says so. */}
        <ScrollView
          style={styles.words}
          contentContainerStyle={styles.wordsInside}
          persistentScrollbar
        >
          <Words entry={entry} />
          <Source entry={entry} onOpenHadith={onOpenHadith} />
        </ScrollView>
        <Tap
          onPress={() => setChoosing(true)}
          accessibilityRole="button"
          radius={24}
          style={[styles.pill, { backgroundColor: colors.surface }]}
        >
          <Text style={[type.body, styles.strong, { color: colors.accent }]}>
            {t('dhikr.choose')}
          </Text>
          <Feather name="chevron-down" size={20} color={colors.accent} />
        </Tap>
      </Animated.View>

      <View
        style={styles.counter}
        onLayout={({ nativeEvent: { layout } }) =>
          setRoom({ width: layout.width, height: layout.height })
        }
        {...responder.panHandlers}
        accessible
        accessibilityRole="button"
        accessibilityLabel={t('dhikr.counterA11y', { count })}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={bead}
      >
        {room.height > 0 && (
          <View style={{ width: ring, height: ring }} pointerEvents="none">
            <BeadRing count={count} size={ring} reduceMotion={reduceMotion} />
            <View style={styles.inside}>
              <Text
                style={[
                  styles.number,
                  { color: colors.textPrimary, fontSize: digits, lineHeight: digits * 1.15 },
                ]}
                maxFontSizeMultiplier={1}
              >
                {count}
              </Text>
              <Text
                style={[type.body, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={1.2}
              >
                {target === null
                  ? count > 0
                    ? t('dhikr.round', { n: Math.floor((count - 1) / ROUND) + 1 })
                    : ''
                  : count >= target
                    ? t('dhikr.reached', { target })
                    : t('dhikr.of', { target })}
              </Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.foot}>
        {undo ? (
          <>
            <Text style={[type.body, styles.grow, { color: colors.textSecondary }]}>
              {t('dhikr.resetDone')}
            </Text>
            <FootButton
              icon="corner-up-left"
              label={t('dhikr.undo')}
              onPress={() => {
                setCount(undo.key, undo.count);
                setUndo(null);
              }}
            />
          </>
        ) : count === 0 ? (
          <Text style={[type.body, styles.hint, { color: colors.textSecondary }]}>
            {t('dhikr.hint')}
          </Text>
        ) : (
          <>
            <Text style={[type.body, styles.grow, { color: colors.textSecondary }]}>
              {total > count ? t('dhikr.total', { n: total }) : ''}
            </Text>
            <FootButton icon="rotate-ccw" label={t('dhikr.reset')} onPress={reset} />
          </>
        )}
      </View>

      <DhikrPicker
        shown={choosing}
        selected={entry.key}
        onSelect={select}
        onClose={() => setChoosing(false)}
      />
    </View>
  );
}

function FootButton({
  icon,
  label,
  onPress,
}: {
  icon: 'rotate-ccw' | 'corner-up-left';
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Tap onPress={onPress} accessibilityRole="button" radius={24} style={styles.footButton}>
      <Feather name={icon} size={20} color={colors.accent} />
      <Text style={[type.body, styles.strong, { color: colors.accent }]}>{label}</Text>
    </Tap>
  );
}

/** The words being counted: a phrase, or a prophet's supplication from the Quran. */
function Words({ entry }: { entry: DhikrEntry }) {
  const { language } = useTranslation();
  const colors = useColors();
  if (entry.kind === 'prophet') return <ProphetWords entry={entry} />;
  const { dhikr } = entry;
  const long = dhikr.arabic.length > 40;
  return (
    <>
      <ArabicText
        style={[styles.arabic, long && styles.arabicLong, { color: colors.textPrimary }]}
        // A long one wraps as it needs: held to a number of lines, its last marks may be cut.
        adjustsFontSizeToFit={!long}
        numberOfLines={long ? undefined : 1}
      >
        {dhikr.arabic}
      </ArabicText>
      <Text style={[styles.reading, long && styles.readingLong, { color: colors.textPrimary }]}>
        {readingOf(dhikr, language)}
      </Text>
      <Text style={[styles.meaning, { color: colors.textSecondary }]}>
        {meaningOf(dhikr, language)}
      </Text>
    </>
  );
}

function ProphetWords({ entry }: { entry: Extract<DhikrEntry, { kind: 'prophet' }> }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const { surah, from, to, says = 0 } = entry.dua;
  const { state, retry } = useDhikrContent({ kind: 'quran', surah, from, to });
  const ayahs =
    state.status === 'ready' && state.content.kind === 'quran' ? state.content.ayahs : null;
  /** How it is read: only what one says, without the story before it. */
  const reading = (ayah: DhikrAyah) => {
    if (says === 0 || ayah.number !== from) return ayah.translit;
    const words = quranWords(ayah.arabic);
    if (language !== 'en') return cyrillicReading(words.slice(says), language);
    return (
      wordTranslits(ayah.translit ?? '', words.length)
        ?.slice(says)
        .join(' ') ?? ayah.translit
    );
  };

  return (
    <>
      <Text style={[type.body, styles.strong, { color: colors.accent }]}>
        {t('dhikr.prophetDua', { name: prophetName(entry, language) })}
      </Text>
      {ayahs ? (
        <>
          <ArabicText style={[styles.arabic, styles.arabicLong, { color: colors.textPrimary }]}>
            {ayahs.map((ayah) => {
              const words = quranWords(ayah.arabic);
              const story = ayah.number === from ? says : 0;
              return (
                <Text key={ayah.number}>
                  {story > 0 && (
                    <Text style={{ color: colors.textSecondary }}>
                      {words.slice(0, story).join(' ')}{' '}
                    </Text>
                  )}
                  {words.slice(story).join(' ')}
                  <Text style={{ color: colors.accent }}> ﴿{ayah.number}﴾ </Text>
                </Text>
              );
            })}
          </ArabicText>
          <Text style={[styles.reading, styles.readingLong, { color: colors.textPrimary }]}>
            {ayahs.map(reading).join(' ')}
          </Text>
          <Text style={[styles.meaning, { color: colors.textSecondary }]}>
            {ayahs.map((ayah) => ayah.translation).join(' ')}
          </Text>
        </>
      ) : state.status === 'error' ? (
        <Text onPress={retry} style={[styles.meaning, { color: colors.textSecondary }]}>
          {t('adhkar.loadError')} {t('adhkar.retry')}
        </Text>
      ) : (
        <View style={styles.loading} />
      )}
    </>
  );
}

/** Where the words come from: a hadith opens, an ayah is only named. */
function Source({ entry, onOpenHadith }: { entry: DhikrEntry; onOpenHadith: OpenHadith }) {
  const { language, surahName } = useTranslation();
  const colors = useColors();
  if (entry.kind === 'prophet') {
    const { surah, from, to } = entry.dua;
    return (
      <Text style={[type.small, styles.source, { color: colors.textSecondary }]}>
        {surahName(SURAH_INDEX[surah - 1])}, {surah}:{from}
        {to > from ? `–${to}` : ''}
      </Text>
    );
  }
  const { ref } = entry.dhikr;
  const collection = HADITH_COLLECTIONS.find((item) => item.id === ref.collection);
  return (
    <Tap
      onPress={() => onOpenHadith(ref.collection, ref.book, ref.number)}
      accessibilityRole="link"
      radius={14}
      style={styles.sourceTap}
    >
      <Text style={[type.small, { color: colors.textSecondary }]}>
        {language === 'en' ? collection?.nameEn : collection?.nameRu}, № {ref.number}
      </Text>
      <Feather name="chevron-right" size={16} color={colors.textSecondary} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // Never more than half: the beads need the rest.
  head: { maxHeight: '52%', alignItems: 'center', paddingTop: spacing.sm },
  // A whole ayah with its reading: the words matter more than a large ring.
  headLong: { maxHeight: '62%' },
  words: { flexGrow: 0, flexShrink: 1, width: '100%' },
  wordsInside: { alignItems: 'center', rowGap: 4, paddingHorizontal: screenPadding },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 40,
    lineHeight: 80,
    textAlign: 'center',
    writingDirection: 'rtl',
    width: '100%',
  },
  arabicLong: { fontSize: 26, lineHeight: 52 },
  reading: { fontSize: 22, lineHeight: 30, fontWeight: '500', textAlign: 'center' },
  readingLong: { fontSize: 18, lineHeight: 26 },
  meaning: { fontSize: 17, lineHeight: 25, textAlign: 'center' },
  loading: { height: 120 },
  source: { marginTop: 6 },
  sourceTap: { flexDirection: 'row', alignItems: 'center', columnGap: 4, minHeight: 44 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: 20,
    marginTop: 6,
  },
  strong: { fontWeight: '600' },
  counter: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: RING_MIN },
  inside: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 500, not 200: hairline digits vanish for weaker eyes.
  number: { fontWeight: '500', fontVariant: ['tabular-nums'] },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingHorizontal: screenPadding,
    marginBottom: spacing.sm,
  },
  grow: { flex: 1 },
  hint: { flex: 1, textAlign: 'center' },
  footButton: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
    minHeight: 52,
    paddingHorizontal: 12,
    marginRight: -12,
  },
});
