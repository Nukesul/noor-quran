import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { HADITH_COLLECTIONS } from '../../constants/hadithCollections';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { classifyGesture, TAP_SLOP } from '../../services/gestures/intent';
import {
  countToday,
  increment,
  milestone,
  ROUND,
  setToday,
} from '../../services/dhikr/tasbihLogic';
import { loadTasbih, saveTasbih, type TasbihState } from '../../services/dhikr/tasbihStore';
import { dayNumber } from '../../services/hifz/schedule';
import { ARABIC_FONT, spacing, useColors } from '../../theme';
import { useDhikrContent } from '../adhkar/useDhikrContent';
import { useReduceMotion } from '../hifz/useReduceMotion';
import { BeadRing } from './BeadRing';
import { ALL_DHIKR, entryFor, FIRST_DHIKR, targetOf, type DhikrEntry } from './dhikrList';
import { DhikrPicker } from './DhikrPicker';

const LONG_PRESS_MS = 650;
const UNDO_MS = 4000;

/**
 * The electronic tasbih.
 *
 * The whole lower part of the screen is the counter: tap anywhere, or draw
 * the finger down as if moving a bead. Holding the number resets it, with a
 * moment to take that back. The phrase at the top opens the full list, which
 * is the one way to change the dhikr.
 */
const KEEP_AWAKE_TAG = 'tasbih';
const KEEP_AWAKE_MS = 2 * 60 * 1000;

