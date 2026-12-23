import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, { runOnJS, useAnimatedProps, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { noteTakeover, RollText, tick, useReduceMotion } from '../../components/motion';
import { useTranslation } from '../../locales';
import { fingerTaken } from '../../components/SwipeBack';
import { dialWindows, hourAtPoint, partOfDay, spreadLabels } from '../../services/prayer/dial';
import type { DayTime, PrayerName, Span } from '../../services/prayer/prayerTimes';
import { DAY_TIMES } from '../../services/prayer/prayerTimes';
import { prayerColors, tabular, type, useTheme } from '../../theme';
import { clock } from './format';

/** Width of the ring. */
const RING = 10;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
/** The knob under the finger: moved on the UI thread. */
const KnobCircle = Reanimated.createAnimatedComponent(Circle);

function hoursOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

/**
 * The day as one ring, noon at the top and midnight at the bottom. Each
 * prayer's time is an arc in its own colour, the one of now thick and full;
 * its name and clock time stand outside; red marks the three times not to
 * pray; the sun (or the moon) is "now". In the middle, the prayer of now and
 * how much of its time is left.
 */
export function DayDial({
  size,
  times,
  forbidden,
  now,
  current,
  center,
  scrub,
}: {
  size: number;
  times: Record<DayTime, Date>;
  forbidden: Span[];
  now: Date;
  /** The prayer whose time it is now, if any. */
  current?: PrayerName;
  /** `label` names what the middle shows ("Next prayer"); hidden under a moving finger. */
  center: { label?: string; title: string; time: string; line: string };
  /**
   * Run a finger round the ring to see any moment of the day: which part it
   * is, its time, and how long until it.
   */
  scrub?: {
    name: (part: DayTime) => string;
    until: (at: Date) => string;
  };
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const tint = prayerColors(isDark);
  const reduce = useReduceMotion();
  const draw = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) return;
    // SVG stroke offsets cannot run on the native driver, so the ring is drawn
    // by JavaScript. It starts once the screen has arrived (Scene: 420 ms), so
    // the two never fight over the same frames.
    const run = Animated.timing(draw, {
      toValue: 1,
      duration: 900,
      delay: 440,
      easing: Easing.bezier(0.33, 0, 0.1, 1),
      useNativeDriver: false,
      isInteraction: false,
    });
    run.start();
    return () => run.stop();
  }, [draw, reduce]);

  const c = size / 2;
  // Outside the ring stand the names: the longest of them needs this much room.
  const R = size / 2 - 92;
  const LABEL = R + RING / 2 + 30;
  const circumference = 2 * Math.PI * R;

  const angle = (h: number) => (h / 24) * 2 * Math.PI + Math.PI / 2;
  const point = (h: number, r: number) => ({
    x: c + r * Math.cos(angle(h)),
    y: c + r * Math.sin(angle(h)),
  });
  const arc = (from: number, to: number, r: number) => {
    const span = (to - from + 24) % 24;
    const a = point(from, r);
    const b = point(to, r);
    return `M${a.x} ${a.y} A${r} ${r} 0 ${span > 12 ? 1 : 0} 1 ${b.x} ${b.y}`;
  };
  const arcLength = (from: number, to: number) => (((to - from + 24) % 24) / 24) * circumference;

  const hours = Object.fromEntries(DAY_TIMES.map((name) => [name, hoursOf(times[name])])) as Record<
    DayTime,
    number
  >;
  const nowH = hoursOf(now);
  const windows = dialWindows(hours);
  const labelHours = spreadLabels(
    DAY_TIMES.map((name) => hours[name]),
    1.25,
  );
  const here = point(nowH, R);
  const orb = isDark ? '#F1E3BD' : '#F3BE3C';
  const lowest = Math.max(c + R + RING / 2 + 8, ...labelHours.map((h) => point(h, LABEL).y + 24));
  const height = Math.min(size, Math.ceil(lowest));

  /** A stroke that is drawn along as `draw` goes 0 → 1, starting `lag` of the way in. */
  const drawn = (length: number, lag = 0) => ({
    strokeDasharray: `${length} ${length}`,
    strokeDashoffset: draw.interpolate({
      inputRange: [0, lag, 1],
      outputRange: [length, length, 0],
      extrapolate: 'clamp',
    }),
  });

  const appear = draw.interpolate({
    inputRange: [0.55, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  // The ring itself does not change while a finger runs round it.
  const ring = useMemo(
    () => (
      <Svg width={size} height={height}>
        <Circle cx={c} cy={c} r={R} stroke={colors.divider} strokeWidth={3} fill="none" />
        {/* Each prayer's own time in its own colour, the same as its dot in the list. */}
        {windows.map((w) => {
          const lit = w.prayer === current;
          return (
            <AnimatedPath
              key={w.prayer}
              d={arc(w.from + 0.07, w.to - 0.07, R)}
              stroke={tint[w.prayer]}
              strokeOpacity={lit ? 1 : 0.42}
              strokeWidth={lit ? RING + 4 : RING - 3}
              fill="none"
              {...drawn(arcLength(w.from, w.to), lit ? 0.3 : 0)}
            />
          );
        })}

        {forbidden.map((span, index) => (
          <AnimatedPath
            key={index}
            d={arc(hoursOf(span.start), hoursOf(span.end), R + RING / 2 + 9)}
            stroke={colors.danger}
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
            opacity={appear}
          />
        ))}

        {/* Each time by its name, never by a picture alone. */}
        {DAY_TIMES.map((name, index) => {
          const at = point(labelHours[index], LABEL);
          const strong = name === current;
          const ink = strong ? colors.textPrimary : colors.textSecondary;
          // Beside the ring the words run away from it; over and under it they are centred.
          const side = Math.cos(angle(labelHours[index]));
          const anchor = side > 0.35 ? 'start' : side < -0.35 ? 'end' : 'middle';
          const x = anchor === 'middle' ? at.x : at.x - Math.sign(side) * 14;
          return (
            <G key={name}>
              <SvgText
                x={x}
                y={at.y - 3}
                fontSize={14}
                fontFamily="sans-serif"
                fontWeight={strong ? '700' : '400'}
                fill={ink}
                textAnchor={anchor}
              >
                {t(`prayer.${name}`)}
              </SvgText>
              <SvgText
                x={x}
                y={at.y + 14}
                fontSize={14}
                fontFamily="sans-serif"
                fontWeight={strong ? '700' : '500'}
                fill={ink}
                textAnchor={anchor}
              >
                {clock(times[name])}
              </SvgText>
            </G>
          );
        })}

        {/* Now: the sun on the ring, or at night the moon's pale disc, with a soft halo. */}
        <AnimatedCircle
          cx={here.x}
          cy={here.y}
          r={18}
          fill={orb}
          opacity={draw.interpolate({
            inputRange: [0.7, 1],
            outputRange: [0, 0.3],
            extrapolate: 'clamp',
          })}
        />
        <AnimatedCircle
          cx={here.x}
          cy={here.y}
          r={11}
          fill={orb}
          stroke={colors.background}
          strokeWidth={3}
          opacity={appear}
        />
      </Svg>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [size, height, times, forbidden, now, current, colors, t],
  );

  // Scrubbing: the knob follows the finger on the UI thread; the words in the
  // middle change once a minute of the day.
  const knob = useSharedValue(-1);
  const lastMinute = useSharedValue(-1);
  const [scrubMinute, setScrubMinute] = useState<number | null>(null);
  const lastPart = useRef<string | null>(null);
  const onMinute = (minute: number | null) => {
    setScrubMinute(minute);
    const part = minute === null ? null : partOfDay(hours, minute / 60);
    if (part && lastPart.current && part !== lastPart.current) tick('select');
    lastPart.current = part;
  };
  const band = RING / 2 + 30;
  const scrubGesture = Gesture.Pan()
    .enabled(!!scrub)
    .manualActivation(true)
    .onTouchesDown((event, manager) => {
      const touch = event.changedTouches[0];
      const off = Math.hypot(touch.x - c, touch.y - c) - R;
      // Only a touch on the ring takes it; elsewhere the screen scrolls.
      if (Math.abs(off) < band) {
        fingerTaken.value = true;
        manager.activate();
        runOnJS(noteTakeover)();
      } else manager.fail();
    })
    .onUpdate((event) => {
      const hour = hourAtPoint(event.x - c, event.y - c);
      knob.value = hour;
      const minute = Math.round(hour * 60) % 1440;
      if (minute !== lastMinute.value) {
        lastMinute.value = minute;
        runOnJS(onMinute)(minute);
      }
    })
    .onFinalize(() => {
      fingerTaken.value = false;
      knob.value = -1;
      lastMinute.value = -1;
      runOnJS(onMinute)(null);
    });
  const knobProps = useAnimatedProps(() => {
    const h = knob.value;
    const a = (h / 24) * 2 * Math.PI + Math.PI / 2;
    return { cx: c + R * Math.cos(a), cy: c + R * Math.sin(a), opacity: h < 0 ? 0 : 1 };
  });
  const haloProps = useAnimatedProps(() => {
    const h = knob.value;
    const a = (h / 24) * 2 * Math.PI + Math.PI / 2;
    return { cx: c + R * Math.cos(a), cy: c + R * Math.sin(a), opacity: h < 0 ? 0 : 0.22 };
  });

  // What the middle says: the next prayer, or the moment under the finger.
  let shown = center;
  let red = false;
  if (scrub && scrubMinute !== null) {
    const at = new Date(now);
    at.setHours(Math.floor(scrubMinute / 60), scrubMinute % 60, 0, 0);
    if (at.getTime() < now.getTime()) at.setDate(at.getDate() + 1);
    const hour = scrubMinute / 60;
    red = forbidden.some((span) => {
      const from = hoursOf(span.start);
      const to = hoursOf(span.end);
      return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
    });
    shown = {
      label: undefined,
      title: scrub.name(partOfDay(hours, hour)),
      time: `${String(Math.floor(scrubMinute / 60)).padStart(2, '0')}:${String(scrubMinute % 60).padStart(2, '0')}`,
      line: scrub.until(at),
    };
  }

  return (
    <View style={{ width: size, alignSelf: 'center' }}>
      <GestureDetector gesture={scrubGesture}>
        <View style={{ width: size, height }}>
          {ring}
          <Svg width={size} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
            <KnobCircle r={22} fill={colors.accent} animatedProps={haloProps} />
            <KnobCircle
              r={11}
              fill={colors.raised}
              stroke={colors.accent}
              strokeWidth={3}
              animatedProps={knobProps}
            />
          </Svg>
          <View
            style={[
              // Centred on the ring, not on the trimmed drawing.
              { position: 'absolute', top: 0, left: 0, width: size, height: size },
              styles.center,
              { paddingHorizontal: c - (R - RING / 2 - 18) },
            ]}
            pointerEvents="none"
          >
            {shown.label && (
              <Text
                style={[type.small, styles.soft, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {shown.label}
              </Text>
            )}
            <Text
              style={[type.title, { color: red ? colors.danger : colors.textPrimary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
              maxFontSizeMultiplier={1.2}
            >
              {shown.title}
            </Text>
            <Text
              style={[styles.time, tabular, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.3}
            >
              {shown.time}
            </Text>
            {scrubMinute !== null ? (
              // Under a moving finger the words just change; rolling would blur them.
              <Text
                style={[type.small, styles.soft, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {shown.line}
              </Text>
            ) : (
              <RollText
                value={shown.line}
                style={[type.small, styles.soft, { color: colors.textSecondary }]}
                numberOfLines={1}
              />
            )}
          </View>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  time: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  soft: { textAlign: 'center' },
});
