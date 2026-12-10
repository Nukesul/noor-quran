import { useMemo, useRef, type ReactNode } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { isHorizontalIntent } from '../services/gestures/intent';
import { swipeOutcome } from '../services/gestures/swipe';

export interface SwipeHint {
  label: string;
  color: string;
}

interface SwipeCardProps {
  children: ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  /** Shown on the side the card is moving away from, growing as it moves. */
  leftHint?: SwipeHint;
  rightHint?: SwipeHint;
  style?: StyleProp<ViewStyle>;
  reduceMotion?: boolean;
}

/**
 * A card that follows the finger sideways and leaves when pushed far or
 * flicked; otherwise it settles back. It only takes over once the movement is
 * clearly horizontal, so scrolling the text inside it still works.
 *
 * It tilts a little as it moves — like a card lifted off the table — the
 * only depth in an otherwise flat screen.
 */
export function SwipeCard({
  children,
  onSwipeLeft,
  onSwipeRight,
  leftHint,
  rightHint,
  style,
  reduceMotion,
}: SwipeCardProps) {
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(0)).current;
  const handlers = useRef({ onSwipeLeft, onSwipeRight });
  handlers.current = { onSwipeLeft, onSwipeRight };

  const responder = useMemo(() => {
    const settle = () =>
      Animated.spring(x, { toValue: 0, friction: 7, tension: 80, useNativeDriver: true }).start();

    const release = (dx: number, vx: number) => {
      const outcome = swipeOutcome(dx, vx, width);
      const handler =
        outcome === 'left'
          ? handlers.current.onSwipeLeft
          : outcome === 'right'
            ? handlers.current.onSwipeRight
            : undefined;
      if (!handler) {
        settle();
        return;
      }
      if (reduceMotion) {
        x.setValue(0);
        handler();
        return;
      }
      Animated.timing(x, {
        toValue: (outcome === 'left' ? -1 : 1) * width * 1.1,
        duration: 180,
        useNativeDriver: true,
      }).start(() => {
        handler();
        // The next card comes in from the other side.
        x.setValue((outcome === 'left' ? 1 : -1) * width * 0.25);
        Animated.spring(x, { toValue: 0, friction: 8, tension: 70, useNativeDriver: true }).start();
      });
    };

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => isHorizontalIntent(g.dx, g.dy),
      onMoveShouldSetPanResponderCapture: (_, g) => isHorizontalIntent(g.dx, g.dy),
      onPanResponderMove: (_, g) => x.setValue(g.dx),
      onPanResponderRelease: (_, g) => release(g.dx, g.vx),
      onPanResponderTerminate: settle,
      onPanResponderTerminationRequest: () => false,
    });
  }, [x, width, reduceMotion]);

  const rotate = x.interpolate({
    inputRange: [-width, 0, width],
    outputRange: ['-5deg', '0deg', '5deg'],
  });
  const rightOpacity = x.interpolate({
    inputRange: [0, width * 0.3],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const leftOpacity = x.interpolate({
    inputRange: [-width * 0.3, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.wrap, style]}>
      {rightHint && (
        <Animated.View style={[styles.hint, styles.hintLeft, { opacity: rightOpacity }]}>
          <Text style={[styles.hintText, { color: rightHint.color }]}>{rightHint.label}</Text>
        </Animated.View>
      )}
      {leftHint && (
        <Animated.View style={[styles.hint, styles.hintRight, { opacity: leftOpacity }]}>
          <Text style={[styles.hintText, { color: leftHint.color }]}>{leftHint.label}</Text>
        </Animated.View>
      )}
      <Animated.View
        style={[styles.card, { transform: [{ translateX: x }, { rotate }] }]}
        {...responder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  // In a browser a mouse drag would otherwise select the text under it.
  card: Platform.OS === 'web' ? ({ flex: 1, userSelect: 'none' } as ViewStyle) : { flex: 1 },
  hint: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  hintLeft: { left: 8 },
  hintRight: { right: 8 },
  hintText: { fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
});
