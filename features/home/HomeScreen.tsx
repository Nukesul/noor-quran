import Feather from '@expo/vector-icons/Feather';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useScreenEdges } from '../../components/TabBar';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import {
  pressedOpacity,
  screenPadding,
  spacing,
  useColors,
  SERIF_FONT,
  SERIF_SEMI,
} from '../../theme';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { DayBeads, NowCard, type DayActions } from '../day/DayPlanView';
import { UpdateBanner } from './UpdateBanner';
import { WelcomeCard } from './WelcomeCard';
import { useDayPlan } from '../day/useDayPlan';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DayTimesCard, ON_SKY, PrayerHero, useRaised } from '../prayer/NextPrayerCard';
import { SkyScope } from '../sky/Sky';

/** Where the hills stand, below the top of the content; and the gap that lets them show. */
const SCENE = 300;
const SCENE_GAP = 96;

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
  /** Days in a row with memorization practice. */
  streak: number;
  /** Where each task of the day plan leads. */
  actions: Omit<DayActions, 'continueReading'>;
}

/**
 * The Quran tab, and the first thing the app shows: the day around the five
 * prayers. The next prayer on top, then "now" — one task, one button — then
 * the day's plan, and the Quran where you stopped reading.
 */
function HomeBody({
  position,
  onContinueReading,
  onOpenSurahList,
  onOpenSettings,
  onOpenBookmarks,
  onOpenPrayerGuide,
  onOpenSearch,
  onOpenPrayer,
  progress,
  streak,
  actions: planActions,
}: HomeScreenProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const raised = useRaised();
  const insets = useSafeAreaInsets();

  const surah = SURAH_INDEX[position.surahNumber - 1] ?? SURAH_INDEX[0];
  // Where you are, not how far: standing on ayah 1 means nothing read yet.
  const day = useDayPlan(progress);
  const actions: DayActions = { ...planActions, continueReading: onContinueReading };

  return (
    <SafeAreaView edges={edges.filter((edge) => edge !== 'top')} style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.top}>
          <Text style={[styles.brand, ON_SKY]}>Noor</Text>
          <View style={styles.topIcons}>
            <IconButton
              icon="search"
              color="#FFFFFF"
              label={t('search.homeHint')}
              onPress={onOpenSearch}
            />
            <IconButton
              icon="settings"
              color="#FFFFFF"
              label={t('home.settingsA11y')}
              onPress={onOpenSettings}
            />
          </View>
        </View>
        <View style={styles.hero}>
          <PrayerHero onOpen={onOpenPrayer} />
        </View>
        {/* Room for the hills and the mosque to show before the cards begin. */}
        <View style={{ height: SCENE_GAP }} />
        <View style={styles.body}>
          <DayTimesCard onOpen={onOpenPrayer} />
          <UpdateBanner />
          <WelcomeCard onStartCourse={planActions.openCourse} />
          <NowCard data={day} actions={actions} />
          <DayBeads data={day} actions={actions} streak={streak} />

          <Pressable
            onPress={onContinueReading}
            android_ripple={null}
            accessibilityRole="button"
            accessibilityLabel={t('home.continueReadingA11y', {
              name: surahName(surah),
              surah: surah.number,
              ayah: position.ayahNumber,
            })}
            style={({ pressed }) => [styles.reading, raised, pressed && styles.pressed]}
          >
            <View style={[styles.book, { backgroundColor: colors.accentSoft }]}>
              <Feather name="book-open" size={22} color={colors.accent} />
            </View>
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
            <View style={[styles.go, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.goText, { color: colors.accent }]}>{t('home.read')}</Text>
              <Feather name="chevron-right" size={16} color={colors.accent} />
            </View>
          </Pressable>

          {/* Everything the app holds, always in reach — the four tabs show only four. */}
          <Text style={[styles.sectionsTitle, { color: colors.textPrimary }]}>
            {t('home.sections')}
          </Text>
          <View style={styles.grid}>
            <Tile
              icon="list"
              title={t('home.allSurahs')}
              line={t('home.tile.surahs')}
              onPress={onOpenSurahList}
            />
            <Tile
              icon="edit-3"
              title={t('intro.read')}
              line={t('home.tile.course')}
              onPress={planActions.openCourse}
            />
            <Tile
              icon="clock"
              title={t('prayer.title')}
              line={t('home.tile.times')}
              onPress={onOpenPrayer}
            />
            <Tile
              icon="compass"
              title={t('guide.short')}
              line={t('home.tile.guide')}
              onPress={onOpenPrayerGuide}
            />
            <Tile
              icon="bookmark"
              title={t('bookmarks.title')}
              line={t('home.tile.bookmarks')}
              onPress={onOpenBookmarks}
            />
            <Tile
              icon="search"
              title={t('home.tile.searchTitle')}
              line={t('home.tile.search')}
              onPress={onOpenSearch}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Home under the sky of this moment: it fills the screen, and everything on
 * it — the hooks of the body included — takes the sky's glass colours.
 */
export function HomeScreen(props: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <SkyScope sceneY={insets.top + SCENE}>
      <HomeBody {...props} />
    </SkyScope>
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

function Tile({
  icon,
  title,
  line,
  onPress,
}: {
  icon: 'list' | 'edit-3' | 'clock' | 'compass' | 'bookmark' | 'search';
  title: string;
  line: string;
  onPress: () => void;
}) {
  const colors = useColors();
  const raised = useRaised();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.tile, raised, pressed && styles.pressed]}
    >
      <View style={[styles.tileIcon, { backgroundColor: colors.accentSoft }]}>
        <Feather name={icon} size={18} color={colors.accent} />
      </View>
      <Text style={[styles.tileTitle, { color: colors.textPrimary }]} numberOfLines={2}>
        {title}
      </Text>
      <Text style={[styles.tileLine, { color: colors.textSecondary }]} numberOfLines={2}>
        {line}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionsTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 22,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: { width: '48.5%', borderRadius: 18, padding: spacing.md, rowGap: 4, minHeight: 112 },
  tileTitle: { fontFamily: SERIF_SEMI, fontSize: 16, lineHeight: 20, marginTop: spacing.xs },
  tileLine: { fontSize: 13, lineHeight: 18 },
  container: { flex: 1, backgroundColor: 'transparent' },
  body: { paddingHorizontal: screenPadding, rowGap: 18 },
  hero: { paddingHorizontal: screenPadding, paddingTop: spacing.sm, minHeight: 196 },
  content: { paddingBottom: spacing.xl },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: screenPadding,
  },
  brand: { fontFamily: SERIF_FONT, fontSize: 26 },
  topIcons: { flexDirection: 'row', marginRight: -spacing.sm },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  pressed: { opacity: pressedOpacity + 0.4 },
  reading: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    borderRadius: 24,
    padding: spacing.md,
  },
  readingText: { flex: 1 },
  label: { fontSize: 13, lineHeight: 18, letterSpacing: 0.2 },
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
  go: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 2,
    minHeight: 40,
    paddingLeft: 14,
    paddingRight: 10,
    borderRadius: 20,
  },
  goText: { fontSize: 15, fontWeight: '700' },
  book: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
