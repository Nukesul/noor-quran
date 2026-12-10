import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ListRenderItem,
} from 'react-native';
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
export function SurahListScreen({ onSelectSurah, onBack }: SurahListScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return SURAH_INDEX;

    return SURAH_INDEX.filter((surah) => {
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
  }, [query]);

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
              {t('surahList.title')}
            </Text>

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
                <Pressable
                  onPress={() => setQuery('')}
                  accessibilityRole="button"
                  accessibilityLabel={t('reader.close')}
                  style={styles.searchClear}
                >
                  <Text style={[styles.searchClearText, { color: colors.textSecondary }]}>✕</Text>
                </Pressable>
              )}
            </View>
          </View>
        }
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.divider }]} />
        )}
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
    fontSize: 16,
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
