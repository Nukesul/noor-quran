import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, { runOnJS, useAnimatedProps, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { noteTakeover, RollText, tick, useReduceMotion } from '../../components/motion';
import { useTranslation } from '../../locales';
import { fingerTaken } from '../../components/SwipeBack';
import { dialWindows, hourAtPoint, partOfDay } from '../../services/prayer/dial';
import type { DayTime, PrayerName, Span } from '../../services/prayer/prayerTimes';
import { DAY_TIMES } from '../../services/prayer/prayerTimes';
import { prayerColors, SERIF_FONT, tabular, type, useTheme } from '../../theme';

/** Width of the ring. */
const RING = 8;
/** The lit arc. */
const LIT = 16;
/** The minutes, in hours, that a round end and the gap after it take from an arc. */
const GAP = 0.15;
const LIT_GAP = 0.3;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
/** The knob under the finger: moved on the UI thread. */
const KnobCircle = Reanimated.createAnimatedComponent(Circle);

function hoursOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

/**
 * The day as one ring, noon at the top and midnight at the bottom. Each
 * prayer's time is an arc in its own colour, the same as its dot in the list,
 * with its name beside it. One arc is lit: the prayer the middle speaks of. If
 * that is the prayer of now, the part already gone is full and the rest pale.
 * Red, on the ring itself, are the three times not to pray; between sunrise
 * and noon there is no prayer, only a thin line. The sun (or the moon) is now.
 */
export function DayDial({
  size,
  times,
  forbidden,
  now,
  live,
  current,
  lit,
  center,
  scrub,
  onPick,
}: {
  size: number;
  times: Record<DayTime, Date>;
  forbidden: Span[];
  now: Date;
  /** Is this today's ring? Another day has no sun on it. */
  live: boolean;
  /** The prayer whose time it is now, if any. */
  current?: PrayerName;
  /** The prayer the middle speaks of. */
  lit: PrayerName;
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
  /** A tap on an arc or its name; null for the empty stretch after sunrise. */
  onPick: (prayer: PrayerName | null) => void;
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
  const R = size / 2 - 88;
  const cy = R + 38;
  const height = cy + R + 40;
  const circumference = 2 * Math.PI * R;

  const angle = (h: number) => (h / 24) * 2 * Math.PI + Math.PI / 2;
  const point = (h: number, r: number) => ({
    x: c + r * Math.cos(angle(h)),
    y: cy + r * Math.sin(angle(h)),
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
  const here = point(nowH, R);
  const orb = isDark ? '#F1E3BD' : '#F3BE3C';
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
        <AnimatedPath
          d={arc(hours.sunrise + 0.33 + GAP, hours.dhuhr - 0.17 - GAP, R)}
          stroke={colors.divider}
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
          opacity={appear}
        />
        {windows.map((w) => {
          // The red minutes before sunset are Asr's last: the arc leaves them their place.
          const red = forbidden.find((span) => Math.abs(hoursOf(span.end) - w.to) < 0.02);
          const to = red ? hoursOf(red.start) : w.to;
          if (w.prayer !== lit) {
            return (
              <AnimatedPath
                key={w.prayer}
                d={arc(w.from + GAP, to - GAP, R)}
                stroke={tint[w.prayer]}
                strokeOpacity={0.55}
                strokeWidth={RING}
                strokeLinecap="round"
                fill="none"
                {...drawn(arcLength(w.from, to))}
              />
            );
          }
          const start = w.from + LIT_GAP;
          const end = to - LIT_GAP;
          const going = w.prayer === current;
          const gone = Math.min((nowH - start + 24) % 24, (end - start + 24) % 24);
          const begun = (nowH - w.from + 24) % 24 > LIT_GAP + 0.02;
          return (
            <G key={w.prayer} stroke={tint[w.prayer]} strokeWidth={LIT} fill="none">
              <AnimatedPath
                d={arc(start, end, R)}
                strokeOpacity={going ? 0.38 : 1}
                strokeLinecap="round"
                opacity={appear}
              />
              {going && begun && (
                <AnimatedPath
                  d={arc(start, start + gone, R)}
                  strokeLinecap="round"
                  opacity={appear}
                />
              )}
            </G>
          );
        })}

        {forbidden.map((span, index) => {
          const short = span.end.getTime() - span.start.getTime() < 12 * 60_000;
          const inset = short ? 0.07 : 0.13;
          return (
            <AnimatedPath
              key={index}
              d={arc(hoursOf(span.start) + inset, hoursOf(span.end) - inset, R)}
              stroke={colors.danger}
              strokeWidth={RING}
              strokeLinecap="round"
              fill="none"
              opacity={appear}
            />
          );
        })}

        {/* Each arc by its name. The lit one is named in the middle, large. */}
        {windows.map((w) => {
          if (w.prayer === lit) return null;
          const side = Math.cos(angle(w.mid));
          const beside = Math.abs(side) > 0.3;
          // By the prayer of now stands the sun: its name keeps clear of it.
          const off = beside ? (live && w.prayer === current && side > 0 ? 26 : 19) : 26;
          const at = point(w.mid, R + off);
          return (
            <SvgText
              key={w.prayer}
              x={at.x}
              y={at.y + 5}
              fontSize={14}
              fontFamily="sans-serif"
              fill={colors.textPrimary}
              textAnchor={beside ? (side > 0 ? 'start' : 'end') : 'middle'}
            >
              {t(`prayer.${w.prayer}`)}
            </SvgText>
          );
        })}

        {/* Now: the sun on the ring, or at night the moon's pale disc, with a soft halo. */}
        {live && (
          <G>
            <AnimatedCircle
              cx={here.x}
              cy={here.y}
              r={19}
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
              r={13}
              fill={orb}
              stroke={colors.background}
              strokeWidth={3}
              opacity={appear}
            />
          </G>
        )}
      </Svg>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [size, height, times, forbidden, now, live, current, lit, colors, t],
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
  const pickAt = (hour: number) => {
    const part = partOfDay(hours, hour);
    tick('select');
    onPick(part === 'sunrise' ? null : part);
  };
  const band = 40;
  const scrubGesture = Gesture.Pan()
    .manualActivation(true)
    .onTouchesDown((event, manager) => {
      const touch = event.changedTouches[0];
      const off = Math.hypot(touch.x - c, touch.y - cy) - R;
      // Only a touch on the ring takes it; elsewhere the screen scrolls.
      if (Math.abs(off) < band) {
        fingerTaken.value = true;
        manager.activate();
        runOnJS(noteTakeover)();
      } else manager.fail();
    })
    .onUpdate((event) => {
      const hour = hourAtPoint(event.x - c, event.y - cy);
      knob.value = hour;
      const minute = Math.round(hour * 60) % 1440;
      if (minute !== lastMinute.value) {
        lastMinute.value = minute;
        runOnJS(onMinute)(minute);
      }
    })
    .onEnd((event) => {
      // The finger did not travel: it was a tap on this part of the day.
      if (Math.hypot(event.translationX, event.translationY) < 8) {
        runOnJS(pickAt)(hourAtPoint(event.x - c, event.y - cy));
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
    return { cx: c + R * Math.cos(a), cy: cy + R * Math.sin(a), opacity: h < 0 ? 0 : 1 };
  });
  const haloProps = useAnimatedProps(() => {
    const h = knob.value;
    const a = (h / 24) * 2 * Math.PI + Math.PI / 2;
    return { cx: c + R * Math.cos(a), cy: cy + R * Math.sin(a), opacity: h < 0 ? 0 : 0.22 };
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
      line: live ? scrub.until(at) : '',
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
              { position: 'absolute', top: cy - R, left: 0, width: size, height: 2 * R },
              styles.center,
              { paddingHorizontal: c - (R - LIT / 2 - 10) },
            ]}
            pointerEvents="none"
          >
            {shown.label && (
              <Text
                style={[type.small, styles.label, { color: colors.highlight }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {shown.label}
              </Text>
            )}
            <Text
              style={[
                styles.name,
                // Long names start smaller, before the phone has to squeeze them.
                { fontSize: Math.min(40, R * (shown.title.length > 7 ? 0.29 : 0.35)) },
                { color: red ? colors.danger : colors.textPrimary },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
              maxFontSizeMultiplier={1.1}
            >
              {shown.title}
            </Text>
            <Text
              style={[styles.time, tabular, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.15}
            >
              {shown.time}
            </Text>
            {scrubMinute !== null ? (
              // Under a moving finger the words just change; rolling would blur them.
              <Text
                style={[type.small, styles.soft, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {shown.line}
              </Text>
            ) : (
              <RollText
                value={shown.line}
                style={[type.small, styles.soft, { color: colors.textPrimary }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.1}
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
  label: { textAlign: 'center', fontWeight: '600' },
  name: { fontFamily: SERIF_FONT, fontSize: 40, lineHeight: 50 },
  time: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  soft: { textAlign: 'center' },
});
