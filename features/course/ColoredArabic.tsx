import { Platform, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { colorPieces, type ColorRange } from '../../services/quran/joining';

/** The space of Amiri Quran, em. */
const SPACE = 0.292;

/**
 * Arabic text with some letters coloured, each still joined to its neighbours
 * (services/quran/joining).
 *
 * Android measures a word cut by colour a little narrower than it then lays it
 * out, and broke مَآ in two lines. A space at the end counts in the width but not
 * in the line, so a single word carries one; the margins take its width back.
 */
export function ColoredArabic({
  text,
  ranges,
  style,
  onPress,
  inline = true,
}: {
  text: string;
  ranges: readonly ColorRange[];
  style: StyleProp<TextStyle>;
  onPress?: () => void;
  /** A word in a chip or a row; false for a whole ayah. */
  inline?: boolean;
}) {
  const slack = inline && Platform.OS === 'android';
  const { fontSize = 0 } = StyleSheet.flatten(style) ?? {};
  return (
    <ArabicText
      inline={inline}
      style={[style, slack && { textAlign: 'center', marginHorizontal: (-SPACE / 2) * fontSize }]}
      onPress={onPress}
    >
      {colorPieces(text, ranges).map((piece, index) => (
        <Text key={index} style={piece.color ? { color: piece.color } : undefined}>
          {piece.text}
        </Text>
      ))}
      {slack ? ' ' : null}
    </ArabicText>
  );
}
