import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View, type ListRenderItem } from 'react-native';

import { Tap } from '../../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { screenPadding, spacing, typography, useColors } from '../../theme';
import type { SurahSummary } from '../../types/quran';
import { SurahListItem } from './components/SurahListItem';

interface SurahListScreenProps {
  onSelectSurah: (surahNumber: number) => void;
  /**
   * Omitted when the list is a root screen with nowhere to go back to; the
   * control is then not rendered at all rather than shown as a dead end.
   */
  onBack?: () => void;
  /** As the Quran tab: where reading stopped and the bookmarks, above the list. */
  top?: ReactNode;
}

/**
 * All 114 surahs, straight from the bundled SURAH_INDEX — no network, no
 * loading state, instant on open.
 *
 * SURAH_INDEX is the single source of truth for surah metadata; this screen
 * only renders it.
 *
 * Search filters by number, transliteration, Arabic name, and the Russian
 * translated name — so typing "2", "Al-Baqarah", "البقرة", or "Корова" all
 * find surah 2.
 */
type Filter = 'all' | 'meccan' | 'medinan';

const FILTERS: readonly Filter[] = ['all', 'meccan', 'medinan'];

export function SurahListScreen({ onSelectSurah, onBack, top }: SurahListScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const pool =
      filter === 'all'
        ? SURAH_INDEX
        : SURAH_INDEX.filter((surah) => surah.revelationPlace === filter);
    if (!trimmed) return pool;

    return pool.filter((surah) => {
      // By number — exact or prefix match.
      if (String(surah.number).startsWith(trimmed)) return true;
      // By transliteration (Latin).
      if (surah.transliteration.toLowerCase().includes(trimmed)) return true;
      // By Arabic name.
      if (surah.arabicName.includes(trimmed)) return true;
      // By translated name (Russian meaning).
      if (surah.translatedName.toLowerCase().includes(trimmed)) return true;
      return false;
    });
  }, [query, filter]);

  const renderItem: ListRenderItem<SurahSummary> = useCallback(
    ({ item }) => <SurahListItem surah={item} onSelect={onSelectSurah} />,
    [onSelectSurah],
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      {/*
        Deliberately outside the list, matching the Reader: inside it, getting
        back from surah 114 would mean scrolling up past 113 rows first. iOS has
        no hardware back, so this is the only way out of the list there.
      */}
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />}

      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(surah) => String(surah.number)}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {top ? t('tabs.quran') : t('surahList.title')}
            </Text>
            {top}

            <View style={[styles.searchContainer, { backgroundColor: colors.verseSelected }]}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('surahList.searchPlaceholder')}
                placeholderTextColor={colors.textSecondary}
                style={[styles.searchInput, { color: colors.textPrimary }]}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                accessibilityLabel={t('surahList.searchPlaceholder')}
              />
              {query.length > 0 && (
                <Tap
                  onPress={() => setQuery('')}
                  accessibilityRole="button"
                  accessibilityLabel={t('reader.close')}
                  style={styles.searchClear}
                >
                  <Text style={[styles.searchClearText, { color: colors.textSecondary }]}>✕</Text>
                </Tap>
              )}
            </View>

            <View style={styles.filters}>
              {FILTERS.map((option) => {
                const active = option === filter;
                const label =
                  option === 'all'
                    ? t('surahList.filterAll')
                    : option === 'meccan'
                      ? t('surahList.filterMeccan')
                      : t('surahList.filterMedinan');

                return (
                  <Tap
                    key={option}
                    onPress={() => setFilter(option)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.filter,
                      {
                        borderColor: active ? colors.accent : 'transparent',
                        backgroundColor: active ? colors.accent : colors.surface,
                      },
                      pressed && { opacity: 0.6 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        { color: active ? colors.onAccent : colors.textPrimary },
                      ]}
                    >
                      {label}
                    </Text>
                  </Tap>
                );
              })}
            </View>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {query.trim() ? '—' : t('surahList.title')}
            </Text>
          </View>
        }
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xxl,
  },
  header: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.surahName,
    marginBottom: spacing.md,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  filters: {
    flexDirection: 'row',
    columnGap: spacing.sm,
    marginTop: spacing.md,
  },
  filter: {
    minHeight: 40,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  filterText: {
    fontSize: 15,
    lineHeight: 20,
  },
  searchInput: {
    flex: 1,
    ...typography.translation,
    paddingVertical: 0,
  },
  searchClear: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchClearText: {
    fontSize: 17,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: screenPadding,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyText: {
    ...typography.surahMeta,
  },
});
