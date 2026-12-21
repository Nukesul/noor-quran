import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Rise, Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
import { useScreenEdges } from '../../components/TabBar';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import { SERIF_FONT, screenPadding, spacing, type, useColors } from '../../theme';
import { NowBlock, type DayActions } from '../day/DayPlanView';
import { useDayPlan } from '../day/useDayPlan';
import { ON_SKY, SkyHero, SkyTimes } from '../prayer/NextPrayerCard';
import { SkyBackdrop } from '../sky/Sky';
import { DailyHadithCard } from '../hadith/DailyHadithCard';
import { UpdateBanner } from './UpdateBanner';
import { WelcomeCard } from './WelcomeCard';

/** Room under the times for the hills and the mosque, before the page begins. */
const HILLS = 96;

interface HomeScreenProps {
  /** Saved reading position. Al-Fatihah 1:1 until something else is opened. */
  position: ReadingPosition;
  onContinueReading: () => void;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
  /** The hadith of the day, opened in its book. */
  onOpenHadithAt: (collection: 'bukhari', book: number, number: number) => void;
  /** Learn the hadith of the day, when it is short enough. */
  onStudyItem: (id: string) => void;
  onOpenPrayer: () => void;
  /** Memorization progress, for the day plan's review and new-ayah tasks. */
  progress: HifzProgressMap;
  /** Days in a row with memorization practice (shown on the memorization tab). */
  streak: number;
  /** Where each task of the day plan leads. */
  actions: Omit<DayActions, 'continueReading'>;
}

/**
 * The Today tab, and the first thing the app shows. The sky of this moment
 * fills the top and everything there is written straight on it: the next
 * prayer large, the day's times under it. Past the hills, on the page: the one
 * thing to do now, the day in five circles, and the Quran where you stopped.
 * No cards and no lines — air keeps things apart.
 */
export function HomeScreen({
  position,
  onContinueReading,
  onOpenSettings,
  onOpenHadithAt,
  onStudyItem,
  onOpenSearch,
  onOpenPrayer,
  progress,
  actions: planActions,
}: HomeScreenProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const insets = useSafeAreaInsets();
  const [timesBottom, setTimesBottom] = useState(insets.top + 560);

  const surah = SURAH_INDEX[position.surahNumber - 1] ?? SURAH_INDEX[0];
  const day = useDayPlan(progress);
  const actions: DayActions = { ...planActions, continueReading: onContinueReading };
  const sceneY = timesBottom + 28;

  // The scroll, on the UI thread: the sky's layers and the big name follow it.
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  // The big name drifts up slower than the page and fades, as if far away.
  const heroStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 220], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.value, [0, 220], [0, 36], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [0, 220], [1, 0.94], Extrapolation.CLAMP) },
    ],
  }));

  return (
    <SafeAreaView
      edges={edges.filter((edge) => edge !== 'top')}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <Reanimated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.content, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <SkyBackdrop
          sceneY={sceneY}
          ground={colors.background}
          scrollY={scrollY}
          top={insets.top}
        />

        <View style={styles.top}>
          <Text style={[styles.brand, ON_SKY]}>Noor</Text>
          <View style={styles.topIcons}>
            <SkyIcon icon="search" label={t('search.homeHint')} onPress={onOpenSearch} />
            <SkyIcon icon="settings" label={t('home.settingsA11y')} onPress={onOpenSettings} />
          </View>
        </View>

        <View style={styles.heroGap} />
        <Reanimated.View style={heroStyle}>
          <SkyHero onOpen={onOpenPrayer} />
        </Reanimated.View>
        <View style={styles.timesGap} />
        <SkyTimes onOpen={onOpenPrayer} onLayoutBottom={setTimesBottom} />

        <View style={{ height: HILLS }} />

        <View style={styles.page}>
          <UpdateBanner />
          <WelcomeCard onStartCourse={planActions.openCourse} />
          <NowBlock data={day} actions={actions} />

          <Rise index={4} style={styles.quran}>
            <Text style={[type.heading, styles.section, { color: colors.textPrimary }]}>
              {t('home.continueReading')}
            </Text>
            <NavRow
              icon="book-open"
              accent
              title={surahName(surah)}
              sub={t('home.positionMeta', { surah: surah.number, ayah: position.ayahNumber })}
              onPress={onContinueReading}
              right={
                <View style={[styles.read, { backgroundColor: colors.accentSoft }]}>
                  <Text style={[type.small, styles.readText, { color: colors.accent }]}>
                    {t('home.read')}
                  </Text>
                </View>
              }
            />
          </Rise>
          {/* The hadith of the day lives here now: read once a day, beside the day. */}
          <View style={styles.hadith}>
            <DailyHadithCard onOpen={onOpenHadithAt} onStudy={onStudyItem} />
          </View>
        </View>
      </Reanimated.ScrollView>
    </SafeAreaView>
  );
}

function SkyIcon({
  icon,
  label,
  onPress,
}: {
  icon: 'search' | 'settings';
  label: string;
  onPress: () => void;
}) {
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      glow="rgba(255,255,255,0.45)"
      sink={0.88}
      radius={22}
      hitSlop={4}
      style={styles.iconButton}
    >
      <Feather name={icon} size={23} color="#FFFFFF" />
    </Tap>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: spacing.xxl },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: screenPadding,
  },
  brand: { fontFamily: SERIF_FONT, fontSize: 24, lineHeight: 30 },
  topIcons: { flexDirection: 'row', marginRight: -spacing.sm },
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  heroGap: { height: spacing.lg },
  timesGap: { height: spacing.lg },
  page: { paddingHorizontal: screenPadding, rowGap: spacing.xl },
  quran: { rowGap: 0 },
  hadith: { marginTop: spacing.xl },
  section: { marginBottom: spacing.xs },
  read: { paddingHorizontal: 16, minHeight: 36, borderRadius: 18, justifyContent: 'center' },
  readText: { fontWeight: '600' },
});
