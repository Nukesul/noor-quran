import Feather from '@expo/vector-icons/Feather';
import { memo, useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../../components/ArabicText';
import { Tap } from '../../../components/motion';

import { useTranslation } from '../../../locales';
import {
  arabicSize,
  MAX_PROSE_WIDTH,
  MAX_READING_WIDTH,
  screenPadding,
  spacing,
  translationSize,
  typography,
  useColors,
} from '../../../theme';
import type { Verse } from '../../../types/quran';
import { VerseFootnotes } from './VerseFootnotes';
import { AnnotatedText } from '../../../components/AnnotatedText';
import { VerseToolbar, type VerseActions } from './VerseToolbar';

interface VerseItemProps extends VerseActions {
  verse: Verse;
  isSelected: boolean;
  /** Being recited right now. */
  isReciting: boolean;
  /** Saved to bookmarks: a small mark by the ayah number. */
  isBookmarked: boolean;
  onSelect: (verseId: string) => void;
  arabicStep: number;
  translationStep: number;
  /** The phone lies on its side: the number stands beside the Arabic, not on a line of its own. */
  low?: boolean;
}

/**
 * Typography arrives as props rather than from context on purpose.
 *
 * Reading `useReaderSettings()` here would make every mounted verse re-render
 * whenever any reader setting changed — including ones that do not affect it.
 * As props, `memo` compares them and only rows whose presentation actually
 * changed re-render, and scrolling touches none of this at all.
 */
function VerseItemComponent({
  verse,
  isSelected,
  isReciting,
  isBookmarked,
  onSelect,
  onPlay,
  onMemorize,
  onOpenMenu,
  arabicStep,
  translationStep,
  low = false,
}: VerseItemProps) {
  const { t } = useTranslation();
  const colors = useColors();

  const handlePress = useCallback(() => {
    onSelect(verse.id);
  }, [onSelect, verse.id]);

  const arabic = arabicSize(arabicStep);
  const translation = translationSize(translationStep);

  return (
    <View
      style={[
        styles.verse,
        isReciting && { backgroundColor: colors.recitingTint },
        isSelected && { backgroundColor: colors.verseSelected },
      ]}
    >
      {/*
        The tint stays full-bleed while the text sits in a column. Constraining
        the whole row instead would turn a selected verse into an inset card
        floating on the page, which is exactly what the highlight is meant not
        to look like — and on a landscape screen an unconstrained row would run
        Arabic the full width of the display.
      */}
      {isReciting && <View style={[styles.recitingBar, { backgroundColor: colors.accent }]} />}

      <View style={styles.column}>
        {/*
          The toolbar is a sibling of this Pressable, not a child of it —
          nesting it would make every toolbar tap also land on the verse and
          deselect it.
        */}
        <Tap
          onPress={handlePress}
          onLongPress={() => onOpenMenu(verse)}
          delayLongPress={350}
          // No ripple: the selection highlight is the feedback. A ripple would
          // be louder than anything else on the page.
          android_ripple={null}
          accessibilityRole="button"
          accessibilityState={{ selected: isSelected }}
          accessibilityLabel={t('reader.verseA11y', {
            ayah: verse.numberInSurah,
            translation: verse.translation,
          })}
        >
          {/*
            Selection fills the badge rather than tinting the page green. It is
            the one mark on the row small enough to carry the accent at full
            strength without the colour competing with the Quran.
          */}
          <View style={low && styles.lowRow}>
            <View style={[styles.badgeRow, low && styles.lowBadge]}>
              {isBookmarked && (
                <Feather
                  name="bookmark"
                  size={15}
                  color={colors.accent}
                  style={styles.bookmarkMark}
                />
              )}
              <View
                style={[
                  styles.numberBadge,
                  { backgroundColor: colors.accentSoft },
                  // A ring, not a fill, for the ayah being recited: present, quiet.
                  isReciting && { borderWidth: 1.5, borderColor: colors.accent },
                  isSelected && { backgroundColor: colors.accent },
                ]}
              >
                <Text
                  style={[
                    styles.numberText,
                    { color: colors.accent },
                    isSelected && { color: colors.background },
                  ]}
                >
                  {/* Plain digits: many readers do not know ٤ as 4. The mushaf view keeps ۝٤. */}
                  {verse.numberInSurah}
                </Text>
              </View>
            </View>

            <View style={low && styles.lowArabic}>
              <ArabicText style={[styles.arabic, arabic, { color: colors.textPrimary }]}>
                {verse.arabic}
              </ArabicText>
            </View>
          </View>

          <AnnotatedText
            style={[
              styles.translation,
              translation,
              // Darker than the labels around it: the translation is read, not
              // glanced at, and secondary grey tired the eye over a whole surah.
              { color: colors.textPrimary, opacity: 0.8 },
            ]}
          >
            {verse.translation}
          </AnnotatedText>
        </Tap>

        {/*
          Siblings of the Pressable, not children: nested, every tap on them
          would also land on the verse and toggle its selection.
        */}
        {verse.footnotes && <VerseFootnotes footnotes={verse.footnotes} textSize={translation} />}

        {isSelected && (
          <VerseToolbar
            verse={verse}
            onPlay={onPlay}
            onMemorize={onMemorize}
            onOpenMenu={onOpenMenu}
          />
        )}
      </View>
    </View>
  );
}

/**
 * Memoized so that selecting one verse does not re-render the rest of the
 * surah — Al-Baqarah has 286 verses and this list will carry all of them.
 */
export const VerseItem = memo(VerseItemComponent);

const styles = StyleSheet.create({
  verse: {
    // 18 inside / 8 between gives ~44pt of air between verses. The inner
    // padding stays larger than the outer margin so a selected verse reads as
    // one settled block rather than as text crowded by its own highlight.
    // Tighter than before: the eye travels number → Arabic → translation as
    // one unit, and the gaps between ayahs carry the separation.
    paddingVertical: spacing.md,
    marginBottom: spacing.xs,
    backgroundColor: 'transparent',
  },
  column: {
    width: '100%',
    maxWidth: MAX_READING_WIDTH,
    alignSelf: 'center',
    // Matches the Book-mode page, so switching modes does not shift the margin
    // the text is measured against.
    paddingHorizontal: screenPadding + spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    // A pause mark over the first word reaches this high.
    marginBottom: spacing.sm + 2,
  },
  lowRow: { flexDirection: 'row-reverse', columnGap: spacing.md },
  // On the first line of the Arabic, whatever its size.
  lowBadge: { marginTop: spacing.md, marginBottom: 0, alignItems: 'flex-start' },
  lowArabic: { flex: 1 },
  bookmarkMark: {
    marginRight: spacing.sm,
  },
  recitingBar: {
    position: 'absolute',
    left: 0,
    top: spacing.md,
    bottom: spacing.md,
    width: 3,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
    opacity: 0.7,
  },
  numberBadge: {
    minWidth: 34,
    minHeight: 34,
    paddingHorizontal: 5,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: {
    ...typography.verseNumber,
  },
  arabic: {
    ...typography.arabic,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  translation: {
    ...typography.translation,
    maxWidth: MAX_PROSE_WIDTH,
    marginTop: spacing.sm,
  },
});
