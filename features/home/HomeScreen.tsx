import Feather from '@expo/vector-icons/Feather';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CourseLine } from '../course/CourseLine';
import { PrayerCard } from '../prayer/PrayerCard';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useScreenEdges } from '../../components/TabBar';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import { ARABIC_FONT, pressedOpacity, screenPadding, spacing, useColors } from '../../theme';
import { TodayLine } from './HomeExtras';

interface HomeScreenProps {
  /** Saved reading position. Al-Fatihah 1:1 until something else is opened. */
  position: ReadingPosition;
  onContinueReading: () => void;
  onOpenSurahList: () => void;
  onOpenSettings: () => void;
  onOpenBookmarks: () => void;
  onOpenSearch: () => void;
  /** The adhkar for this hour, in the Dhikr tab. */
  onOpenToday: () => void;
  onOpenCourse: () => void;
  onOpenPrayer: () => void;
}

/**
 * The Quran tab, and the first thing the app shows.
 *
 * One thing to do — carry on reading — and one quiet line for today's adhkar.
 * Search and settings are small icons at the top; the surah list and bookmarks
 * are a quiet line at the bottom. Nothing else competes for the eye.
 */
export function HomeScreen({
  position,
  onContinueReading,
  onOpenSurahList,
  onOpenSettings,
  onOpenBookmarks,
  onOpenSearch,
  onOpenToday,
  onOpenCourse,
  onOpenPrayer,
}: HomeScreenProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();

  const surah = SURAH_INDEX[position.surahNumber - 1] ?? SURAH_INDEX[0];
  // Where you are, not how far: standing on ayah 1 means nothing read yet.
  const progress = Math.min(1, Math.max(0, (position.ayahNumber - 1) / surah.versesCount));

  return (
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <Text style={[styles.brand, { color: colors.textPrimary }]}>Noor</Text>
        <View style={styles.topIcons}>
          <IconButton icon="search" label={t('search.homeHint')} onPress={onOpenSearch} />
          <IconButton icon="settings" label={t('home.settingsA11y')} onPress={onOpenSettings} />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.center}
        showsVerticalScrollIndicator={false}
      >
        <PrayerCard onOpen={onOpenPrayer} />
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
            styles.card,
            { backgroundColor: colors.surface },
            pressed && { opacity: pressedOpacity + 0.4, transform: [{ scale: 0.99 }] },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t('home.continueReading')}
          </Text>
          <Text style={[styles.arabicName, { color: colors.textPrimary }]}>{surah.arabicName}</Text>
          <Text style={[styles.surahName, { color: colors.textPrimary }]}>{surahName(surah)}</Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {t('home.positionMeta', { surah: surah.number, ayah: position.ayahNumber })}
          </Text>

          <View style={styles.cardFoot}>
            <View
              style={[styles.track, { backgroundColor: colors.divider }]}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <View
                style={[
                  styles.fill,
                  { backgroundColor: colors.accent, width: `${progress * 100}%` },
                ]}
              />
            </View>
            <View style={[styles.go, { backgroundColor: colors.accent }]}>
              <Feather name="arrow-right" size={20} color={colors.onAccent} />
            </View>
          </View>
        </Pressable>

        <TodayLine onOpen={onOpenToday} />
        <CourseLine onOpen={onOpenCourse} />
      </ScrollView>

      <View style={styles.links}>
        <QuietLink label={t('home.allSurahs')} onPress={onOpenSurahList} />
        <Text style={[styles.dot, { color: colors.divider }]}>·</Text>
        <QuietLink label={t('bookmarks.title')} onPress={onOpenBookmarks} />
      </View>
    </SafeAreaView>
  );
}

function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: 'search' | 'settings';
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.5 }]}
    >
      <Feather name={icon} size={21} color={colors.textSecondary} />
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
  container: { flex: 1, paddingHorizontal: screenPadding },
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
  card: { borderRadius: 24, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  label: { fontSize: 13, lineHeight: 18, letterSpacing: 0.2 },
  arabicName: {
    fontFamily: ARABIC_FONT,
    fontSize: 36,
    lineHeight: 70,
    textAlign: 'right',
    marginTop: spacing.sm,
  },
  surahName: { fontSize: 26, lineHeight: 32, fontWeight: '600' },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: spacing.md,
  },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md },
  linkText: { fontSize: 15 },
  dot: { fontSize: 18 },
});
