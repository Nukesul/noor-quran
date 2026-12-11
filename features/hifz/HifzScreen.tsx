import Feather from '@expo/vector-icons/Feather';
import { CourseLine } from '../course/CourseLine';
import { useMemo, useState } from 'react';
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
  DEFAULT_NEW_PER_SESSION,
  NEW_PER_SESSION_OPTIONS,
  newIds,
  verseId,
} from '../../services/hifz/queue';
import { dayNumber, isDue, MASTERED_STAGE } from '../../services/hifz/schedule';
import { screenPadding, spacing, typography, useColors } from '../../theme';
import type { MemoText } from '../../services/memo/texts';
import type { StudyRequest } from '../../services/study/queue';
import { DuaList } from '../memo/DuaList';
import { TextList } from '../memo/TextList';
import { ActionButton } from './ActionButton';

interface HifzScreenProps {
  /** Surahs that can be chosen, in the order shown. */
  surahNumbers: readonly number[];
  /** Surah to open on. The first of the list when absent. */
  initialSurahNumber?: number;
  /** New ayahs start here — set when opened from an ayah in the Reader. */
  fromAyah?: number;
  progress: HifzProgressMap;
  /** Opens the study screen for a surah's session or for one supplication or text. */
  onStudy: (request: StudyRequest) => void;
  onOpenReader: (surahNumber: number, ayahNumber: number) => void;
  /** Which list opens first. */
  initialTab?: HifzTab;
  onAddText: () => void;
  onEditText: (text: MemoText) => void;
  /** The reading course, for learning to read before memorizing. */
  onOpenCourse: () => void;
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
  progress,
  onOpenReader,
  initialTab = 'quran',
  onAddText,
  onEditText,
  onStudy,
  onBack,
  onOpenCourse,
}: HifzScreenProps) {
  const [tab, setTab] = useState<HifzTab>(initialTab);
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const { editions } = useQuranTranslation();

  const [surahNumber, setSurahNumber] = useState(initialSurahNumber ?? surahNumbers[0]);
  const [newCount, setNewCount] = useState<number>(DEFAULT_NEW_PER_SESSION);
  const { surah, error, retry } = useSurah(surahNumber, editions);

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
      // Everything due goes into the session — ayahs of any surah, supplications, texts, hadiths.
      review: Object.values(progress).filter((entry) => isDue(entry, today)).length,
      fresh: newIds(progress, summary.number, summary.versesCount).length,
      mastered,
      learning,
    };
  }, [progress, summary, today]);

  // useSurah keeps the previous surah until the next one arrives.
  const isLoaded = surah?.number === summary.number;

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
        </View>

        <CourseLine onOpen={onOpenCourse} />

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

        {tab === 'duas' && (
          <DuaList
            progress={progress}
            today={today}
            onOpen={(id) => onStudy({ kind: 'item', id })}
          />
        )}

        {tab === 'texts' && (
          <TextList
            progress={progress}
            today={today}
            onOpen={(id) => onStudy({ kind: 'item', id })}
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
                onPress={() =>
                  onStudy({
                    kind: 'surah',
                    surah: summary.number,
                    versesCount: summary.versesCount,
                    newCount,
                    fromAyah: startAyah,
                  })
                }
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
