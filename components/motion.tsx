/**
 * Motion for the whole app, in one place: how a touch answers, how a screen
 * arrives, how a number changes. Built on React Native's own Animated (no extra
 * package), on the native driver wherever the platform has one.
 *
 * The idea is light, not bounce: a touch lights the spot under the finger the
 * way the moon lights a cloud, screens rise out of the sky's depth, numbers
 * roll like a station board. Everything is short (under half a second) and all
 * of it turns off when the phone asks for less motion.
 */
import * as Haptics from 'expo-haptics';

import { useTheme } from '../theme';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PressableProps,
  type PressableStateCallbackType,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * When a gesture (a swipe back, a finger on the ring) last took the finger
 * over. A press that began before it is no press: lifting the finger after a
 * swipe must not also tap the row the swipe started on.
 */
let takenOverAt = 0;
export function noteTakeover(): void {
  takenOverAt = Date.now();
}

/** The touch light's drawn size; it is scaled to reach the far corner. */
const SPOT = 100;

/** The web has no native animation driver; asking for it only warns. */
export const NATIVE = Platform.OS !== 'web';

/** The house curve: quick to start, long soft landing. */
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

let reduceMotionNow = false;
void AccessibilityInfo.isReduceMotionEnabled()
  .then((value) => {
    reduceMotionNow = value;
  })
  .catch(() => undefined);

/** True when the system asks for less animation. Effects then become instant. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(reduceMotionNow);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        reduceMotionNow = value;
        if (active) setReduce(value);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      reduceMotionNow = value;
      setReduce(value);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduce;
}

/**
 * A short, crisp tick under the finger. On Android the system's own haptic
 * (no vibration motor buzz, no permission); elsewhere the closest match.
 */
export function tick(kind: 'tap' | 'select' | 'confirm' = 'tap') {
  if (Platform.OS === 'android') {
    const type =
      kind === 'confirm'
        ? Haptics.AndroidHaptics.Confirm
        : kind === 'select'
          ? Haptics.AndroidHaptics.Segment_Tick
          : Haptics.AndroidHaptics.Virtual_Key;
    void Haptics.performAndroidHapticsAsync(type).catch(() => undefined);
  } else if (Platform.OS === 'ios') {
    void (
      kind === 'confirm'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.selectionAsync()
    ).catch(() => undefined);
  }
}

interface TapProps extends Omit<PressableProps, 'style' | 'children'> {
  children?: ReactNode;
  /** A style, or (like Pressable) a function of the pressed state. */
  style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
  /** The light that blooms under the finger. By default a soft green by day, moonlight at night. */
  glow?: string;
  /** How much the thing sinks while held. By default by size: a small button more, a wide row barely. */
  sink?: number;
  /** Corner radius of the lit area; the light never spills outside the control. */
  radius?: number;
  haptic?: 'tap' | 'select' | 'confirm' | false;
}

/**
 * Every pressable thing in the app: it sinks a little under the finger and a
 * soft light blooms from the exact spot touched, then fades — the moonlight
 * touch. One look for everything tappable.
 */
