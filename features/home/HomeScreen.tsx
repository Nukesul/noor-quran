import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
// Gesture Handler's scroll view: it yields to a finger running along the graph.
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
import { useScreenEdges } from '../../components/TabBar';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { screenPadding, spacing, type, useColors } from '../../theme';
import { SlotTasks, type DayActions } from '../day/DayPlanView';
import { useDayPlan } from '../day/useDayPlan';
import { HadithSheet } from '../hadith/HadithOfDay';
import { CityNeeded } from '../prayer/CityNeeded';
import { TodayPrayer } from '../prayer/TodayPrayer';
import { UpdateBanner } from './UpdateBanner';
import { WelcomeCard } from './WelcomeCard';

interface HomeScreenProps {
  onOpenSettings: () => void;
  onOpenQibla: () => void;
  /** The city and how the times are counted. */
  onOpenSetup: () => void;
  /** How to pray. */
  onOpenGuide: () => void;
  /** The one field on Home: search over the Quran and the hadiths. */
  onOpenSearch: () => void;
  /** Opens the hadith of the day in its book. */
  onOpenHadithAt: (collection: 'bukhari' | 'muslim', book: number, number: number) => void;
  /** Learns the hadith of the day by heart. */
  onStudyItem: (id: string) => void;
  progress: HifzProgressMap;
  /** Where each task of the day plan leads. */
  actions: DayActions;
}

/**
 * Today: the one field, then prayer — the day's graph, the times and the panel
 * that opens from them. Everything about prayer lives here; only the city and
 * the way of counting have a screen of their own, behind the city's name. "Is
 * it halal?" is the seal in the middle of the tab bar.
 */
export function HomeScreen({
  onOpenSettings,
  onOpenQibla,
  onOpenSetup,
  onOpenGuide,
  onOpenSearch,
  onOpenHadithAt,
  onStudyItem,
  progress,
  actions,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const now = useNow();
  const prayer = usePrayerState();
  const plan = useDayPlan(progress);
  const [hadith, setHadith] = useState(false);

  const place = prayer?.place ?? null;

  return (
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <Tap
            onPress={onOpenSetup}
            accessibilityRole="button"
            accessibilityLabel={`${t('prayer.setup')}: ${place?.name ?? t('prayer.noCity')}`}
            radius={14}
            style={styles.city}
          >
            <Feather name="map-pin" size={17} color={colors.accent} />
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
            style={[styles.qibla, { backgroundColor: colors.raised }]}
          >
            <Feather name="navigation" size={16} color={colors.accent} />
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
            <Feather name="settings" size={22} color={colors.textSecondary} />
          </Tap>
        </View>

        <Tap
          onPress={onOpenSearch}
          accessibilityRole="search"
          accessibilityLabel={t('home.ask')}
          sink={0.99}
          radius={26}
          style={[styles.ask, { backgroundColor: colors.raised }]}
        >
          <Feather name="search" size={20} color={colors.accent} />
          <Text style={[type.body, styles.flex, { color: colors.textSecondary }]}>
            {t('home.ask')}
          </Text>
        </Tap>

        <View style={styles.banner}>
          <UpdateBanner />
        </View>

        {place && prayer ? (
          <TodayPrayer
            place={place}
            state={prayer}
            now={now}
            onOpenGuide={onOpenGuide}
            onOpenForbiddenHadith={() => onOpenHadithAt('muslim', 6, 1929)}
            tasks={(name) => {
              const slot = plan.plan.slots.find((item) => item.prayer === name);
              return slot ? <SlotTasks slot={slot} data={plan} actions={actions} /> : null;
            }}
          />
        ) : (
          <CityNeeded onOpen={onOpenSetup} />
        )}

        <View style={styles.hadith}>
          <NavRow icon="book" title={t('home.hadithOfDay')} onPress={() => setHadith(true)} />
        </View>

        <View style={styles.welcome}>
          <WelcomeCard onStartCourse={actions.openCourse} />
        </View>
      </ScrollView>
      <HadithSheet
        shown={hadith}
        onClose={() => setHadith(false)}
        onOpen={onOpenHadithAt}
        onStudy={onStudyItem}
      />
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
  top: { flexDirection: 'row', alignItems: 'center', columnGap: 6, minHeight: 56 },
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
    minHeight: 52,
    paddingHorizontal: 18,
    borderRadius: 26,
    marginTop: 4,
  },
  banner: { marginTop: spacing.md },
  hadith: { marginTop: spacing.sm },
  welcome: { marginTop: spacing.xl },
});
