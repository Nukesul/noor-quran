import { memo, useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../../components/ArabicText';
import { Tap } from '../../../components/motion';

import { useTranslation } from '../../../locales';
import { ARABIC_FONT, screenPadding, spacing, typography, useColors } from '../../../theme';
import type { SurahSummary } from '../../../types/quran';

interface SurahListItemProps {
  surah: SurahSummary;
  onSelect: (surahNumber: number) => void;
}

function SurahListItemComponent({ surah, onSelect }: SurahListItemProps) {
  // Reading context rather than taking props keeps `memo` intact for scrolling
  // while still re-rendering every row when the language changes.
  const { t, surahName, versesLabel, revelationLabel } = useTranslation();
  const colors = useColors();

  const handlePress = useCallback(() => {
    onSelect(surah.number);
  }, [onSelect, surah.number]);

  return (
    <Tap
      onPress={handlePress}
      android_ripple={null}
      accessibilityRole="button"
      accessibilityLabel={t('surahList.itemA11y', {
        surah: surah.number,
        name: surahName(surah),
        verses: versesLabel(surah.versesCount),
        revelation: revelationLabel(surah.revelationPlace),
      })}
      style={({ pressed }) => [
        styles.container,
        pressed && { backgroundColor: colors.verseSelected },
      ]}
    >
      {/* Latin digits, not Arabic-Indic: this is a navigational index rather
          than Quran text, and 114 rows are scanned, not read. */}
      <Text style={[styles.number, { color: colors.accent }]} maxFontSizeMultiplier={1.3}>
        {surah.number}
      </Text>

      <View style={styles.names}>
        <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
          {surahName(surah)}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]} numberOfLines={1}>
          {versesLabel(surah.versesCount)} · {revelationLabel(surah.revelationPlace)}
        </Text>
      </View>

      <ArabicText
        inline
        style={[styles.arabicName, { color: colors.textPrimary }]}
        numberOfLines={1}
      >
        {surah.arabicName}
      </ArabicText>
    </Tap>
  );
}

/** Memoized — 114 rows, and only the pressed one ever needs to change. */
export const SurahListItem = memo(SurahListItemComponent);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.md,
    backgroundColor: 'transparent',
  },
  number: {
    ...typography.surahMeta,
    width: 30,
  },
  names: {
    flex: 1,
    paddingRight: spacing.md,
  },
  name: {
    ...typography.translation,
    marginBottom: 2,
  },
  meta: {
    ...typography.surahMeta,
  },
  arabicName: {
    ...typography.surahName,
    fontFamily: ARABIC_FONT,
    fontSize: 19,
    lineHeight: 30,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
