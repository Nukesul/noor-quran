import Feather from '@expo/vector-icons/Feather';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useBookmarks } from '../../hooks/BookmarksProvider';
import { useTranslation } from '../../locales';
import {
  ARABIC_FONT,
  screenPadding,
  spacing,
  typography,
  useColors,
  SERIF_SEMI,
} from '../../theme';

interface BookmarksScreenProps {
  onOpen: (surahNumber: number, ayahNumber: number) => void;
  onBack: () => void;
}

/** Saved ayahs, newest first. One tap opens the Reader right at the ayah. */
export function BookmarksScreen({ onOpen, onBack }: BookmarksScreenProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const { bookmarks, remove } = useBookmarks();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />

      <FlatList
        data={bookmarks}
        keyExtractor={(item) => `${item.surahNumber}:${item.ayahNumber}`}
        ListHeaderComponent={
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('bookmarks.title')}</Text>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="bookmark" size={28} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('bookmarks.empty')}
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => {
          const surah = SURAH_INDEX[item.surahNumber - 1];
          if (!surah) return null;
          return (
            <View style={styles.row}>
              <Tap
                onPress={() => onOpen(item.surahNumber, item.ayahNumber)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.rowMain, pressed && { opacity: 0.6 }]}
              >
                <Feather name="bookmark" size={18} color={colors.accent} />
                <View style={styles.rowText}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>
                    {surahName(surah)}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>
                    {t('home.positionMeta', { surah: item.surahNumber, ayah: item.ayahNumber })}
                  </Text>
                </View>
                <ArabicText inline style={[styles.arabic, { color: colors.textPrimary }]}>
                  {surah.arabicName}
                </ArabicText>
              </Tap>
              <Tap
                onPress={() => remove(item.surahNumber, item.ayahNumber)}
                accessibilityRole="button"
                accessibilityLabel={t('reader.menu.unsave')}
                style={({ pressed }) => [styles.remove, pressed && { opacity: 0.5 }]}
              >
                <Feather name="x" size={18} color={colors.textSecondary} />
              </Tap>
            </View>
          );
        }}
        contentContainerStyle={styles.content}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl },
  title: { ...typography.surahName, marginTop: spacing.sm, marginBottom: spacing.lg },
  empty: { alignItems: 'center', rowGap: spacing.md, paddingTop: spacing.xxl },
  emptyText: { fontSize: 17, lineHeight: 26, textAlign: 'center' },
  separator: { height: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 64,
  },
  rowText: { flex: 1 },
  name: { fontFamily: SERIF_SEMI, fontSize: 17, lineHeight: 23 },
  meta: { fontSize: 15, lineHeight: 21 },
  arabic: { fontFamily: ARABIC_FONT, fontSize: 22, lineHeight: 42 },
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
