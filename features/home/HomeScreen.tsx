import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';
// Gesture Handler's scroll view: it yields to a finger running along the graph.
import { ScrollView } from 'react-native-gesture-handler';

import { Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
import { SafeArea } from '../../components/SafeArea';
import { useScreenEdges } from '../../components/TabBar';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { useSkyNow } from '../../services/prayer/useSkyNow';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import { screenPadding, skyColors, spacing, type, useTheme } from '../../theme';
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
  /** The hadith behind the times not to pray. */
  onOpenHadithAt: (collection: 'muslim', book: number, number: number) => void;
  /** Where reading the Quran stopped. */
  position: ReadingPosition;
  onContinue: () => void;
  onOpenCourse: () => void;
}

/**
 * Today. The sky of the hour says one thing: which prayer, and how long. Under
 * it the sun goes over the day, and the five times stand in large figures. Below
 * them only two things: the field to ask in, and where reading stopped. The
 * city's name opens the way the times are counted; "Is it halal?" is the seal in
 * the middle of the tab bar.
 */
export function HomeScreen({
  onOpenSettings,
  onOpenQibla,
  onOpenSetup,
  onOpenGuide,
  onOpenSearch,
  onOpenHadithAt,
  position,
  onContinue,
  onOpenCourse,
}: HomeScreenProps) {
  const { t, surahName } = useTranslation();
  const { colors, isDark } = useTheme();
  const edges = useScreenEdges();
  const now = useNow();
  const prayer = usePrayerState();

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
        <Feather name="map-pin" size={16} color={sky.quiet} />
        <Text
          style={[styles.cityName, { color: sky.quiet }]}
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
        style={styles.qibla}
      >
        <Feather name="navigation" size={16} color={sky.quiet} />
        <Text style={[styles.cityName, { color: sky.quiet }]} maxFontSizeMultiplier={1.3}>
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
        <Feather name="settings" size={20} color={sky.quiet} />
      </Tap>
    </View>
  );

  return (
    // The strip behind the phone's own clock is the top of the sky.
    <SafeArea edges={edges} style={[styles.container, { backgroundColor: sky.top }]}>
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

        <WelcomeCard onStartCourse={onOpenCourse} />
      </ScrollView>
    </SafeArea>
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
  cityName: { flexShrink: 1, fontSize: 16, lineHeight: 22 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 48,
    paddingHorizontal: screenPadding,
  },
  wide: { marginHorizontal: -screenPadding },
  noCity: { paddingHorizontal: screenPadding, paddingBottom: 110 },
  qibla: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 48,
    paddingHorizontal: 8,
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
});
