import { Platform, StyleSheet, Text, useWindowDimensions, type TextProps } from 'react-native';

import { arabicRoom, typography } from '../theme';

/** Takes no room and is not read aloud, but makes a line. */
const EMPTY = '\u200b';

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
 * On Android the room underneath is a line of its own, empty and only as tall
 * as the room. A padding is not enough there: Android draws into it only while
 * the text and its box agree to the pixel, and on screens whose density is not
 * a whole number they often do not — the marks were cut again.
 *
 * Only for the outer text: spans inside it stay plain `Text`.
 */
export function ArabicText({
  inline = false,
  style,
  maxFontSizeMultiplier,
  children,
  ...rest
}: ArabicTextProps) {
  const { fontScale } = useWindowDimensions();
  const flat = StyleSheet.flatten(style) ?? {};
  const fontSize = flat.fontSize ?? typography.arabic.fontSize;
  // The phone's own font size enlarges the glyphs but not the padding.
  const scale = maxFontSizeMultiplier ? Math.min(fontScale, maxFontSizeMultiplier) : fontScale;
  const room = arabicRoom(fontSize * scale, (flat.lineHeight ?? fontSize * 2) * scale);

  const android = Platform.OS === 'android';
  // A text held to one line has none to spare: there the line itself is made taller,
  // by as much over as under. (Held to several, it keeps the padding, which may fail: do not.)
  const held = android && rest.numberOfLines === 1 ? Math.max(room.top, room.bottom) : 0;
  const tail = android && !rest.numberOfLines && room.bottom > 0;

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
          ...(held > 0 && { lineHeight: (flat.lineHeight ?? fontSize * 2) + (2 * held) / scale }),
          paddingTop: held ? 0 : room.top,
          paddingBottom: held || tail ? 0 : room.bottom,
          paddingHorizontal: room.side,
          marginTop: own('marginTop') - (held || room.top),
          marginBottom: own('marginBottom') - (held || (inline ? room.bottom : room.rare)),
          marginLeft: own('marginLeft') - room.side,
          marginRight: own('marginRight') - room.side,
        },
      ]}
    >
      {children}
      {tail && '\n'}
      {tail && <Text style={{ fontSize: 1, lineHeight: room.bottom / scale }}>{EMPTY}</Text>}
    </Text>
  );
}
