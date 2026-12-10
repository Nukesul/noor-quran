import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { duaProgressId, QURAN_DUAS, type QuranDua } from '../../constants/quranDuas';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { quranService } from '../../services/quran';
import { spacing, useColors } from '../../theme';
import type { ChainItem } from './ChainSessionScreen';
import { ItemStatus } from './ItemStatus';

interface DuaListProps {
  progress: HifzProgressMap;
  today: number;
  onOpen: (item: ChainItem) => void;
}

/** Supplications from the Quran, each opened as a text to learn by parts. */
export function DuaList({ progress, today, onOpen }: DuaListProps) {
  const { t, language, surahName } = useTranslation();
  const colors = useColors();
  const { editions } = useQuranTranslation();
  const [loading, setLoading] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const open = async (dua: QuranDua) => {
    const id = duaProgressId(dua);
    setLoading(id);
    setFailed(null);
    try {
      const surah = await quranService.getSurah(dua.surah, { editions });
      const verses = surah.verses.filter(
        (verse) => verse.numberInSurah >= dua.from && verse.numberInSurah <= dua.to,
      );
      const summary = SURAH_INDEX[dua.surah - 1];
      onOpen({
        id,
        title: language === 'en' ? dua.themeEn : dua.themeRu,
        subtitle: `${summary ? surahName(summary) : ''} ${dua.surah}:${dua.from}${dua.to > dua.from ? `–${dua.to}` : ''}`,
        // Ayahs joined by a space: the words themselves are untouched.
        text: verses.map((verse) => verse.arabic).join(' '),
        translation: verses
          .map(
            (verse) => (verses.length > 1 ? `(${verse.numberInSurah}) ` : '') + verse.translation,
          )
          .join(' '),
        // Parts follow ayah boundaries.
        segments: verses.map((verse) => ({
          text: verse.arabic,
          translation: (verses.length > 1 ? `(${verse.numberInSurah}) ` : '') + verse.translation,
        })),
      });
    } catch {
      setFailed(id);
    } finally {
      setLoading(null);
    }
  };

  return (
    <View>
      <Text style={[styles.intro, { color: colors.textSecondary }]}>{t('memo.duaIntro')}</Text>
      {QURAN_DUAS.map((dua) => {
        const id = duaProgressId(dua);
        const summary = SURAH_INDEX[dua.surah - 1];
        return (
          <Pressable
            key={id}
            onPress={() => void open(dua)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.row,
              { borderColor: colors.divider },
              pressed && { backgroundColor: colors.verseSelected },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {language === 'en' ? dua.themeEn : dua.themeRu}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {summary ? surahName(summary) : ''} · {dua.surah}:{dua.from}
                {dua.to > dua.from ? `–${dua.to}` : ''}
              </Text>
              {failed === id ? (
                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  {t('hifz.loadError')}
                </Text>
              ) : (
                <ItemStatus progress={progress[id]} today={today} />
              )}
            </View>
            {loading === id ? (
              <ActivityIndicator color={colors.textSecondary} />
            ) : (
              <Feather name="chevron-right" size={20} color={colors.textSecondary} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 15, lineHeight: 22, marginBottom: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
  },
  rowText: { flex: 1, rowGap: 3 },
  title: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  meta: { fontSize: 14, lineHeight: 19 },
});