export function Tap({
  children,
  style,
  glow,
  sink,
  radius = 16,
  haptic = 'tap',
  onPressIn,
  onPressOut,
  onPress,
  onLayout: onLayoutProp,
  ...rest
}: TapProps) {
  const reduce = useReduceMotion();
  const { isDark } = useTheme();
  const light_ = glow ?? (isDark ? 'rgba(255,236,190,0.22)' : 'rgba(30,122,82,0.16)');
  const [pressed, setPressed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const light = useRef(new Animated.Value(0)).current;
  // The light lives in animated values, not in state: a touch moves it
  // without re-rendering the control (and everything inside it).
  const [lit, setLit] = useState(false);
  const spotX = useRef(new Animated.Value(0)).current;
  const spotY = useRef(new Animated.Value(0)).current;
  const reachScale = useRef(new Animated.Value(1)).current;
  const box = useRef({ w: 0, h: 0 });
  const pressedAt = useRef(0);

  const onLayout = (event: LayoutChangeEvent) => {
    box.current = { w: event.nativeEvent.layout.width, h: event.nativeEvent.layout.height };
    onLayoutProp?.(event);
  };

  const pressIn = (event: GestureResponderEvent) => {
    // A mouse (web) has no touch start: count the press from here, a little early.
    if (Date.now() - pressedAt.current > 2000) pressedAt.current = Date.now() - 100;
    onPressIn?.(event);
    if (typeof style === 'function') setPressed(true);
    if (reduce) return;
    const { locationX, locationY } = event.nativeEvent;
    const { w, h } = box.current;
    const depth = sink ?? (w > 260 ? 0.99 : w > 120 ? 0.97 : 0.92);
    // Big enough to reach the far corner from the touch point.
    const reach = Math.hypot(
      Math.max(locationX, w - locationX),
      Math.max(locationY, h - locationY),
    );
    spotX.setValue(locationX);
    spotY.setValue(locationY);
    reachScale.setValue((reach * 2) / SPOT);
    if (!lit) setLit(true);
    light.setValue(0);
    Animated.parallel([
      Animated.spring(scale, {
        toValue: depth,
        useNativeDriver: NATIVE,
        isInteraction: false,
        speed: 40,
        bounciness: 0,
      }),
      Animated.timing(light, {
        toValue: 1,
        duration: 260,
        easing: EASE_OUT,
        useNativeDriver: NATIVE,
        isInteraction: false,
      }),
    ]).start();
  };

  const pressOut = (event: GestureResponderEvent) => {
    onPressOut?.(event);
    if (typeof style === 'function') setPressed(false);
    if (reduce) return;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: NATIVE,
        isInteraction: false,
        speed: 18,
        bounciness: 6,
      }),
      Animated.timing(light, {
        toValue: 2,
        duration: 420,
        easing: Easing.out(Easing.quad),
        useNativeDriver: NATIVE,
        isInteraction: false,
      }),
    ]).start();
  };

  return (
    <AnimatedPressable
      {...rest}
      onLayout={onLayout}
      // The finger's arrival, before any press delay: what a takeover is measured against.
      onTouchStart={(event) => {
        pressedAt.current = Date.now();
        rest.onTouchStart?.(event);
      }}
      onPressIn={pressIn}
      onPressOut={pressOut}
      // A finger that starts a scroll is not a press: a short wait keeps rows
      // from sinking and lighting up under every swipe.
      unstable_pressDelay={rest.unstable_pressDelay ?? 60}
      onPress={(event: GestureResponderEvent) => {
        if (takenOverAt >= pressedAt.current) return;
        if (haptic) tick(haptic);
        onPress?.(event);
      }}
      android_ripple={null}
      style={[typeof style === 'function' ? style({ pressed }) : style, { transform: [{ scale }] }]}
    >
      {!reduce && lit && (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
        >
          <Animated.View
            style={{
              position: 'absolute',
              left: -SPOT / 2,
              top: -SPOT / 2,
              width: SPOT,
              height: SPOT,
              borderRadius: SPOT / 2,
              backgroundColor: light_,
              opacity: light.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 0.55, 0] }),
              transform: [
                { translateX: spotX },
                { translateY: spotY },
                {
                  scale: Animated.multiply(
                    light.interpolate({ inputRange: [0, 1, 2], outputRange: [0.08, 0.7, 1.05] }),
                    reachScale,
                  ),
                },
              ],
            }}
          />
        </View>
      )}
      {children}
    </AnimatedPressable>
  );
}

/**
 * Arrives from a little below, out of nothing: used down a screen in order
 * (`index`), so content settles like stars coming out one after another.
 */
export function Rise({
  index = 0,
  children,
  style,
  distance = 18,
}: {
  index?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  distance?: number;
}) {
  const reduce = useReduceMotion();
  const value = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const [moving, setMoving] = useState(!reduce);
  useEffect(() => {
    if (reduce) {
      value.setValue(1);
      return;
    }
    const run = Animated.timing(value, {
      toValue: 1,
      duration: 480,
      delay: 60 + index * 50,
      easing: EASE_OUT,
      useNativeDriver: NATIVE,
      isInteraction: false,
    });
    run.start(() => setMoving(false));
    return () => run.stop();
  }, [index, reduce, value]);
  return (
    <Animated.View
      // A GPU picture while it fades in, so the fade does not redraw the text.
      renderToHardwareTextureAndroid={moving}
      style={[
        style,
        {
          opacity: value,
          transform: [
            { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Text that changes by rolling: the old value lifts away, the new one comes up
 * from below — the countdown's minutes, a count of done tasks.
 */
export function RollText({
  value,
  style,
  numberOfLines,
}: {
  value: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState({ now: value, before: null as string | null });
  const progress = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (value === shown.now) return;
    if (reduce) {
      setShown({ now: value, before: null });
      return;
    }
    setShown({ now: value, before: shown.now });
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      easing: EASE_OUT,
      useNativeDriver: NATIVE,
      isInteraction: false,
    }).start(({ finished }) => {
      if (finished) setShown((current) => ({ ...current, before: null }));
    });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.roll}>
      {shown.before !== null && (
        <Animated.Text
          numberOfLines={numberOfLines}
          style={[
            style,
            styles.rollOld,
            {
              opacity: progress.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0] }),
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) },
              ],
            },
          ]}
        >
          {shown.before}
        </Animated.Text>
      )}
      <Animated.Text
        numberOfLines={numberOfLines}
        style={[
          style,
          {
            opacity: progress.interpolate({ inputRange: [0.2, 1], outputRange: [0, 1] }),
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
            ],
          },
        ]}
      >
        {shown.now}
      </Animated.Text>
    </View>
  );
}

