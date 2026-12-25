import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BackHandler, FlatList, StyleSheet, Text, View, type ListRenderItem } from 'react-native';

import { NavRow } from '../../components/NavRow';
import { SafeArea } from '../../components/SafeArea';
import { SearchField } from '../../components/SearchField';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { prepareQuran } from '../../services/ask/quranIndex';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';
import { screenPadding, spacing, useColors } from '../../theme';
import type { SurahSummary } from '../../types/quran';
import { SurahListItem } from './components/SurahListItem';

/** Surahs by the beginning of a number, or by a name however it is written. */
function surahsFor(query: string): readonly SurahSummary[] {
  if (query === '') return SURAH_INDEX;
  if (/^\d+$/.test(query))
    return SURAH_INDEX.filter(({ number }) => String(number).startsWith(query));
  return findSurahs(query, SURAH_NAMES, SURAH_INDEX.length).map(
    (number) => SURAH_INDEX[number - 1],
  );
}

/** "2:255", "2 255": an ayah that exists. */
function placeIn(query: string): { surah: SurahSummary; ayah: number } | null {
  const match = /^(\d{1,3})\s*[:.,\s]\s*(\d{1,3})$/.exec(query);
  const surah = match ? SURAH_INDEX[Number(match[1]) - 1] : undefined;
  const ayah = Number(match?.[2]);
  return surah && ayah >= 1 && ayah <= surah.versesCount ? { surah, ayah } : null;
}

/**
 * The Quran tab: where reading stopped, one field, and the 114 surahs, straight
 * from the bundled index — no network, nothing to wait for.
 *
 * The one field finds a surah by its name or number and an ayah by its place;
 * any other word it hands on to the search in the texts, so nobody has to
 * choose between two searches before typing.
 */
export function SurahListScreen({
  isShown,
  top,
  onOpen,
  onSearch,
}: {
  /** False while another tab or screen covers it: "back" is not for it then. */
  isShown: boolean;
  /** The title, where reading stopped, the bookmarks. */
  top: ReactNode;
  onOpen: (surah: number, ayah: number) => void;
  /** Looking for words in the ayahs and hadiths. */
  onSearch: (words: string) => void;
}) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const [text, setText] = useState('');
  const query = text.trim();
  const isSearching = text !== '';
  const surahs = useMemo(() => surahsFor(query), [query]);
  const place = useMemo(() => placeIn(query), [query]);

  // Back leaves the search first, and only then the tab.
  useEffect(() => {
    if (!isSearching || !isShown) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setText('');
      return true;
    });
    return () => subscription.remove();
  }, [isSearching, isShown]);

  const openSurah = useCallback((surah: number) => onOpen(surah, 1), [onOpen]);
  const renderItem: ListRenderItem<SurahSummary> = useCallback(
    ({ item }) => <SurahListItem surah={item} onSelect={openSurah} />,
    [openSurah],
  );
  const submit = () => {
    if (query === '') return;
    if (place) onOpen(place.surah.number, place.ayah);
    else if (surahs.length === 1) openSurah(surahs[0].number);
    else onSearch(query);
  };

  return (
    <SafeArea
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <FlatList
        data={surahs}
        renderItem={renderItem}
        keyExtractor={(surah) => String(surah.number)}
        ListHeaderComponent={
          <View style={styles.header}>
            {/* While looking for something, only what was found is on the screen. */}
            {query === '' && top}
            <SearchField
              value={text}
              onChange={setText}
              onSubmit={submit}
              // While a word is being written, the ayahs are made ready to be looked in.
              onFocus={() => void prepareQuran()}
              placeholder={t('surahList.searchPlaceholder')}
            />
            {place && (
              <NavRow
                icon="book-open"
                accent
                title={`${surahName(place.surah)}, ${place.surah.number}:${place.ayah}`}
                onPress={submit}
              />
            )}
          </View>
        }
        ListFooterComponent={
          // A number is a surah or a place, not a word to look for.
          query.length >= 2 && !/^[\d\s:.,]+$/.test(query) ? (
            <View style={styles.footer}>
              <NavRow
                icon="search"
                accent
                title={t('surahList.inTexts', { words: query })}
                onPress={() => onSearch(query)}
              />
            </View>
          ) : null
        }
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={
          query === '' || place ? null : (
            <Text style={[styles.empty, { color: colors.textSecondary }]}>
              {t('surahList.noSuch')}
            </Text>
          )
        }
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={8}
      />
    </SafeArea>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: spacing.xxl },
  header: { paddingHorizontal: screenPadding, paddingTop: spacing.md, marginBottom: spacing.sm },
  footer: { paddingHorizontal: screenPadding, paddingTop: spacing.sm },
  separator: { height: StyleSheet.hairlineWidth, marginHorizontal: screenPadding },
  empty: { fontSize: 17, lineHeight: 25, paddingHorizontal: screenPadding, paddingVertical: 12 },
});
