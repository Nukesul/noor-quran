import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ArabicText } from '../../../components/ArabicText';
import { useTranslation } from '../../../locales';
import { screenPadding, spacing, typography, useColors } from '../../../theme';

/**
 * Decorative Bismillah shown above the first verse.
 *
 * Only for surahs where the Bismillah is not itself an ayah — i.e. every surah
 * except Al-Fatihah (where it is ayah 1) and At-Tawbah (which has none).
 * Rendering is gated by `Surah.showsBismillahHeader`.
 */
function BismillahComponent() {
  const { t } = useTranslation();
  const colors = useColors();
  const { width } = useWindowDimensions();
  // The ligature ﷽ is one glyph about 11.4 times as wide as it is tall in
  // Amiri Quran: at the full size it ran past both edges of a 412 dp phone.
  const fontSize = Math.min(
    typography.bismillah.fontSize,
    (width - screenPadding * 2) / BISMILLAH_WIDTH,
  );

  return (
    <View style={styles.container}>
      <ArabicText
        inline
        style={[
          styles.text,
          { color: colors.textPrimary, fontSize, lineHeight: Math.round(fontSize * 1.95) },
        ]}
        // A drawing, not words: a larger phone font would only push it off screen.
        maxFontSizeMultiplier={1}
        accessibilityLabel={t('reader.bismillahA11y')}
      >
        ﷽
      </ArabicText>
    </View>
  );
}

/** Width of ﷽ in Amiri Quran per unit of font size (measured), with a little air. */
const BISMILLAH_WIDTH = 11.8;

export const Bismillah = memo(BismillahComponent);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: screenPadding,
    marginBottom: spacing.lg,
  },
  text: {
    ...typography.bismillah,
  },
});
