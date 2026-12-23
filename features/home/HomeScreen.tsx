import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Rise, Tap } from '../../components/motion';
import { useScreenEdges } from '../../components/TabBar';
import { useTranslation, type AppLanguage } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { dayMoment, dayTimes, type PrayerName } from '../../services/prayer/prayerTimes';
import { screenPadding, SERIF_FONT, spacing, type, useColors } from '../../theme';
import { SlotTasks, type DayActions } from '../day/DayPlanView';
import { useDayPlan } from '../day/useDayPlan';
import { ScanIcon } from '../halal/ScanIcon';
import { HadithOfDay } from '../hadith/HadithOfDay';
import { CityNeeded, NowHero } from '../prayer/NowHero';
import { PrayerRows } from '../prayer/PrayerRows';
import { UpdateBanner } from './UpdateBanner';
import { WelcomeCard } from './WelcomeCard';

interface HomeScreenProps {
  onOpenSettings: () => void;
  onOpenQibla: () => void;
  onOpenPrayer: () => void;
  /** The one field on Home: search over the Quran and the hadiths. */
  onOpenSearch: () => void;
  onOpenHalal: () => void;
  /** Opens the hadith of the day in its book. */
  onOpenHadithAt: (collection: 'bukhari', book: number, number: number) => void;
  /** Learns the hadith of the day by heart. */
  onStudyItem: (id: string) => void;
  progress: HifzProgressMap;
  /** Where each task of the day plan leads. */
  actions: DayActions;
}

/** Phones do not know Kyrgyz month names and fall back to English, so they are written here. */
const KY_MONTHS = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];

/** "23-декабрь" / "23 декабря" / "December 23". */
function dayLabel(now: Date, language: AppLanguage): string {
  if (language === 'ky') return `${now.getDate()}-${KY_MONTHS[now.getMonth()]}`;
  return now.toLocaleDateString(language, { day: 'numeric', month: 'long' });
}

/**
 * Today: the prayer times and almost nothing else. The prayer of this moment
 * large, the day under it, and one big button — "Is it halal?". What there is
 * to do after a prayer opens with a tap on its row; the hadith of the day
 * waits behind the sun.
 */
export function HomeScreen({
  onOpenSettings,
  onOpenQibla,
  onOpenPrayer,
  onOpenSearch,
  onOpenHalal,
  onOpenHadithAt,
  onStudyItem,
  progress,
  actions,
}: HomeScreenProps) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const now = useNow();
  const prayer = usePrayerState();
  const plan = useDayPlan(progress);
  const [opened, setOpened] = useState<PrayerName | null>(null);

  const place = prayer?.place ?? null;
  const moment = place && prayer ? dayMoment(place, now, prayer.settings) : null;
  const times = place && prayer ? dayTimes(place, now, prayer.settings) : null;
  const date = dayLabel(now, language);
  const hadith = <HadithOfDay onOpen={onOpenHadithAt} onStudy={onStudyItem} />;

  return (
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <Feather name="map-pin" size={15} color={colors.textSecondary} />
          <Text
            style={[type.small, styles.flex, { color: colors.textSecondary }]}
            numberOfLines={2}
          >
            {[place?.name, date].filter(Boolean).join(' · ')}
          </Text>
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

        {place && prayer && moment && times ? (
          <Rise>
            <NowHero
              place={place}
              settings={prayer.settings}
              moment={moment}
              now={now}
              side={hadith}
              onOpen={onOpenPrayer}
            />
            <View style={styles.rows}>
              <PrayerRows
                times={times}
                moment={moment}
                now={now}
                onPress={(name) => setOpened((value) => (value === name ? null : name))}
                under={(name) => {
                  const slot = plan.plan.slots.find((item) => item.prayer === name);
                  return opened === name && slot ? (
                    <SlotTasks slot={slot} data={plan} actions={actions} />
                  ) : null;
                }}
              />
            </View>
          </Rise>
        ) : (
          <>
            <View style={styles.aside}>{hadith}</View>
            <CityNeeded onOpen={onOpenPrayer} />
          </>
        )}

        <Tap
          onPress={onOpenHalal}
          accessibilityRole="button"
          accessibilityLabel={`${t('halal.title')} ${t('halal.sub')}`}
          sink={0.98}
          radius={26}
          style={[styles.halal, { backgroundColor: colors.accent }]}
        >
          <View style={styles.halalIcon}>
            <View style={[styles.halalTint, { backgroundColor: colors.onAccent }]} />
            <ScanIcon size={30} color={colors.onAccent} />
          </View>
          <View style={styles.flex}>
            <Text style={[styles.halalTitle, { color: colors.onAccent }]}>{t('halal.title')}</Text>
            <Text style={[type.small, { color: colors.onAccent }]}>{t('halal.sub')}</Text>
          </View>
          <Feather name="chevron-right" size={26} color={colors.onAccent} />
        </Tap>

        <View style={styles.welcome}>
          <WelcomeCard onStartCourse={actions.openCourse} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl },
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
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
  aside: { alignItems: 'flex-end' },
  rows: { marginTop: spacing.md },
  halal: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 16,
    minHeight: 88,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 26,
    marginTop: spacing.lg,
  },
  halalIcon: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  halalTint: { ...StyleSheet.absoluteFill, borderRadius: 18, opacity: 0.15 },
  halalTitle: { fontFamily: SERIF_FONT, fontSize: 24, lineHeight: 31 },
  welcome: { marginTop: spacing.xl },
});
