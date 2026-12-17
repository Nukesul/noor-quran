import Feather from '@expo/vector-icons/Feather';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useScreenEdges } from '../../components/TabBar';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import {
  ARABIC_FONT,
  pressedOpacity,
  screenPadding,
  spacing,
  useColors,
  SERIF_SEMI,
} from '../../theme';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { DayTimeline, NowCard, type DayActions } from '../day/DayPlanView';
import { WelcomeCard } from './WelcomeCard';
import { useDayPlan } from '../day/useDayPlan';
import { SkyHeader } from '../prayer/SkyHeader';

interface HomeScreenProps {
  /** Saved reading position. Al-Fatihah 1:1 until something else is opened. */
  position: ReadingPosition;
  onContinueReading: () => void;
  onOpenSurahList: () => void;
  onOpenSettings: () => void;
  onOpenBookmarks: () => void;
  onOpenPrayerGuide: () => void;
  onOpenSearch: () => void;
  onOpenPrayer: () => void;
  /** Memorization progress, for the day plan's review and new-ayah tasks. */
  progress: HifzProgressMap;
  /** Where each task of the day plan leads. */
  actions: Omit<DayActions, 'continueReading'>;
}

/**
 * The Quran tab, and the first thing the app shows: the day around the five
 * prayers. The next prayer on top, then "now" — one task, one button — then
 * the day's plan, and the Quran where you stopped reading.
 */
export function HomeScreen({
  position,
  onContinueReading,
  onOpenSurahList,
  onOpenSettings,
  onOpenBookmarks,
  onOpenPrayerGuide,
  onOpenSearch,
  onOpenPrayer,
  progress,
  actions: planActions,
}: HomeScreenProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();

  const surah = SURAH_INDEX[position.surahNumber - 1] ?? SURAH_INDEX[0];
  // Where you are, not how far: standing on ayah 1 means nothing read yet.
  const day = useDayPlan(progress);
  const actions: DayActions = { ...planActions, continueReading: onContinueReading };

  return (
    // The sky runs up under the status bar, so the top edge is the sky's to pad.
    <SafeAreaView
      edges={edges.filter((edge) => edge !== 'top')}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.center}
        showsVerticalScrollIndicator={false}
      >
        <SkyHeader
          onOpen={onOpenPrayer}
          actions={(ink) => (
            <View style={styles.topIcons}>
              <IconButton
                icon="search"
                color={ink}
                label={t('search.homeHint')}
                onPress={onOpenSearch}
              />
              <IconButton
                icon="settings"
                color={ink}
                label={t('home.settingsA11y')}
                onPress={onOpenSettings}
              />
            </View>
          )}
        />
        <View style={styles.body}>
          <WelcomeCard onStartCourse={planActions.openCourse} />
          <NowCard data={day} actions={actions} />
          <DayTimeline data={day} actions={actions} />

          <Pressable
            onPress={onContinueReading}
            android_ripple={null}
            accessibilityRole="button"
            accessibilityLabel={t('home.continueReadingA11y', {
              name: surahName(surah),
              surah: surah.number,
              ayah: position.ayahNumber,
            })}
            style={({ pressed }) => [
              styles.reading,
              { backgroundColor: colors.surface },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.readingText}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t('home.continueReading')}
              </Text>
              <Text style={[styles.surahName, { color: colors.textPrimary }]} numberOfLines={1}>
                {surahName(surah)}
                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  {'  '}
                  {surah.number}:{position.ayahNumber}
                </Text>
              </Text>
            </View>
            <Text style={[styles.arabicName, { color: colors.textPrimary }]}>
              {surah.arabicName}
            </Text>
            <View style={[styles.go, { backgroundColor: colors.accent }]}>
              <Feather name="arrow-right" size={20} color={colors.onAccent} />
            </View>
          </Pressable>
        </View>
      </ScrollView>

      <View style={styles.links}>
        <QuietLink label={t('home.allSurahs')} onPress={onOpenSurahList} />
        <Text style={[styles.dot, { color: colors.divider }]}>·</Text>
        <QuietLink label={t('bookmarks.title')} onPress={onOpenBookmarks} />
        <Text style={[styles.dot, { color: colors.divider }]}>·</Text>
        <QuietLink label={t('guide.short')} onPress={onOpenPrayerGuide} />
      </View>
    </SafeAreaView>
  );
}

function IconButton({
  icon,
  label,
  color,
  onPress,
}: {
  icon: 'search' | 'settings';
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.5 }]}
    >
      <Feather name={icon} size={21} color={color} />
    </Pressable>
  );
}

function QuietLink({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.5 }]}
    >
      <Text style={[styles.linkText, { color: colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { paddingHorizontal: screenPadding, rowGap: spacing.md, marginTop: -28 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  brand: { fontSize: 20, fontWeight: '600', letterSpacing: 0.3 },
  topIcons: { flexDirection: 'row', marginRight: -spacing.sm },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  center: {
    flexGrow: 1,
    justifyContent: 'center',
    rowGap: spacing.md,
    paddingVertical: spacing.md,
  },
  pressed: { opacity: pressedOpacity + 0.4 },
  reading: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    borderRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  readingText: { flex: 1 },
  label: { fontSize: 13, lineHeight: 18, letterSpacing: 0.2 },
  arabicName: {
    fontFamily: ARABIC_FONT,
    fontSize: 26,
    lineHeight: 52,
    textAlign: 'right',
  },
  surahName: { fontFamily: SERIF_SEMI, fontSize: 18, lineHeight: 24 },
  meta: { fontSize: 15, lineHeight: 21, marginTop: spacing.xs },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    marginTop: spacing.md,
  },
  track: { flex: 1, height: 3, borderRadius: 1.5, overflow: 'hidden' },
  fill: { height: 3, borderRadius: 1.5 },
  go: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  links: {
    paddingHorizontal: screenPadding,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: spacing.md,
  },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md },
  linkText: { fontSize: 15 },
  dot: { fontSize: 18 },
});
