import { memo, useMemo } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { annotate } from '../services/text/presentation';
import { useColors } from '../theme';

interface AnnotatedTextProps {
  children: string;
  style?: StyleProp<TextStyle>;
  selectable?: boolean;
  /**
   * Adhkar set the transliteration forward instead: there it is the part the
   * person says, so it takes the accent rather than stepping back.
   */
  emphasizeTranslit?: boolean;
}

/**
 * Translation text with the translator's additions set back.
 *
 * Words in brackets are the translator's, not the source's; they keep their
 * place but take the quieter colour, so the eye reads the meaning first.
 * Transliteration between slashes is set in italics. No word is dropped.
 */
export const AnnotatedText = memo(function AnnotatedText({
  children,
  style,
  selectable,
  emphasizeTranslit,
}: AnnotatedTextProps) {
  const colors = useColors();
  const segments = useMemo(() => annotate(children), [children]);

  return (
    <Text style={style} selectable={selectable}>
      {segments.map((segment, index) =>
        segment.kind === 'plain' ? (
          segment.text
        ) : (
          <Text
            key={index}
            style={
              segment.kind === 'note'
                ? { color: colors.textSecondary }
                : emphasizeTranslit
                  ? { color: colors.accent, fontStyle: 'italic', fontWeight: '600' }
                  : { color: colors.textSecondary, fontStyle: 'italic' }
            }
          >
            {segment.text}
          </Text>
        ),
      )}
    </Text>
  );
});
