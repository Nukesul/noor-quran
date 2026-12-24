import Feather from '@expo/vector-icons/Feather';
import { CourseLine } from '../course/CourseLine';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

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
  verseId,
} from '../../services/hifz/queue';
import { dayNumber, isDue, MASTERED_STAGE } from '../../services/hifz/schedule';
import { SERIF_FONT, screenPadding, spacing, type, typography, useColors } from '../../theme';
import type { MemoText } from '../../services/memo/texts';
import { buildStudyQueue, type StudyRequest } from '../../services/study/queue';
import { DuaList } from '../memo/DuaList';
import { TextList } from '../memo/TextList';
import { HIFZ_SURAHS } from '../../constants/hifzSurahs';
import { useHifzPlan } from '../../services/hifz/plan';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';
import { ActionButton } from './ActionButton';
import { SurahRing } from './SurahRing';

/** How many of the first surahs are offered without searching. */
const SHORT_ONES = 11;

interface HifzScreenProps {
  /** Surah to open on. The one being learned when absent. */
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

  const [plan, updatePlan] = useHifzPlan();
  // Opened from an ayah in the Reader: that surah, until another one is chosen.
  const [asked, setAsked] = useState(initialSurahNumber);
  const surahNumber = asked ?? plan?.surah ?? 1;
  const newCount = plan?.newCount ?? DEFAULT_NEW_PER_SESSION;
  const [picking, setPicking] = useState(false);
  const [wanted, setWanted] = useState('');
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
      mastered,
      learning,
    };
  }, [progress, summary, today]);

  // useSurah keeps the previous surah until the next one arrives.
  const isLoaded = surah?.number === summary.number;

  /** Found by name or number; otherwise the short ones, the one chosen and those begun. */
  const offered = wanted.trim()
    ? findSurahs(wanted, SURAH_NAMES, 8)
    : HIFZ_SURAHS.filter(
        (number, at) =>
          at < SHORT_ONES ||
          number === summary.number ||
          Object.keys(progress).some((id) => id.startsWith(`${number}:`)),
      );

  /** The next new ayahs, exactly the ones the session will take. */
  const fresh = buildStudyQueue(
    progress,
    {
      kind: 'new',
      surah: summary.number,
      versesCount: summary.versesCount,
      newCount,
      fromAyah: startAyah,
    },
    today,
    [],
  ).map((id) => Number(id.split(':')[1]));
  const freshRange =
    fresh.length > 1 && fresh[fresh.length - 1] - fresh[0] === fresh.length - 1
      ? `${fresh[0]}–${fresh[fresh.length - 1]}`
      : fresh.join(', ');

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={edges}>
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('hifz.back')} />}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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

        {tab === 'quran' && plan && (
          <>
            {/* Which surah: a list with each one's progress, not a ribbon of look-alike pills. */}
            <NavRow
              icon="list"
              title={`${summary.number} · ${surahName(summary)}`}
              sub={t('hifz.surahProgress', {
                mastered: stats.mastered,
                total: summary.versesCount,
              })}
              onPress={() => setPicking((value) => !value)}
              right={
                <Feather
                  name={picking ? 'chevron-up' : 'chevron-down'}
                  size={22}
                  color={colors.textSecondary}
                />
              }
            />
            {picking && (
              <View style={styles.surahList}>
                <TextInput
                  value={wanted}
                  onChangeText={setWanted}
                  placeholder={t('hifz.findSurah')}
                  accessibilityLabel={t('hifz.findSurah')}
                  placeholderTextColor={colors.textSecondary}
                  autoCorrect={false}
                  style={[
                    type.body,
                    styles.find,
                    { color: colors.textPrimary, backgroundColor: colors.surface },
                  ]}
                />
                {offered.map((number) => {
                  const item = SURAH_INDEX[number - 1];
                  const active = number === summary.number;
                  const done = masteredIn(progress, number, item.versesCount);
                  return (
                    <Tap
                      key={number}
                      onPress={() => {
                        setAsked(undefined);
                        updatePlan({ surah: number });
                        setPicking(false);
                        setWanted('');
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [styles.surahRow, pressed && { opacity: 0.6 }]}
                    >
                      <Text
                        style={[
                          type.body,
                          styles.surahName,
                          { color: active ? colors.accent : colors.textPrimary },
                          active && styles.tabActive,
                        ]}
                        numberOfLines={2}
                      >
                        {number} · {surahName(item)}
                      </Text>
                      <Text style={[type.small, { color: colors.textSecondary }]}>
                        {t('hifz.surahProgress', { mastered: done, total: item.versesCount })}
                      </Text>
                      {active && <Feather name="check" size={20} color={colors.accent} />}
                    </Tap>
                  );
                })}
              </View>
            )}

            {/* What to do today: reviews first, then the next ayahs — each its own button. */}
            <View style={styles.startBox}>
              {stats.review > 0 && (
                <ActionButton
                  variant="primary"
                  label={t('hifz.reviewNow', { n: stats.review })}
                  onPress={() => onStudy({ kind: 'review', scope: 'all' })}
                />
              )}
              {error && !isLoaded ? (
                <View style={styles.error}>
                  <Text style={[styles.note, { color: colors.textSecondary }]}>
                    {t('hifz.loadError')}
                  </Text>
                  <Tap onPress={retry} accessibilityRole="button" style={styles.link}>
                    <Text style={[styles.linkText, { color: colors.textPrimary }]}>
                      {t('reader.retry')}
                    </Text>
                  </Tap>
                </View>
              ) : (
                fresh.length > 0 && (
                  <ActionButton
                    variant={stats.review > 0 ? 'outline' : 'primary'}
                    label={t('hifz.learnNew', { range: freshRange })}
                    disabled={!isLoaded}
                    onPress={() =>
                      onStudy({
                        kind: 'new',
                        surah: summary.number,
                        versesCount: summary.versesCount,
                        newCount,
                        fromAyah: startAyah,
                      })
                    }
                  />
                )
              )}
              {stats.review === 0 && fresh.length === 0 && (
                <Text style={[styles.note, { color: colors.textSecondary }]}>
                  {t('hifz.nothingToday')}
                </Text>
              )}
            </View>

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
                      onPress={() => updatePlan({ newCount: option })}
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

            {/* Where this surah stands. */}
            <View style={styles.card}>
              <SurahRing
                surahNumber={summary.number}
                total={summary.versesCount}
                arabicName={summary.arabicName}
                progress={progress}
                today={today}
                onOpenAyah={(ayah) => onOpenReader(summary.number, ayah)}
              />
            </View>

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

/** How many ayahs of a surah are learned for good. */
function masteredIn(progress: HifzProgressMap, surah: number, versesCount: number): number {
  let done = 0;
  for (let ayah = 1; ayah <= versesCount; ayah++) {
    const entry = progress[verseId(surah, ayah)];
    if (entry && entry.stage >= MASTERED_STAGE) done += 1;
  }
  return done;
}

const styles = StyleSheet.create({
  learnHeading: { marginTop: spacing.xl, marginBottom: spacing.sm },
  startBox: { marginTop: spacing.md, marginBottom: spacing.sm, rowGap: spacing.sm },
  find: { minHeight: 48, borderRadius: 16, paddingHorizontal: spacing.md },
  surahList: { marginBottom: spacing.md },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    paddingLeft: 40,
  },
  surahName: { flex: 1 },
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
  chipText: { fontSize: 17, lineHeight: 23 },
  card: { marginTop: spacing.md, marginBottom: spacing.lg },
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
