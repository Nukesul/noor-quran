import Feather from '@expo/vector-icons/Feather';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useScreenEdges } from '../../components/TabBar';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { AdhkarCard, DailyHadithCard } from './HomeExtras';
import { useTranslation } from '../../locales';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import {
  ARABIC_FONT,
  iconSize,
  pressedOpacity,
  screenPadding,
  spacing,
  typography,
  useColors,
} from '../../theme';

interface HomeScreenProps {
  /** Saved reading position. Al-Fatihah 1:1 until something else is opened. */
  position: ReadingPosition;
  onContinueReading: () => void;
  /** Opens memorization. */
  onOpenHifz: () => void;
  /** Ayahs to review today and ayahs already learned. */
  hifzCounts: { due: number; learned: number };
  onOpenSurahList: () => void;
  onOpenSettings: () => void;
  onOpenBookmarks: () => void;
  onOpenHadith: () => void;
  onOpenSearch: () => void;
  onOpenAdhkar: () => void;
  /** Opens one hadith in its book — the hadith of the day. */
  onOpenHadithAt: (collection: 'bukhari', book: number, number: number) => void;
}

/**
 * The start screen.
 *
 * Two cards for the two things people come to do — pick up reading, and
 * memorize — then plain rows for everything else. The interface language lives
 * in Settings only: it is changed once, and a permanent row for it here spent
 * space on the screen opened most often.
 */
export function HomeScreen({
  position,
  onContinueReading,
  onOpenHifz,
  hifzCounts,
  onOpenSurahList,
  onOpenSettings,
  onOpenBookmarks,
  onOpenHadith,
  onOpenSearch,
  onOpenAdhkar,
  onOpenHadithAt,
}: HomeScreenProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();

  // SURAH_INDEX is ordered 1..114 and bundled, so this is a direct hit.
  const surah = SURAH_INDEX[position.surahNumber - 1] ?? SURAH_INDEX[0];
  // Where you are, not how far: standing on ayah 1 means nothing read yet.
  const progress = Math.min(1, Math.max(0, (position.ayahNumber - 1) / surah.versesCount));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={edges}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Noor Quran</Text>

        {/* Looks like a field, opens the search screen with the keyboard up. */}
        <Pressable
          onPress={onOpenSearch}
          accessibilityRole="search"
          accessibilityLabel={t('search.homeHint')}
          style={({ pressed }) => [
            styles.search,
            { backgroundColor: colors.verseSelected },
            pressed && styles.pressed,
          ]}
        >
          <Feather name="search" size={18} color={colors.textSecondary} />
          <Text style={[styles.searchText, { color: colors.textSecondary }]}>
            {t('search.homeHint')}
          </Text>
        </Pressable>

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
            { backgroundColor: colors.verseSelected },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>
            {t('home.continueReading')}
          </Text>

          <View style={styles.cardHead}>
            <View style={styles.cardText}>
              <Text style={[styles.surahName, { color: colors.textPrimary }]}>
                {surahName(surah)}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {t('home.positionMeta', { surah: surah.number, ayah: position.ayahNumber })}
              </Text>
            </View>
            <Text style={[styles.arabicName, { color: colors.textPrimary }]}>
              {surah.arabicName}
            </Text>
          </View>

          <View
            style={[styles.track, { backgroundColor: colors.divider }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View
              style={[styles.fill, { backgroundColor: colors.accent, width: `${progress * 100}%` }]}
            />
          </View>
        </Pressable>

        <Pressable
          onPress={onOpenHifz}
          android_ripple={null}
          accessibilityRole="button"
          accessibilityLabel={t('home.hifzA11y')}
          style={({ pressed }) => [
            styles.card,
            { backgroundColor: colors.verseSelected },
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.cardHead}>
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                {t('home.hifz')}
              </Text>
              <Text
                style={[
                  styles.meta,
                  { color: hifzCounts.due > 0 ? colors.accent : colors.textSecondary },
                  hifzCounts.due > 0 && styles.emphasis,
                ]}
              >
                {t('home.hifzMeta', { due: hifzCounts.due, learned: hifzCounts.learned })}
              </Text>
            </View>
            <Feather name="chevron-right" size={iconSize.navigation} color={colors.textSecondary} />
          </View>
        </Pressable>

        <AdhkarCard onOpen={onOpenAdhkar} />

        <View style={styles.rows}>
          <Row label={t('hadith.title')} a11y={t('hadith.title')} onPress={onOpenHadith} />
          <Row
            label={t('home.allSurahs')}
            a11y={t('home.allSurahsA11y')}
            onPress={onOpenSurahList}
          />
          <Row label={t('bookmarks.title')} a11y={t('bookmarks.title')} onPress={onOpenBookmarks} />
          <Row label={t('home.settings')} a11y={t('home.settingsA11y')} onPress={onOpenSettings} />
        </View>

        <DailyHadithCard onOpen={onOpenHadithAt} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  const colors = useColors();

  return (
    <Pressable
      onPress={onPress}
      android_ripple={null}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.verseSelected }]}
    >
      <Text style={[styles.linkText, { color: colors.textPrimary }]}>{label}</Text>
      <Feather name="chevron-right" size={iconSize.navigation} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.surahName,
    marginBottom: spacing.lg,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    height: 48,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  searchText: {
    fontSize: 16,
  },
  card: {
    borderRadius: 20,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  pressed: {
    opacity: pressedOpacity + 0.4,
  },
  cardLabel: {
    ...typography.surahLabel,
    marginBottom: spacing.sm,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardText: {
    flex: 1,
    paddingRight: spacing.md,
  },
  cardTitle: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  surahName: {
    ...typography.surahName,
    marginBottom: spacing.xs,
  },
  arabicName: {
    fontFamily: ARABIC_FONT,
    fontSize: 28,
    lineHeight: 44,
  },
  meta: {
    fontSize: 15,
    lineHeight: 21,
  },
  emphasis: {
    fontWeight: '600',
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: spacing.lg,
  },
  fill: {
    height: 4,
    borderRadius: 2,
  },
  rows: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // Bleeds into the page margin so the press state reads as the page
    // deepening, the same way a selected verse does in the Reader.
    marginHorizontal: -spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: 56,
  },
  linkText: {
    ...typography.translation,
    fontSize: 18,
  },
});
