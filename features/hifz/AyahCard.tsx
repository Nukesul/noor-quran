import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { spacing, typography, useColors } from '../../theme';
import type { Verse } from '../../types/quran';
import { splitWords, wordsToHide } from './words';

/** Delay between one word appearing and the next when an ayah is revealed. */
const REVEAL_STAGGER_MS = 110;
const REVEAL_DURATION_MS = 280;

interface AyahCardProps {
  verse: Verse;
  /** Recall hides words; Listen and Repeat show everything. */
  hideWords: boolean;
  /** Recall after "Check": the hidden words come back. */
  revealed: boolean;
  /**
   * Long ayahs are recalled in growing parts: only the first `visibleCount`
   * words are drawn, and all but the first of them are hidden.
   */
  visibleCount?: number;
  /** The recitation is playing: the card shows a quiet outline. */
  isPlaying: boolean;
  reduceMotion: boolean;
  hiddenWordLabel: string;
  /** Recall keeps the meaning back until asked for. */
  hideTranslation?: boolean;
  onShowTranslation?: () => void;
  showTranslationLabel?: string;
}

/**
 * One ayah, large, with room around it.
 *
 * Words are laid out whether or not they are hidden, so revealing never moves
 * anything: a hidden word is covered by a soft block the size of the word, and
 * "Check" fades the block out and the word in, right to left, in reading order.
 * The Arabic string itself is only split on spaces and never altered.
 */
export function AyahCard({
  verse,
  hideWords,
  revealed,
  visibleCount,
  isPlaying,
  reduceMotion,
  hiddenWordLabel,
  hideTranslation,
  onShowTranslation,
  showTranslationLabel,
}: AyahCardProps) {
  const colors = useColors();

  const words = useMemo(() => splitWords(verse.arabic), [verse.arabic]);
  const shownWords = visibleCount ? words.slice(0, visibleCount) : words;
  const hidden = useMemo(
    () =>
      new Set(
        !hideWords
          ? []
          : visibleCount
            ? Array.from({ length: Math.max(0, visibleCount - 1) }, (_, i) => i + 1)
            : wordsToHide(words.length),
      ),
    [hideWords, visibleCount, words.length],
  );

  // Outline while the recitation plays. Opacity only, so it runs natively.
  const glow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(glow, {
      toValue: isPlaying ? 1 : 0,
      duration: reduceMotion ? 0 : 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [glow, isPlaying, reduceMotion]);

  return (
    <View
      style={[styles.card, { borderColor: colors.divider, backgroundColor: colors.background }]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.outline, { borderColor: colors.accent, opacity: glow }]}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* row-reverse: the first word sits at the right edge, as Arabic is read. */}
        <View style={styles.words}>
          {shownWords.map((word, index) => (
            <Word
              key={index}
              word={word}
              isHidden={hidden.has(index)}
              revealed={revealed}
              revealOrder={index}
              reduceMotion={reduceMotion}
              hiddenWordLabel={hiddenWordLabel}
            />
          ))}
        </View>

        {hideTranslation ? (
          <Pressable
            onPress={onShowTranslation}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [styles.showTranslation, pressed && { opacity: 0.5 }]}
          >
            <Text style={[styles.showTranslationText, { color: colors.textSecondary }]}>
              {showTranslationLabel}
            </Text>
          </Pressable>
        ) : (
          <Text style={[styles.translation, { color: colors.textSecondary }]}>
            {verse.translation}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

interface WordProps {
  word: string;
  isHidden: boolean;
  revealed: boolean;
  revealOrder: number;
  reduceMotion: boolean;
  hiddenWordLabel: string;
}

function Word({ word, isHidden, revealed, revealOrder, reduceMotion, hiddenWordLabel }: WordProps) {
  const colors = useColors();

  // 0 = covered, 1 = shown. Visible words start at 1 and never animate.
  const shown = useRef(new Animated.Value(isHidden ? 0 : 1)).current;

  useEffect(() => {
    if (!isHidden) {
      shown.setValue(1);
      return;
    }

    if (!revealed) {
      shown.setValue(0);
      return;
    }

    Animated.timing(shown, {
      toValue: 1,
      duration: reduceMotion ? 0 : REVEAL_DURATION_MS,
      delay: reduceMotion ? 0 : revealOrder * REVEAL_STAGGER_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isHidden, revealed, revealOrder, reduceMotion, shown]);

  const lift = shown.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  const coverOpacity = shown.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <View
      style={styles.word}
      accessible={isHidden && !revealed}
      accessibilityLabel={isHidden && !revealed ? hiddenWordLabel : undefined}
    >
      <Animated.Text
        style={[
          styles.arabic,
          { color: colors.textPrimary, opacity: shown, transform: [{ translateY: lift }] },
        ]}
      >
        {word}
      </Animated.Text>

      {isHidden && (
        <Animated.View
          pointerEvents="none"
          style={[styles.cover, { backgroundColor: colors.accentSoft, opacity: coverOpacity }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  showTranslation: { alignSelf: 'center', minHeight: 40, justifyContent: 'center' },
  showTranslationText: { fontSize: 15, textDecorationLine: 'underline' },
  card: {
    flex: 1,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  outline: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 24,
    borderWidth: 2,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  words: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.md,
    marginBottom: spacing.xl,
  },
  word: {
    justifyContent: 'center',
  },
  arabic: {
    ...typography.arabic,
    // Bigger than the Reader: this card holds one ayah and nothing else.
    fontSize: 38,
    lineHeight: 72,
    textAlign: 'center',
  },
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    marginVertical: spacing.sm,
    borderRadius: 12,
  },
  translation: {
    ...typography.translation,
    fontSize: 18,
    lineHeight: 28,
    textAlign: 'center',
  },
});
