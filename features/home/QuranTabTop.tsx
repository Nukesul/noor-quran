import { StyleSheet, Text, View } from 'react-native';

import { NavRow } from '../../components/NavRow';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import { spacing, type, useColors } from '../../theme';

/**
 * The head of the Quran tab, above the list of surahs: where reading stopped
 * first — the one thing most people open this tab for — then bookmarks and
 * the search of the translation.
 */
export function QuranTabTop({
  position,
  onContinue,
  onOpenBookmarks,
  onOpenSearch,
}: {
  position: ReadingPosition;
  onContinue: () => void;
  onOpenBookmarks: () => void;
  onOpenSearch: () => void;
}) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const surah = SURAH_INDEX[position.surahNumber - 1] ?? SURAH_INDEX[0];

  return (
    <View style={styles.top}>
      <NavRow
        icon="book-open"
        accent
        title={surahName(surah)}
        sub={t('home.positionMeta', { surah: surah.number, ayah: position.ayahNumber })}
        onPress={onContinue}
        right={
          <View style={[styles.read, { backgroundColor: colors.accentSoft }]}>
            <Text style={[type.small, styles.readText, { color: colors.accent }]}>
              {t('home.read')}
            </Text>
          </View>
        }
      />
      <NavRow icon="bookmark" title={t('bookmarks.title')} onPress={onOpenBookmarks} />
      <NavRow
        icon="search"
        title={t('home.tile.searchTitle')}
        sub={t('search.placeholder')}
        onPress={onOpenSearch}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { marginBottom: spacing.lg },
  read: { paddingHorizontal: 16, minHeight: 36, borderRadius: 18, justifyContent: 'center' },
  readText: { fontWeight: '600' },
});
