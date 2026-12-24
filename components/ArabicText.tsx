import { StyleSheet, Text, useWindowDimensions, type TextProps } from 'react-native';

import { arabicRoom, typography } from '../theme';

interface ArabicTextProps extends TextProps {
  /**
   * A name or a word that sits in a row, a chip or a ring: the room for its
   * marks is added without moving anything around it. Without this, running
   * text keeps a little more air underneath.
   */
  inline?: boolean;
}

/**
 * Every Arabic text on screen goes through here.
 *
 * Android draws a text only inside its own box, and the box ends with the last
 * line. At our leading that cut the kasra, the dots of ي and the small meem off
 * the last line, the pause marks off the first, and a sliver at the sides — in the Quran a lost vowel
 * is a different reading. So the box is made as tall as the deepest and highest
 * marks of the font need (theme: arabicRoom); the leading itself is unchanged.
 *
 * Only for the outer text: spans inside it stay plain `Text`.
 */
export function ArabicText({
  inline = false,
  style,
  maxFontSizeMultiplier,
  ...rest
}: ArabicTextProps) {
  const { fontScale } = useWindowDimensions();
  const flat = StyleSheet.flatten(style) ?? {};
  const fontSize = flat.fontSize ?? typography.arabic.fontSize;
  // The phone's own font size enlarges the glyphs but not the padding.
  const scale = maxFontSizeMultiplier ? Math.min(fontScale, maxFontSizeMultiplier) : fontScale;
  const room = arabicRoom(fontSize * scale, (flat.lineHeight ?? fontSize * 2) * scale);

  type Side = 'marginTop' | 'marginBottom' | 'marginLeft' | 'marginRight';
  const own = (side: Side) => {
    const axis =
      side === 'marginTop' || side === 'marginBottom' ? flat.marginVertical : flat.marginHorizontal;
    const value = flat[side] ?? axis ?? flat.margin ?? 0;
    return typeof value === 'number' ? value : 0;
  };

  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        style,
        {
          paddingTop: room.top,
          paddingBottom: room.bottom,
          paddingHorizontal: room.side,
          marginTop: own('marginTop') - room.top,
          marginBottom: own('marginBottom') - (inline ? room.bottom : room.rare),
          marginLeft: own('marginLeft') - room.side,
          marginRight: own('marginRight') - room.side,
        },
      ]}
    />
  );
}
