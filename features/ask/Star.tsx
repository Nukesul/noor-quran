import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Reanimated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '../../components/motion';
import { prayerColors, useTheme } from '../../theme';

/**
 * The app's eight-pointed star. Opening, one square turns out of the other;
 * searching, the two turn against each other; otherwise it is still.
 */
export function Star({ size, mode }: { size: number; mode: 'open' | 'think' | 'still' }) {
  const { colors, isDark } = useTheme();
  const reduce = useReduceMotion();
  const first = useSharedValue(0);
  const second = useSharedValue(mode === 'open' && !reduce ? 0 : 45);

  useEffect(() => {
    if (reduce || mode === 'still') return;
    if (mode === 'open') {
      second.value = withDelay(
        160,
        withTiming(45, { duration: 700, easing: Easing.bezier(0.3, 1.4, 0.5, 1) }),
      );
      return;
    }
    const turn = { duration: 2400, easing: Easing.linear };
    first.value = withRepeat(withTiming(360, turn), -1);
    second.value = withRepeat(withTiming(45 - 360, turn), -1);
    return () => {
      cancelAnimation(first);
      cancelAnimation(second);
    };
  }, [mode, reduce, first, second]);

  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${first.value}deg` }] }));
  const b = useAnimatedStyle(() => ({ transform: [{ rotate: `${second.value}deg` }] }));
  const square = {
    backgroundColor: prayerColors(isDark).asr,
    borderRadius: size * 0.05,
    left: size * 0.17,
    top: size * 0.17,
    width: size * 0.66,
    height: size * 0.66,
  };
  return (
    <View
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Reanimated.View style={[styles.square, square, a]} />
      <Reanimated.View style={[styles.square, square, b]} />
      <View
        style={[
          styles.square,
          {
            left: size * 0.4,
            top: size * 0.4,
            width: size * 0.2,
            height: size * 0.2,
            borderRadius: size * 0.1,
            backgroundColor: colors.background,
            opacity: 0.7,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({ square: { position: 'absolute' } });
