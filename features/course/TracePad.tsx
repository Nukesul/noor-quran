import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, { runOnJS, useAnimatedProps, useSharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { fingerTaken } from '../../components/SwipeBack';
import { useTranslation } from '../../locales';
import { centeredArabic, spacing, useColors } from '../../theme';
import { SmallButton } from '../study/buttons';

const Trail = Reanimated.createAnimatedComponent(Path);

/**
 * A letter to go over with a finger. Grown-ups who had never read Arabic learned
 * its letters best by writing them (PMC8641140), so every letter of the course is
 * written once. Nothing is judged: the pale letter is the guide, the hand learns
 * the shape.
 */
export function TracePad({ char }: { char: string }) {
  const { t } = useTranslation();
  const colors = useColors();
  const [height, setHeight] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const trail = useSharedValue('');

  const pan = Gesture.Pan()
    .minDistance(0)
    .maxPointers(1)
    .onBegin((event) => {
      fingerTaken.value = true;
      // A touch without a move is a dot: half of the letters have them.
      trail.value += `M${event.x.toFixed(1)} ${event.y.toFixed(1)}l0.1 0`;
      runOnJS(setDrawn)(true);
    })
    .onUpdate((event) => {
      trail.value += `L${event.x.toFixed(1)} ${event.y.toFixed(1)}`;
    })
    .onFinalize(() => {
      fingerTaken.value = false;
    });
  const line = useAnimatedProps(() => ({ d: trail.value || 'M-9 -9' }));

  // The tallest letters reach 1.4 of their size, with room left for the hand.
  const size = Math.min(190, Math.max(0, height - spacing.lg) / 1.4);
  return (
    <View style={styles.wrap}>
      <GestureDetector gesture={pan}>
        <View
          style={[styles.pad, { backgroundColor: colors.surface }]}
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
          accessibilityLabel={t('course.write')}
        >
          {size > 0 && (
            <Text
              allowFontScaling={false}
              style={[
                centeredArabic(size, 'letter', char),
                { color: colors.accent, opacity: 0.28 },
              ]}
            >
              {char}
            </Text>
          )}
          <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
            <Trail
              animatedProps={line}
              stroke={colors.accent}
              strokeWidth={11}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </Svg>
        </View>
      </GestureDetector>
      <View style={[styles.clear, !drawn && styles.hidden]}>
        <SmallButton
          icon="rotate-ccw"
          label={t('course.writeAgain')}
          onPress={() => {
            trail.value = '';
            setDrawn(false);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 200, maxHeight: 340, rowGap: spacing.sm },
  pad: {
    flex: 1,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  clear: { alignItems: 'center' },
  hidden: { opacity: 0 },
});
