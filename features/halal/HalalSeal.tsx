import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Reanimated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { G, Rect } from 'react-native-svg';

import { useReduceMotion } from '../../components/motion';
import { useColors } from '../../theme';
import { ScanIcon } from './ScanIcon';

export const SEAL = 54;

/** Two squares, one turned: the eight-pointed star of the old seals. */
function Star() {
  return (
    <>
      <Rect x={9} y={9} width={46} height={46} rx={4} />
      <Rect x={9} y={9} width={46} height={46} rx={4} transform="rotate(45 32 32)" />
    </>
  );
}

/**
 * The seal that opens "Is it halal?". A thin light runs down the viewfinder
 * once, when the app opens, to say what the button does; after that it is still.
 */
export function HalalSeal() {
  const colors = useColors();
  const reduce = useReduceMotion();
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    sweep.value = withDelay(
      700,
      withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
    );
  }, [reduce, sweep]);

  const line = useAnimatedStyle(() => ({
    opacity: interpolate(sweep.value, [0, 0.2, 0.8, 1], [0, 1, 1, 0]),
    transform: [{ translateY: interpolate(sweep.value, [0, 1], [-9, 9]) }],
  }));

  return (
    <View style={styles.seal}>
      <Svg width={SEAL} height={SEAL} viewBox="0 0 64 64" style={StyleSheet.absoluteFill}>
        {/* A rim of the page's own colour keeps the star apart from what scrolls under it. */}
        <G
          fill={colors.background}
          stroke={colors.background}
          strokeWidth={9}
          strokeLinejoin="round"
        >
          <Star />
        </G>
        <G fill={colors.accent}>
          <Star />
        </G>
      </Svg>
      <View style={styles.icon}>
        <ScanIcon size={25} color={colors.onAccent} />
      </View>
      <Reanimated.View
        pointerEvents="none"
        style={[styles.line, { backgroundColor: colors.onAccent }, line]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  seal: { width: SEAL, height: SEAL, alignItems: 'center', justifyContent: 'center' },
  // Positioned, so that it stands over the star and not under it.
  icon: { position: 'absolute' },
  line: {
    position: 'absolute',
    left: 16.5,
    right: 16.5,
    top: SEAL / 2 - 1,
    height: 2,
    borderRadius: 1,
  },
});
