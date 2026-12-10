import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useScreenEdges } from '../../components/TabBar';
import { BackButton } from '../../components/BackButton';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useSurah } from '../../hooks/useSurah';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import {
  buildQueue,
  DEFAULT_NEW_PER_SESSION,
  dueIds,
  NEW_PER_SESSION_OPTIONS,
  newIds,
  verseId,
} from '../../services/hifz/queue';
import {
  dayNumber,
  MASTERED_STAGE,
  streakDays,
  type AyahProgress,
  type Rating,
} from '../../services/hifz/schedule';
import { screenPadding, spacing, typography, useColors } from '../../theme';
import type { MemoText } from '../../services/memo/texts';
import { ChainSessionScreen, type ChainItem } from '../memo/ChainSessionScreen';
import { DuaList } from '../memo/DuaList';
import { TextList } from '../memo/TextList';
import { ActionButton } from './ActionButton';
import { HifzSessionScreen } from './HifzSessionScreen';

interface HifzScreenProps {
  /** Surahs that can be chosen, in the order shown. */
  surahNumbers: readonly number[];
  /** Surah to open on. The first of the list when absent. */
  initialSurahNumber?: number;
  /** New ayahs start here — set when opened from an ayah in the Reader. */
  fromAyah?: number;
  /**
   * Straight into the cards for `fromAyah`, skipping this screen: set when the
   * person tapped "Memorize" on an ayah. Finishing returns them to reading.
   */
  autoStart?: boolean;
  progress: HifzProgressMap;
  activeDays: readonly number[];
  onRate: (verseId: string, rating: Rating) => void;
  onUndo: (verseId: string, previous: AyahProgress | undefined) => void;
  onOpenReader: (surahNumber: number, ayahNumber: number) => void;
  /** Which list opens first. */
  initialTab?: HifzTab;
  onAddText: () => void;
  onEditText: (text: MemoText) => void;
  /** Absent at the root of a tab. */
  onBack?: () => void;
}

export type HifzTab = 'quran' | 'duas' | 'texts';
const TABS: readonly HifzTab[] = ['quran', 'duas', 'texts'];

/** Above this many ayahs, one bar segment per ayah gets too thin to read. */
const MAX_SEGMENTS = 60;

/**
 * Memorization: where you stand in a surah, then the card session.
 *
 * The queue is fixed when the session starts. Rating an ayah changes the
 * progress underneath, and a queue recomputed on every render would reshuffle
 * the cards while someone is in the middle of them.
 */