export function TasbihView({
  onOpenHadith,
}: {
  onOpenHadith: (
    collection: 'bukhari' | 'muslim' | 'abudawud',
    book: number,
    number: number,
  ) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const day = dayNumber(new Date());

  const [state, setState] = useState<TasbihState>({ selected: FIRST_DHIKR, counts: {} });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [undo, setUndo] = useState<{ key: string; count: number } | null>(null);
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

  // The phrase slides a little when the dhikr changes, so the change is felt.
  const slide = useRef(new Animated.Value(0)).current;
  const select = useCallback(
    (key: string, direction: 1 | -1 = 1) => {
      commit({ ...stateRef.current, selected: key });
      if (!reduceMotion) {
        slide.setValue(direction * 24);
        Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }).start();
      }
    },
    [commit, reduceMotion, slide],
  );

  const awakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (awakeTimer.current) clearTimeout(awakeTimer.current);
      void deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
    },
    [],
  );

  const add = useCallback(() => {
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
    if (reached === 'target') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
    } else if (reached === 'round') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
  }, [commit, day]);

  const reset = useCallback(() => {
    const current = stateRef.current;
    const key = current.selected;
    const before = countToday(current.counts, key, day);
    if (before === 0) return;
    commit({ ...current, counts: setToday(current.counts, key, day, 0) });
    setUndo({ key, count: before });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
  }, [commit, day]);

  // One responder for the whole counting area: tap, swipe down, swipe sideways
  // or hold. Exactly one of them per touch.
  const longPress = useRef<{ timer: ReturnType<typeof setTimeout> | null; fired: boolean }>({
    timer: null,
    fired: false,
  });
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          longPress.current.fired = false;
          longPress.current.timer = setTimeout(() => {
            longPress.current.fired = true;
            reset();
          }, LONG_PRESS_MS);
        },
        onPanResponderMove: (_, gesture) => {
          if (Math.abs(gesture.dx) > TAP_SLOP || Math.abs(gesture.dy) > TAP_SLOP) {
            if (longPress.current.timer) clearTimeout(longPress.current.timer);
            longPress.current.timer = null;
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (longPress.current.timer) clearTimeout(longPress.current.timer);
          longPress.current.timer = null;
          if (longPress.current.fired) return;
          const intent = classifyGesture({ dx: gesture.dx, dy: gesture.dy });
          // Sideways no longer changes the dhikr: a slipped thumb lost the count.
          // The dhikr is changed by tapping its name.
          if (intent === 'tap' || intent === 'down') add();
        },
        onPanResponderTerminate: () => {
          if (longPress.current.timer) clearTimeout(longPress.current.timer);
          longPress.current.timer = null;
        },
      }),
    [add, reset, select],
  );

  const ringSize = Math.min(width - spacing.xl * 2, height * 0.42, 340);
  const round = Math.floor(Math.max(0, count - 1) / ROUND) + 1;
  const total = state.counts[entry.key]?.total ?? 0;
  const position = ALL_DHIKR.findIndex((item) => item.key === entry.key);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.head, { transform: [{ translateX: slide }] }]}>
        <Pressable
          onPress={() => setPickerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('dhikr.choose')}
          style={({ pressed }) => [styles.headPress, pressed && { opacity: 0.6 }]}
        >
          <EntryHeader entry={entry} />
          <View style={styles.chooseRow}>
            <Text style={[styles.choose, { color: colors.textSecondary }]}>
              {t('dhikr.choose')}
            </Text>
            <Feather name="chevron-down" size={14} color={colors.textSecondary} />
          </View>
        </Pressable>
        <SourceLine entry={entry} onOpenHadith={onOpenHadith} language={language} />
      </Animated.View>

      <View
        style={styles.counter}
        {...responder.panHandlers}
        accessible
        accessibilityRole="button"
        accessibilityLabel={t('dhikr.counterA11y', { count })}
        accessibilityActions={[{ name: 'activate' }, { name: 'longpress' }]}
        onAccessibilityAction={(event) =>
          event.nativeEvent.actionName === 'longpress' ? reset() : add()
        }
      >
        <View style={{ width: ringSize, height: ringSize }}>
          <BeadRing count={count} size={ringSize} reduceMotion={reduceMotion} />
          <View style={styles.numberWrap} pointerEvents="none">
            <Text style={[styles.number, { color: colors.textPrimary }]}>{count}</Text>
            <Text style={[styles.under, { color: colors.textSecondary }]}>
              {target !== null
                ? count >= target
                  ? t('dhikr.reached', { target })
                  : t('dhikr.of', { target })
                : count > 0
                  ? t('dhikr.round', { n: round })
                  : ''}
            </Text>
          </View>
        </View>

        <View style={styles.dots} pointerEvents="none">
          {ALL_DHIKR.map((item, index) => (
            <View
              key={item.key}
              style={[
                styles.pageDot,
                {
                  backgroundColor: index === position ? colors.accent : colors.divider,
                  width: index === position ? 14 : 5,
                },
              ]}
            />
          ))}
        </View>

        <Text style={[styles.hint, { color: colors.textSecondary }]} pointerEvents="none">
          {count === 0 ? t('dhikr.hint') : total > count ? t('dhikr.total', { n: total }) : ' '}
        </Text>
      </View>

      {undo && (
        <View style={[styles.toast, { backgroundColor: colors.textPrimary }]}>
          <Text style={[styles.toastText, { color: colors.background }]}>
            {t('dhikr.resetDone')}
          </Text>
          <Pressable
            onPress={() => {
              const current = stateRef.current;
              commit({ ...current, counts: setToday(current.counts, undo.key, day, undo.count) });
              setUndo(null);
            }}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={[styles.toastAction, { color: colors.background }]}>
              {t('dhikr.undo')}
            </Text>
          </Pressable>
        </View>
      )}

      <DhikrPicker
        visible={pickerOpen}
        selected={entry.key}
        onSelect={(key) => {
          setPickerOpen(false);
          select(key);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}

/** The words being counted: the phrase, or a prophet's supplication from the Quran. */
function EntryHeader({ entry }: { entry: DhikrEntry }) {
  const colors = useColors();
  if (entry.kind === 'tasbih') {
    const { dhikr } = entry;
    const long = dhikr.arabic.length > 40;
    return (
      <View style={styles.headText}>
        <ArabicText
          style={[styles.arabic, long && styles.arabicLong, { color: colors.textPrimary }]}
          adjustsFontSizeToFit
          numberOfLines={long ? 3 : 1}
        >
          {dhikr.arabic}
        </ArabicText>
        <Text style={[styles.translit, { color: colors.accent }]}>{dhikr.translitRu}</Text>
        <Text style={[styles.meaning, { color: colors.textSecondary }]}>{dhikr.meaningRu}</Text>
      </View>
    );
  }
  return <ProphetHeader entry={entry} />;
}

function ProphetHeader({ entry }: { entry: Extract<DhikrEntry, { kind: 'prophet' }> }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const { dua } = entry;
  const { state, retry } = useDhikrContent({
    kind: 'quran',
    surah: dua.surah,
    from: dua.from,
    to: dua.to,
  });
  const name = language === 'en' ? dua.prophetEn : dua.prophetRu;

  return (
    <View style={styles.headText}>
      <Text style={[styles.prophet, { color: colors.accent }]}>
        {t('dhikr.prophetDua', { name })}
      </Text>
      {state.status === 'ready' && state.content.kind === 'quran' ? (
        <ScrollView
          style={styles.ayahScroll}
          contentContainerStyle={styles.ayahContent}
          nestedScrollEnabled
        >
          <ArabicText style={[styles.ayah, { color: colors.textPrimary }]}>
            {state.content.ayahs.map((ayah) => (
              <Text key={ayah.number}>
                {ayah.arabic}
                <Text style={{ color: colors.accent }}> ﴿{ayah.number}﴾ </Text>
              </Text>
            ))}
          </ArabicText>
          <Text style={[styles.meaning, { color: colors.textSecondary }]}>
            {state.content.ayahs.map((ayah) => ayah.translation).join(' ')}
          </Text>
        </ScrollView>
      ) : state.status === 'error' ? (
        <Text onPress={retry} style={[styles.meaning, { color: colors.textSecondary }]}>
          {t('adhkar.loadError')} {t('adhkar.retry')}
        </Text>
      ) : (
        <View style={styles.ayahScroll} />
      )}
    </View>
  );
}

function SourceLine({
  entry,
  onOpenHadith,
  language,
}: {
  entry: DhikrEntry;
  onOpenHadith: (
    collection: 'bukhari' | 'muslim' | 'abudawud',
    book: number,
    number: number,
  ) => void;
  language: string;
}) {
  const { surahName } = useTranslation();
  const colors = useColors();
  if (entry.kind === 'prophet') {
    const summary = SURAH_INDEX[entry.dua.surah - 1];
    const range = `${entry.dua.surah}:${entry.dua.from}${entry.dua.to > entry.dua.from ? `–${entry.dua.to}` : ''}`;
    return (
      <Text style={[styles.source, { color: colors.textSecondary }]}>
        {summary ? surahName(summary) : ''} · {range}
      </Text>
    );
  }
  const { ref } = entry.dhikr;
  const collection = HADITH_COLLECTIONS.find((item) => item.id === ref.collection);
  const name = language === 'en' ? collection?.nameEn : collection?.nameRu;
  return (
    <Pressable
      onPress={() => onOpenHadith(ref.collection, ref.book, ref.number)}
      accessibilityRole="link"
      hitSlop={8}
    >
      <Text style={[styles.source, { color: colors.textSecondary }]}>
        {name}, № {ref.number}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  head: { alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  headPress: { alignItems: 'center', width: '100%' },
  headText: { alignItems: 'center', width: '100%', rowGap: 4 },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 40,
    lineHeight: 80,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  arabicLong: { fontSize: 26, lineHeight: 52 },
  translit: { fontSize: 17, lineHeight: 23, fontStyle: 'italic', textAlign: 'center' },
  meaning: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  prophet: { fontSize: 14, fontWeight: '600', letterSpacing: 0.2 },
  ayahScroll: { maxHeight: 190, minHeight: 80, width: '100%' },
  ayahContent: { alignItems: 'center', rowGap: 6 },
  ayah: {
    fontFamily: ARABIC_FONT,
    fontSize: 24,
    lineHeight: 48,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  chooseRow: { flexDirection: 'row', alignItems: 'center', columnGap: 4, marginTop: spacing.sm },
  choose: { fontSize: 15 },
  source: { fontSize: 15, marginTop: 4, textAlign: 'center' },
  counter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  numberWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 500, not 200: hairline digits vanish for weaker eyes.
  number: { fontSize: 76, lineHeight: 86, fontWeight: '500', fontVariant: ['tabular-nums'] },
  under: { fontSize: 14, lineHeight: 20, minHeight: 20 },
  dots: { flexDirection: 'row', columnGap: 5, marginTop: spacing.lg, alignItems: 'center' },
  pageDot: { height: 5, borderRadius: 2.5 },
  hint: { fontSize: 15, marginTop: spacing.md, minHeight: 20 },
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    borderRadius: 14,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toastText: { fontSize: 15 },
  toastAction: { fontSize: 15, fontWeight: '700' },
});
