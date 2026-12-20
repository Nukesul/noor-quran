import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Extrapolation,
  interpolate,
  makeMutable,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { noteTakeover, tick } from './motion';

/**
 * Set (on the UI thread) while something inside a screen owns the finger,
 * like the prayer ring being turned: then the screen does not swipe away.
 */
export const fingerTaken = makeMutable(false);

/** How far (share of the width) or how fast (pt/s) a drag must go to leave. */
const LEAVE_SHARE = 0.32;
const LEAVE_SPEED = 650;

/**
 * Drag a screen to the right to go back, from anywhere on it (the very edge is
 * Android's own back gesture). The screen follows the finger one to one, the
 * one beneath shows through and brightens as it is uncovered; let go and it
 * flies off with the speed of the throw, or springs back.
 *
 * Runs on the UI thread (Reanimated + Gesture Handler), so it keeps up with
 * the finger at the phone's full refresh rate.
 */
export function SwipeBack({
  enabled,
  children,
  onStart,
  onCancel,
  onBack,
}: {
  enabled: boolean;
  children: ReactNode;
  /** The drag has begun: show what is underneath. */
  onStart: () => void;
  onCancel: () => void;
  /** The screen has gone: switch to the one beneath, with no entrance of its own. */
  onBack: () => void;
}) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);

  const pan = Gesture.Pan()
    .enabled(enabled)
    // Clearly sideways and to the right before it takes over; up and down
    // stays scrolling.
    .activeOffsetX(18)
    .failOffsetX(-12)
    .failOffsetY([-14, 14])
    .onTouchesMove((_event, manager) => {
      if (fingerTaken.value) manager.fail();
    })
    .onStart(() => {
      runOnJS(noteTakeover)();
      runOnJS(onStart)();
    })
    .onUpdate((event) => {
      x.value = Math.max(0, event.translationX);
    })
    .onEnd((event) => {
      const leave =
        (x.value > width * LEAVE_SHARE && event.velocityX > -200) || event.velocityX > LEAVE_SPEED;
      if (leave) {
        // Faster throws leave faster; never slower than a quick slide.
        const remaining = width - x.value;
        const duration = Math.max(
          110,
          Math.min(240, (remaining / Math.max(event.velocityX, 1)) * 1000),
        );
        x.value = withTiming(width, { duration }, (finished) => {
          if (finished) {
            runOnJS(tick)('select');
            runOnJS(onBack)();
          }
        });
      } else {
        x.value = withSpring(0, { damping: 22, stiffness: 320, velocity: event.velocityX }, () => {
          runOnJS(onCancel)();
        });
      }
    });

  const moving = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
    shadowOpacity: interpolate(x.value, [0, 40], [0, 0.35], Extrapolation.CLAMP),
  }));
  // While dragged, the screen beneath starts dimmed and brightens as it is
  // uncovered; at rest there is nothing here at all.
  const dim = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [0, 1, width], [0, 0.45, 0], Extrapolation.CLAMP),
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dim]} />
      <GestureDetector gesture={pan}>
        <Reanimated.View style={[StyleSheet.absoluteFill, styles.page, moving]}>
          {children}
        </Reanimated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: '#000' },
  page: {
    shadowColor: '#000',
    shadowOffset: { width: -6, height: 0 },
    shadowRadius: 16,
    elevation: 0,
  },
});
