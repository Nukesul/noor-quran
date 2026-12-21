import Feather from '@expo/vector-icons/Feather';
import { CourseLine } from '../course/CourseLine';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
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
import {
  SERIF_FONT,
  SERIF_SEMI,
  screenPadding,
  spacing,
  type,
  typography,
  useColors,
} from '../../theme';
import type { MemoText } from '../../services/memo/texts';
import type { StudyRequest } from '../../services/study/queue';
import { DuaList } from '../memo/DuaList';
import { TextList } from '../memo/TextList';
import { ActionButton } from './ActionButton';
import { SurahRing } from './SurahRing';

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
  /**
   * As the Learn tab: the other things to learn sit above memorization —
   * how to pray and the hadith library. Absent when opened on its own.
   */
  onOpenPrayerGuide?: () => void;
  onOpenHadith?: () => void;
  /** Absent at the root of a tab. */
  onBack?: () => void;
}

export type HifzTab = 'quran' | 'duas' | 'texts';
const TABS: readonly HifzTab[] = ['quran', 'duas', 'texts'];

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
  onOpenPrayerGuide,
  onOpenHadith,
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
      reviewHere: Array.from(
        { length: summary.versesCount },
        (_, i) => progress[verseId(summary.number, i + 1)],
      ).filter((entry) => entry && isDue(entry, today)).length,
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
            {onOpenHadith ? t('tabs.learn') : t('home.hifz')}
          </Text>
        </View>

        <CourseLine onOpen={onOpenCourse} />
        {onOpenPrayerGuide && (
          <NavRow icon="compass" title={t('guide.title')} onPress={onOpenPrayerGuide} />
        )}
        {onOpenHadith && <NavRow icon="feather" title={t('tabs.hadith')} onPress={onOpenHadith} />}
        {onOpenHadith && (
          <Text style={[type.heading, styles.learnHeading, { color: colors.textPrimary }]}>
            {t('home.hifz')}
          </Text>
        )}

        {/* Three kinds of text, one way of learning. */}
        <View style={[styles.tabs, { backgroundColor: colors.verseSelected }]}>
          {TABS.map((option) => {
            const active = option === tab;
            return (
              <Tap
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
              </Tap>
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
                  <Tap
                    key={number}
                    onPress={() => setSurahNumber(number)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.chip,
                      {
                        borderColor: active ? colors.accent : 'transparent',
                        backgroundColor: active ? colors.accent : colors.surface,
                      },
                      pressed && { opacity: 0.6 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.onAccent : colors.textPrimary },
                      ]}
                    >
                      {number} · {surahName(item)}
                    </Text>
                  </Tap>
                );
              })}
            </ScrollView>

            {/* Where this surah stands: the headline people come back for. */}
            <View style={styles.card}>
              <Text style={[styles.cardSurah, { color: colors.textPrimary }]}>
                {surahName(summary)}
              </Text>
              <SurahRing
                surahNumber={summary.number}
                total={summary.versesCount}
                arabicName={summary.arabicName}
                progress={progress}
                today={today}
                onOpenAyah={(ayah) => onOpenReader(summary.number, ayah)}
              />
            </View>

            {/* The session in one line, and its one setting next to it. */}
            <Text style={[styles.planLine, { color: colors.textPrimary }]}>
              {t('hifz.todayPlan', { review: stats.review, fresh: freshThisSession })}
            </Text>
            {stats.review > stats.reviewHere && (
              <Text style={[styles.planNote, { color: colors.textSecondary }]}>
                {t('hifz.reviewAll')}
              </Text>
            )}
            <View style={styles.planRow}>
              <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
                {t('hifz.newPerSession')}
              </Text>
              <View style={styles.options}>
                {NEW_PER_SESSION_OPTIONS.map((option) => {
                  const active = option === newCount;

                  return (
                    <Tap
                      key={option}
                      onPress={() => setNewCount(option)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [
                        styles.option,
                        {
                          borderColor: active ? colors.accent : 'transparent',
                          backgroundColor: active ? colors.accent : colors.surface,
                        },
                        pressed && { opacity: 0.6 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.onAccent : colors.textPrimary },
                        ]}
                      >
                        {option}
                      </Text>
                    </Tap>
                  );
                })}
              </View>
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
                <Tap
                  onPress={retry}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.link, pressed && { opacity: 0.45 }]}
                >
                  <Text style={[styles.linkText, { color: colors.textPrimary }]}>
                    {t('reader.retry')}
                  </Text>
                </Tap>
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

            <Tap
              onPress={() => onOpenReader(summary.number, startAyah)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.link, styles.readLink, pressed && { opacity: 0.45 }]}
            >
              <Feather name="book-open" size={18} color={colors.textSecondary} />
              <Text style={[styles.linkText, { color: colors.textSecondary }]}>
                {t('hifz.readSurah')}
              </Text>
            </Tap>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  learnHeading: { marginTop: spacing.xl, marginBottom: spacing.sm },
  planLine: { fontFamily: SERIF_SEMI, fontSize: 17, marginTop: spacing.lg },
  planNote: { fontSize: 15, lineHeight: 20, marginTop: 2 },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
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
  title: { ...typography.surahName, fontFamily: SERIF_FONT, fontWeight: undefined, fontSize: 32 },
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
  streakText: { fontSize: 15, fontWeight: '600' },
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
  tabActive: { fontWeight: '600' },
  chipScroll: { flexGrow: 0, marginHorizontal: -screenPadding, marginBottom: spacing.lg },
  chips: { paddingHorizontal: screenPadding, columnGap: spacing.sm },
  chip: {
    minHeight: 48,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  chipText: { fontSize: 17, lineHeight: 23 },
  card: { marginBottom: spacing.lg },
  cardSurah: {
    fontFamily: SERIF_FONT,
    fontSize: 20,
    lineHeight: 25,
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
  },
  optionLabel: { fontSize: 15, lineHeight: 21, flexShrink: 1 },
  options: { flexDirection: 'row', columnGap: spacing.xs },
  option: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { fontSize: 17, lineHeight: 25 },
  fromNote: { marginBottom: spacing.md },
  error: { rowGap: spacing.md },
  link: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
  },
  readLink: { alignSelf: 'center', marginTop: spacing.md },
  linkText: { fontSize: 17, fontWeight: '600' },
});
