import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { isArabicText } from '../services/memo/parts';
import { ARABIC_FONT } from '../theme';
import { ArabicText } from './ArabicText';

/**
 * A name the person gave, in whatever letters: an Arabic one is set in the
 * Quran's font, with the room its marks need.
 */
export function NameText({
  children,
  style,
  lines = 1,
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  /** Of a name in other letters; an Arabic one always takes a single line. */
  lines?: number;
}) {
  return isArabicText(children) ? (
    <ArabicText inline numberOfLines={1} style={[style, styles.arabic]}>
      {children}
    </ArabicText>
  ) : (
    <Text style={style} numberOfLines={lines}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  arabic: { fontFamily: ARABIC_FONT, fontSize: 22, lineHeight: 36, fontWeight: 'normal' },
});