/**
 * A whole screen arriving: it rises out of the depth of the sky — a little
 * from below, a little from smaller, out of the dark — while its first
 * moment holds a soft veil of light that clears. Going back, the screen under
 * comes forward the same way, only shorter. `id` changes → it plays again.
 */
export function Scene({
  id,
  back,
  children,
  veil,
  dir = 0,
  still = false,
}: {
  id: string;
  /** Switching tabs: comes in from the side of the tab tapped (1 = from the right). */
  dir?: number;
  /** Already shown (a swipe back revealed it): no entrance at all. */
  still?: boolean;
  /** Returning to this screen: a shorter, quieter arrival. */
  back?: boolean;
  children: ReactNode;
  /** The colour of the light the screen arrives through (the page colour). */
  veil: string;
}) {
  const reduce = useReduceMotion();
  const value = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  // While the screen moves, Android keeps it as one picture on the GPU and
  // only slides and fades that picture, instead of redrawing every star,
  // line of text and path of the sky on every frame.
  const [moving, setMoving] = useState(!reduce && !still);
  useEffect(() => {
    if (reduce || still) {
      value.setValue(1);
      setMoving(false);
      return;
    }
    value.setValue(0);
    setMoving(true);
    const run = Animated.timing(value, {
      toValue: 1,
      // Fast: the screen is there almost before the finger lifts.
      duration: dir ? 240 : back ? 240 : 320,
      easing: EASE_OUT,
      useNativeDriver: NATIVE,
    });
    run.start(() => setMoving(false));
    return () => run.stop();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.fill}>
      <Animated.View
        renderToHardwareTextureAndroid={moving}
        style={[
          styles.fill,
          {
            opacity: value.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.9, 1] }),
            transform: [
              {
                translateX: value.interpolate({
                  inputRange: [0, 1],
                  outputRange: [dir * 42, 0],
                }),
              },
              {
                translateY: value.interpolate({
                  inputRange: [0, 1],
                  outputRange: [dir ? 0 : back ? -10 : 36, 0],
                }),
              },
              {
                scale: value.interpolate({
                  inputRange: [0, 1],
                  outputRange: [dir ? 1 : back ? 1.02 : 0.96, 1],
                }),
              },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
      {!reduce && !still && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: veil,
              opacity: value.interpolate({
                inputRange: [0, 0.55, 1],
                outputRange: [0.85, 0.15, 0],
              }),
            },
          ]}
        />
      )}
    </View>
  );
}

/** A value that runs back and forth for ever (the stars, the moon's glow); still when reduced. */
export function useBreath(duration: number, delay = 0): Animated.Value {
  const reduce = useReduceMotion();
  const value = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    if (reduce) {
      value.setValue(0.5);
      return;
    }
    let loop: Animated.CompositeAnimation | null = null;
    const start = () => {
      loop?.stop();
      loop = Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: duration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: NATIVE,
            // A loop that never ends must not hold up work waiting for calm.
            isInteraction: false,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: duration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: NATIVE,
            // A loop that never ends must not hold up work waiting for calm.
            isInteraction: false,
          }),
        ]),
      );
      loop.start();
    };
    start();
    // Nothing breathes while the app is in the background.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') start();
      else loop?.stop();
    });
    return () => {
      sub.remove();
      loop?.stop();
    };
  }, [delay, duration, reduce, value]);
  return value;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  roll: { overflow: 'hidden' },
  rollOld: { position: 'absolute', left: 0, right: 0, top: 0 },
});
