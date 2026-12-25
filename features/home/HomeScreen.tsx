import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';
// Gesture Handler's scroll view: it yields to a finger running along the graph.
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
import { useScreenEdges } from '../../components/TabBar';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { useSkyNow } from '../../services/prayer/useSkyNow';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import { screenPadding, skyColors, spacing, type, useTheme } from '../../theme';
import { SlotTasks, type DayActions } from '../day/DayPlanView';
import { useDayPlan } from '../day/useDayPlan';
import { HadithOfDay } from '../hadith/HadithOfDay';
import { CityNeeded } from '../prayer/CityNeeded';
import { TodayPrayer } from '../prayer/TodayPrayer';
import { UpdateCard } from '../update/UpdateCard';
import { SkyHead } from './SkyHead';
import { WelcomeCard } from './WelcomeCard';

interface HomeScreenProps {
  onOpenSettings: () => void;
  onOpenQibla: () => void;
  /** The city and how the times are counted. */
  onOpenSetup: () => void;
  /** How to pray. */
  onOpenGuide: () => void;
  /** The one field on Home, and where on the screen it stood. */
  onOpenSearch: (top?: number) => void;
  /** Opens the hadith of the day in its book. */
  onOpenHadithAt: (collection: 'bukhari' | 'muslim', book: number, number: number) => void;
  /** Learns the hadith of the day by heart. */
  onStudyItem: (id: string) => void;
  /** Where reading the Quran stopped. */
  position: ReadingPosition;
  onContinue: () => void;
  progress: HifzProgressMap;
  /** Where each task of the day plan leads. */
  actions: DayActions;
}

/**
 * Today. The head lies on the sky of the hour: the prayer of now and the next
 * one, and the day's graph with its hand. Under it, on the page: the five
 * times, the one field to ask in, where reading stopped, and the hadith of the
 * day in its own words. The city's name opens the way the times are counted;
 * "Is it halal?" is the seal in the middle of the tab bar.
 */
export function HomeScreen({
  onOpenSettings,
  onOpenQibla,
  onOpenSetup,
  onOpenGuide,
  onOpenSearch,
  onOpenHadithAt,
  onStudyItem,
  position,
  onContinue,
  progress,
  actions,
}: HomeScreenProps) {
  const { t, surahName } = useTranslation();
  const { colors, isDark } = useTheme();
  const edges = useScreenEdges();
  const now = useNow();
  const prayer = usePrayerState();
  const plan = useDayPlan(progress);

  const sky = skyColors(useSkyNow().sky.phase, isDark);
  const place = prayer?.place ?? null;
  const surah = SURAH_INDEX[position.surahNumber - 1] ?? SURAH_INDEX[0];

  const top = (
    <View style={styles.top}>
      <Tap
        onPress={onOpenSetup}
        accessibilityRole="button"
        accessibilityLabel={`${t('prayer.setup')}: ${place?.name ?? t('prayer.noCity')}`}
        radius={14}
        style={styles.city}
      >
        <Feather name="map-pin" size={18} color={colors.textPrimary} />
        <Text
          style={[styles.cityName, { color: colors.textPrimary }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {place?.name ?? t('prayer.noCity')}
        </Text>
      </Tap>
      <Tap
        onPress={onOpenQibla}
        accessibilityRole="button"
        radius={20}
        hitSlop={4}
        style={[styles.qibla, { backgroundColor: sky.glass }]}
      >
        <Feather name="navigation" size={16} color={colors.textPrimary} />
        <Text style={[type.small, styles.strong, { color: colors.textPrimary }]}>
          {t('qibla.title')}
        </Text>
      </Tap>
      <Tap
        onPress={onOpenSettings}
        accessibilityRole="button"
        accessibilityLabel={t('home.settingsA11y')}
        radius={24}
        style={styles.gear}
      >
        <Feather name="settings" size={22} color={colors.textPrimary} />
      </Tap>
    </View>
  );

  return (
    // The strip behind the phone's own clock is the top of the sky.
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: sky.top }]}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {place && prayer ? (
          <TodayPrayer
            place={place}
            state={prayer}
            now={now}
            sky={sky}
            top={top}
            onOpenGuide={onOpenGuide}
            onOpenForbiddenHadith={() => onOpenHadithAt('muslim', 6, 1929)}
            tasks={(name) => {
              const slot = plan.plan.slots.find((item) => item.prayer === name);
              return slot ? <SlotTasks slot={slot} data={plan} actions={actions} /> : null;
            }}
          />
        ) : (
          <View style={styles.wide}>
            <SkyHead sky={sky}>
              {top}
              <View style={styles.noCity}>
                <CityNeeded onOpen={onOpenSetup} />
              </View>
            </SkyHead>
          </View>
        )}

        <Tap
          onPress={({ nativeEvent }) =>
            // A screen reader presses without a place.
            onOpenSearch(nativeEvent.pageY ? nativeEvent.pageY - 27 : undefined)
          }
          accessibilityRole="search"
          accessibilityLabel={t('home.ask')}
          sink={0.99}
          radius={27}
          style={[styles.ask, { backgroundColor: colors.raised }]}
        >
          <Feather name="search" size={20} color={colors.accent} />
          <Text style={[type.body, styles.flex, { color: colors.textSecondary }]}>
            {t('home.ask')}
          </Text>
        </Tap>

        <View style={styles.banner}>
          <UpdateCard quiet />
        </View>

        <NavRow
          icon="book-open"
          accent
          title={surahName(surah)}
          sub={t('home.positionMeta', { surah: surah.number, ayah: position.ayahNumber })}
          onPress={onContinue}
          right={
            <View style={[styles.read, { backgroundColor: colors.accentSoft }]}>
              <Text style={[type.small, styles.strong, { color: colors.accent }]}>
                {t('home.read')}
              </Text>
            </View>
          }
        />

        <View style={styles.hadith}>
          <HadithOfDay onOpen={onOpenHadithAt} onStudy={onStudyItem} />
        </View>

        <WelcomeCard onStartCourse={actions.openCourse} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl },
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  city: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 48,
  },
  cityName: { flexShrink: 1, fontSize: 16, lineHeight: 22, fontWeight: '500' },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 48,
    paddingHorizontal: screenPadding,
  },
  wide: { marginHorizontal: -screenPadding },
  noCity: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl },
  qibla: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  gear: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -12,
  },
  ask: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    minHeight: 54,
    paddingHorizontal: 18,
    borderRadius: 27,
    marginTop: spacing.lg,
  },
  banner: { marginTop: 8 },
  read: { paddingHorizontal: 16, minHeight: 36, borderRadius: 18, justifyContent: 'center' },
  hadith: { marginTop: spacing.lg },
});
