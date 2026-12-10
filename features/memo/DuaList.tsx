import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { duaProgressId, QURAN_DUAS } from '../../constants/quranDuas';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { spacing, useColors } from '../../theme';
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
