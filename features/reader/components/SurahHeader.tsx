import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '../../../locales';
import { MAX_READING_WIDTH, screenPadding, spacing, typography, useColors } from '../../../theme';
import type { Surah } from '../../../types/quran';

interface SurahHeaderProps {
  surah: Surah;
  /** The phone lies on its side: the name and the facts share one line. */
  low?: boolean;
}

function SurahHeaderComponent({ surah, low = false }: SurahHeaderProps) {
  const { t, surahName, versesLabel, revelationLabel } = useTranslation();
  const colors = useColors();

  return (
    <View style={[styles.container, low && styles.low]}>
      <Text
        style={[styles.name, { color: colors.textPrimary }]}
        accessibilityLabel={`${t('surah.numberLabel', { number: surah.number })}. ${surahName(surah)}`}
      >
        {surahName(surah)}
      </Text>
      {/* The number goes with the facts, not on a line of its own above the name. */}
      <Text style={[styles.meta, { color: colors.textSecondary }]}>
        {surah.number} · {versesLabel(surah.versesCount)} · {revelationLabel(surah.revelationPlace)}
      </Text>
    </View>
  );
}

export const SurahHeader = memo(SurahHeaderComponent);

const styles = StyleSheet.create({
  container: {
    // Shares the reading column so the surah name stays over the text it
    // introduces instead of drifting to the far edge on a wide screen.
    width: '100%',
    maxWidth: MAX_READING_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: screenPadding + spacing.xs,
    paddingTop: spacing.lg,
    // Trimmed by 4 to absorb the verse's new top padding, so the header keeps
    // the same optical separation it had before the verse rhythm changed.
    marginBottom: spacing.xl,
  },
  low: {
    flexDirection: 'row',
    alignItems: 'baseline',
    columnGap: spacing.md,
    paddingTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  name: {
    ...typography.surahName,
    marginBottom: spacing.xs + 2,
  },
  meta: {
    ...typography.surahMeta,
  },
});
