import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HADITH_COLLECTIONS } from '../../constants/hadithCollections';
import { duaProgressId, QURAN_DUAS } from '../../constants/quranDuas';
import { SUNNAH_DUAS } from '../../constants/sunnahDuas';
import { hadithStudyId } from '../../services/study/queue';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { spacing, useColors, SERIF_SEMI } from '../../theme';
import { ItemStatus } from './ItemStatus';

interface DuaListProps {
  progress: HifzProgressMap;
  today: number;
  /** Opens the study screen for this supplication's progress id. */
  onOpen: (id: string) => void;
}

/** Supplications from the Quran, each opened in the study screen. */
export function DuaList({ progress, today, onOpen }: DuaListProps) {
  const { t, language, surahName } = useTranslation();
  const colors = useColors();

  return (
    <View>
      <Text style={[styles.intro, { color: colors.textSecondary }]}>{t('memo.duaIntro')}</Text>
      <Text style={[styles.section, { color: colors.textSecondary }]}>{t('memo.fromSunnah')}</Text>
      {SUNNAH_DUAS.map((dua) => {
        const id = hadithStudyId(dua.collection, dua.book, dua.number);
        const collection = HADITH_COLLECTIONS.find((item) => item.id === dua.collection);
        return (
          <Pressable
            key={id}
            onPress={() => onOpen(id)}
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
                {language === 'en' ? collection?.nameEn : collection?.nameRu}, № {dua.number}
              </Text>
              <ItemStatus progress={progress[id]} today={today} />
            </View>
            <Feather name="chevron-right" size={20} color={colors.textSecondary} />
          </Pressable>
        );
      })}
      <Text style={[styles.section, { color: colors.textSecondary }]}>{t('memo.fromQuran')}</Text>
      {QURAN_DUAS.map((dua) => {
        const id = duaProgressId(dua);
        const summary = SURAH_INDEX[dua.surah - 1];
        return (
          <Pressable
            key={id}
            onPress={() => onOpen(id)}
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
              <ItemStatus progress={progress[id]} today={today} />
            </View>
            <Feather name="chevron-right" size={20} color={colors.textSecondary} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 15, lineHeight: 22, marginBottom: spacing.md },
  section: { fontSize: 13, letterSpacing: 0.3, marginTop: spacing.md, marginBottom: spacing.xs },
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
  title: { fontFamily: SERIF_SEMI, fontSize: 18, lineHeight: 23 },
  meta: { fontSize: 14, lineHeight: 19 },
});