export function HifzScreen({
  surahNumbers,
  initialSurahNumber,
  fromAyah,
  autoStart = false,
  progress,
  activeDays,
  onRate,
  onUndo,
  onOpenReader,
  initialTab = 'quran',
  onAddText,
  onEditText,
  onBack,
}: HifzScreenProps) {
  const [tab, setTab] = useState<HifzTab>(initialTab);
  const [chainItem, setChainItem] = useState<ChainItem | null>(null);
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const { editions } = useQuranTranslation();

  const [surahNumber, setSurahNumber] = useState(initialSurahNumber ?? surahNumbers[0]);
  const [newCount, setNewCount] = useState<number>(DEFAULT_NEW_PER_SESSION);
  const { surah, error, retry } = useSurah(surahNumber, editions);

  // Fixed at Start, including each ayah's progress before the session: once an
  // ayah is rated it changes, and that must not change the card on screen.
  const [session, setSession] = useState<{
    /** Changes per round, so a new round starts a fresh card session. */
    round: number;
    ids: string[];
    before: HifzProgressMap;
  } | null>(null);

  const summary = SURAH_INDEX[surahNumber - 1] ?? SURAH_INDEX[0];
  const today = dayNumber(new Date());
  // The start point applies only to the surah it was given for.
  const startAyah = surahNumber === initialSurahNumber ? (fromAyah ?? 1) : 1;

  const stats = useMemo(() => {
    let mastered = 0;
    let learning = 0;
    for (let ayah = 1; ayah <= summary.versesCount; ayah++) {
      const entry = progress[verseId(summary.number, ayah)];
      if (!entry) continue;
      if (entry.stage >= MASTERED_STAGE) mastered += 1;
      else learning += 1;
    }
    return {
      review: dueIds(progress, summary.number, summary.versesCount, today).length,
      fresh: newIds(progress, summary.number, summary.versesCount).length,
      mastered,
      learning,
    };
  }, [progress, summary, today]);

  const streak = streakDays(activeDays, today);

  // useSurah keeps the previous surah until the next one arrives.
  const isLoaded = surah?.number === summary.number;

  // The ayah that was tapped first, then the next unlearned ones after it.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!autoStart || autoStarted.current || !isLoaded || !fromAyah) return;
    autoStarted.current = true;

    const first = verseId(summary.number, fromAyah);
    const following = newIds(progress, summary.number, summary.versesCount)
      .filter((id) => id !== first && Number(id.split(':')[1]) > fromAyah)
      .slice(0, Math.max(0, newCount - 1));
    setSession({ round: Date.now(), ids: [first, ...following], before: progress });
  }, [autoStart, isLoaded, fromAyah, summary, progress, newCount]);

  if (chainItem) {
    return (
      <ChainSessionScreen
        item={chainItem}
        before={progress[chainItem.id]}
        onRate={onRate}
        onUndo={onUndo}
        onClose={() => setChainItem(null)}
      />
    );
  }

  if (session && surah && isLoaded) {
    const byId = new Map(surah.verses.map((verse) => [verse.id, verse]));
    const queue = session.ids.flatMap((id) => {
      const verse = byId.get(id);
      return verse ? [verse] : [];
    });

    // Progress is live here, so this already counts what the session just did.
    const remaining = newIds(progress, summary.number, summary.versesCount);
    const nextRound = remaining.slice(0, newCount);

    return (
      <HifzSessionScreen
        key={session.round}
        more={
          nextRound.length > 0
            ? {
                label: t('hifz.moreNew', { n: nextRound.length }),
                onPress: () => setSession({ round: Date.now(), ids: nextRound, before: progress }),
              }
            : undefined
        }
        surahNumber={summary.number}
        queue={queue}
        before={session.before}
        streak={streakDays([...activeDays, today], today)}
        onRate={onRate}
        onUndo={onUndo}
        closeLabel={autoStart ? t('hifz.backToReading') : undefined}
        // Opened from an ayah, the session is the whole trip: leaving it goes
        // straight back to the text.
        onClose={autoStart && onBack ? onBack : () => setSession(null)}
      />
    );
  }

  const freshThisSession = Math.min(stats.fresh, newCount);
  const hasWork = stats.review > 0 || stats.fresh > 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={edges}>
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('hifz.back')} />}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, !onBack && styles.titleRoot, { color: colors.textPrimary }]}>
            {t('home.hifz')}
          </Text>
          {streak > 0 && (
            <View
              style={[styles.streak, { backgroundColor: colors.accentSoft }]}
              accessible
              accessibilityLabel={t('hifz.streak', { n: streak })}
            >
              <Feather name="zap" size={14} color={colors.accent} />
              <Text style={[styles.streakText, { color: colors.accent }]}>
                {t('hifz.streakShort', { n: streak })}
              </Text>
            </View>
          )}
        </View>

        {/* Three kinds of text, one way of learning. */}
        <View style={[styles.tabs, { backgroundColor: colors.verseSelected }]}>
          {TABS.map((option) => {
            const active = option === tab;
            return (
              <Pressable
                key={option}
                onPress={() => setTab(option)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.tab, active && { backgroundColor: colors.background }]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? colors.textPrimary : colors.textSecondary },
                    active && styles.tabActive,
                  ]}
                >
                  {t(`memo.tab.${option}` as const)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tab === 'duas' && <DuaList progress={progress} today={today} onOpen={setChainItem} />}

        {tab === 'texts' && (
          <TextList
            progress={progress}
            today={today}
            onOpen={setChainItem}
            onAdd={onAddText}
            onEdit={onEditText}
          />
        )}

        {tab === 'quran' && (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipScroll}
              contentContainerStyle={styles.chips}
            >
              {surahNumbers.map((number) => {
                const item = SURAH_INDEX[number - 1];
                const active = number === summary.number;

                return (
                  <Pressable
                    key={number}
                    onPress={() => setSurahNumber(number)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.chip,
                      {
                        borderColor: active ? colors.textPrimary : colors.divider,
                        backgroundColor: active ? colors.verseSelected : 'transparent',
                      },
                      pressed && { opacity: 0.6 },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: colors.textPrimary }]}>
                      {number} · {surahName(item)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Where this surah stands: the headline people come back for. */}
            <View style={[styles.card, { backgroundColor: colors.verseSelected }]}>
              <View style={styles.cardHead}>
                <Text style={[styles.cardSurah, { color: colors.textPrimary }]}>
                  {surahName(summary)}
                </Text>
                <Text style={[styles.cardArabic, { color: colors.textPrimary }]}>
                  {summary.arabicName}
                </Text>
              </View>

              <Text style={[styles.mastered, { color: colors.textPrimary }]}>
                {t('hifz.surahProgress', { mastered: stats.mastered, total: summary.versesCount })}
              </Text>

              <SurahBar
                surahNumber={summary.number}
                total={summary.versesCount}
                progress={progress}
              />

              <Text style={[styles.legend, { color: colors.textSecondary }]}>
                {t('hifz.legend', { learning: stats.learning, fresh: stats.fresh })}
              </Text>
            </View>

            <View style={styles.stats}>
              <Stat label={t('hifz.review')} value={stats.review} highlight={stats.review > 0} />
              <Stat label={t('hifz.new')} value={freshThisSession} />
            </View>

            <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
              {t('hifz.newPerSession')}
            </Text>
            <View style={styles.options}>
              {NEW_PER_SESSION_OPTIONS.map((option) => {
                const active = option === newCount;

                return (
                  <Pressable
                    key={option}
                    onPress={() => setNewCount(option)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.option,
                      {
                        borderColor: active ? colors.textPrimary : colors.divider,
                        backgroundColor: active ? colors.verseSelected : 'transparent',
                      },
                      pressed && { opacity: 0.6 },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: colors.textPrimary }]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>

            {startAyah > 1 && stats.fresh > 0 && (
              <Text style={[styles.note, styles.fromNote, { color: colors.textSecondary }]}>
                {t('hifz.fromAyah', { n: startAyah })}
              </Text>
            )}

            {error && !isLoaded ? (
              <View style={styles.error}>
                <Text style={[styles.note, { color: colors.textSecondary }]}>
                  {t('hifz.loadError')}
                </Text>
                <Pressable
                  onPress={retry}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.link, pressed && { opacity: 0.45 }]}
                >
                  <Text style={[styles.linkText, { color: colors.textPrimary }]}>
                    {t('reader.retry')}
                  </Text>
                </Pressable>
              </View>
            ) : hasWork ? (
              <ActionButton
                variant="primary"
                label={t('hifz.start')}
                disabled={!isLoaded}
                onPress={() => {
                  const ids = buildQueue(
                    progress,
                    summary.number,
                    summary.versesCount,
                    today,
                    newCount,
                    startAyah,
                  );
                  setSession({ round: Date.now(), ids, before: progress });
                }}
              />
            ) : (
              <Text style={[styles.note, { color: colors.textSecondary }]}>
                {t('hifz.nothingToday')}
              </Text>
            )}

            <Pressable
              onPress={() => onOpenReader(summary.number, startAyah)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.link, styles.readLink, pressed && { opacity: 0.45 }]}
            >
              <Feather name="book-open" size={18} color={colors.textSecondary} />
              <Text style={[styles.linkText, { color: colors.textSecondary }]}>
                {t('hifz.readSurah')}
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * One segment per ayah, its strength showing how far up the ladder that ayah
 * is: empty for new, faint at the first rung, solid once learned. Long surahs
 * get three proportional bands instead, since 286 segments would be noise.
 */
function SurahBar({
  surahNumber,
  total,
  progress,
}: {
  surahNumber: number;
  total: number;
  progress: HifzProgressMap;
}) {
  const colors = useColors();

  const stages = Array.from({ length: total }, (_, index) => {
    const entry = progress[verseId(surahNumber, index + 1)];
    return entry ? entry.stage : -1;
  });

  if (total > MAX_SEGMENTS) {
    const mastered = stages.filter((stage) => stage >= MASTERED_STAGE).length;
    const learning = stages.filter((stage) => stage >= 0 && stage < MASTERED_STAGE).length;
    return (
      <View style={[styles.bar, styles.barRow, { backgroundColor: colors.divider }]}>
        <View style={{ flex: mastered, backgroundColor: colors.accent }} />
        <View style={{ flex: learning, backgroundColor: colors.accent, opacity: 0.4 }} />
        <View style={{ flex: Math.max(0, total - mastered - learning) }} />
      </View>
    );
  }

  return (
    <View style={[styles.barRow, styles.segments]} accessibilityElementsHidden>
      {stages.map((stage, index) => (
        <View key={index} style={[styles.segment, { backgroundColor: colors.divider }]}>
          {stage >= 0 && (
            <View
              style={[
                styles.segmentFill,
                {
                  backgroundColor: colors.accent,
                  opacity: 0.3 + (0.7 * (stage + 1)) / (MASTERED_STAGE + 1),
                },
              ]}
            />
          )}
        </View>
      ))}
    </View>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  const colors = useColors();

  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: highlight ? colors.accent : colors.textPrimary }]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  title: { ...typography.surahName },
  // At the root of the tab there is no back button above the title to give it air.
  titleRoot: { marginTop: spacing.lg },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 4,
    borderRadius: 14,
    paddingHorizontal: spacing.sm + 2,
    height: 28,
  },
  streakText: { fontSize: 14, fontWeight: '600' },
  tabs: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 3,
    marginBottom: spacing.lg,
  },
  tab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: { fontSize: 15 },
  tabActive: { fontWeight: '700' },
  chipScroll: { flexGrow: 0, marginHorizontal: -screenPadding, marginBottom: spacing.lg },
  chips: { paddingHorizontal: screenPadding, columnGap: spacing.sm },
  chip: {
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  chipText: { fontSize: 16, lineHeight: 22 },
  card: {
    borderRadius: 20,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardSurah: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  cardArabic: { fontSize: 24, lineHeight: 38 },
  mastered: { fontSize: 16, lineHeight: 22, marginTop: spacing.sm, marginBottom: spacing.sm },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barRow: { flexDirection: 'row' },
  segments: { columnGap: 3 },
  segment: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  segmentFill: { flex: 1 },
  legend: { fontSize: 14, lineHeight: 20, marginTop: spacing.sm },
  stats: {
    flexDirection: 'row',
    columnGap: spacing.lg,
    marginBottom: spacing.lg,
  },
  stat: { flex: 1 },
  statValue: { fontSize: 36, lineHeight: 44, fontWeight: '600' },
  statLabel: { fontSize: 15, lineHeight: 21 },
  optionLabel: { fontSize: 15, lineHeight: 21, marginBottom: spacing.sm },
  options: { flexDirection: 'row', columnGap: spacing.sm, marginBottom: spacing.lg },
  option: {
    minWidth: 64,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { fontSize: 17, lineHeight: 25 },
  fromNote: { marginBottom: spacing.md },
  error: { rowGap: spacing.md },
  link: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
  },
  readLink: { alignSelf: 'center', marginTop: spacing.md },
  linkText: { fontSize: 17, fontWeight: '600' },
});
