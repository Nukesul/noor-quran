import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { spacing, typography, useColors } from '../../theme';

export type WordState = 'shown' | 'dim' | 'covered';

interface ChainTextProps {
  /** Words grouped by part. */
  parts: string[][];
  /** How each part is drawn; parts past the array's end are not drawn at all. */
  states: WordState[];
  /** Covered words that stay visible as a cue: the first word of the first covered part. */
  cueFirstWord: boolean;
  rtl: boolean;
  reduceMotion: boolean;
}

/**
 * A text laid out word by word, each part drawn as shown, faded or covered.
 * Covered words keep their size, so revealing them moves nothing.
 */
export function ChainText({ parts, states, cueFirstWord, rtl, reduceMotion }: ChainTextProps) {
  let order = 0;
  let cueUsed = false;

  return (
    <View style={[styles.flow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {parts.slice(0, states.length).flatMap((words, partIndex) =>
        words.map((word, wordIndex) => {
          let state = states[partIndex];
          if (state === 'covered' && cueFirstWord && !cueUsed) {
            cueUsed = true;
            state = 'shown';
          }
          const key = `${partIndex}-${wordIndex}`;
          return (
            <ChainWord
              key={key}
              word={word}
              state={state}
              order={state === 'covered' ? 0 : order++}
              rtl={rtl}
              reduceMotion={reduceMotion}
            />
          );
        }),
      )}
    </View>
  );
}

function ChainWord({
  word,
  state,
  order,
  rtl,
  reduceMotion,
}: {
  word: string;
  state: WordState;
  order: number;
  rtl: boolean;
  reduceMotion: boolean;
}) {
  const colors = useColors();
  const shown = useRef(new Animated.Value(state === 'covered' ? 0 : 1)).current;
  const wasCovered = useRef(state === 'covered');

  useEffect(() => {
    if (state === 'covered') {
      shown.setValue(0);
      wasCovered.current = true;
      return;
    }
    if (!wasCovered.current || reduceMotion) {
      shown.setValue(1);
      return;
    }
    wasCovered.current = false;
    Animated.timing(shown, {
      toValue: 1,
      duration: 260,
      delay: Math.min(order, 30) * 70,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [state, order, reduceMotion, shown]);

  const textStyle = rtl ? styles.arabic : styles.latin;

  return (
    <View style={styles.word}>
      <Animated.Text
        style={[
          textStyle,
          {
            color: colors.textPrimary,
            opacity: Animated.multiply(shown, state === 'dim' ? 0.35 : 1),
            transform: [
              { translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) },
            ],
          },
        ]}
      >
        {word}
      </Animated.Text>
      {state === 'covered' && (
        <View style={[styles.cover, { backgroundColor: colors.accentSoft }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flow: {
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.sm + 2,
  },
  word: {
    justifyContent: 'center',
  },
  arabic: {
    ...typography.arabic,
    fontSize: 32,
    lineHeight: 62,
  },
  latin: {
    fontSize: 21,
    lineHeight: 34,
  },
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    marginVertical: spacing.sm,
    borderRadius: 10,
  },
});
