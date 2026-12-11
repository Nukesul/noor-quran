import { Text, type StyleProp, type TextStyle } from 'react-native';

export interface ColorRange {
  start: number;
  end: number;
  color: string;
}

/**
 * Arabic text with some ranges coloured. The text stays one string, so the
 * letters keep joining across the colour change.
 */
export function ColoredArabic({
  text,
  ranges,
  style,
  onPress,
}: {
  text: string;
  ranges: readonly ColorRange[];
  style: StyleProp<TextStyle>;
  onPress?: () => void;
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
  return (
    <Text style={style} onPress={onPress}>
      {parts.map((part, index) => (
        <Text key={index} style={part.color ? { color: part.color } : undefined}>
          {part.text}
        </Text>
      ))}
    </Text>
  );
}
