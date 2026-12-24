import { Platform, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { ArabicText } from '../../components/ArabicText';

export interface ColorRange {
  start: number;
  end: number;
  color: string;
}

/** The space of Amiri Quran, em. */
const SPACE = 0.292;

/**
 * Arabic text with some ranges coloured. The text stays one string, so the
 * letters keep joining across the colour change.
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
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const parts: { text: string; color?: string }[] = [];
  let at = 0;
  for (const range of sorted) {
    if (range.start < at) continue; // overlapping: the first one wins
    if (range.start > at) parts.push({ text: text.slice(at, range.start) });
    parts.push({ text: text.slice(range.start, range.end), color: range.color });
    at = range.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  const slack = inline && Platform.OS === 'android';
  const { fontSize = 0 } = StyleSheet.flatten(style) ?? {};
  return (
    <ArabicText
      inline={inline}
      style={[style, slack && { textAlign: 'center', marginHorizontal: (-SPACE / 2) * fontSize }]}
      onPress={onPress}
    >
      {parts.map((part, index) => (
        <Text key={index} style={part.color ? { color: part.color } : undefined}>
          {part.text}
        </Text>
      ))}
      {slack ? ' ' : null}
    </ArabicText>
  );
}
