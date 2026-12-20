import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { RollText, useReduceMotion } from '../../components/motion';
import { GlyphShapes } from '../../components/PrayerGlyph';
import { dialWindows, spreadLabels } from '../../services/prayer/dial';
import type { DayTime, PrayerName, Span } from '../../services/prayer/prayerTimes';
import { DAY_TIMES } from '../../services/prayer/prayerTimes';
import { tabular, type } from '../../theme';
import { clock } from './format';
import { FORBIDDEN_RED, ON_SKY, SKY_GOLD } from './NextPrayerCard';

/** The ring's two halves, drawn on the sky. */
const DAY_ARC = 'rgba(255,246,225,0.55)';
const NIGHT_ARC = 'rgba(175,185,255,0.32)';
const WHITE = '#FFFFFF';
const SOFT = 'rgba(255,255,255,0.78)';

/** Width of the ring. */
const RING = 10;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function hoursOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

/**
 * The day as one ring on the sky, noon at the top and midnight at the bottom:
 * a warm arc while the sun is up, a cool one at night. Each time is a small
 * picture over its clock time outside the ring; the prayer whose time it is
 * now is the moon's gold; red marks the three times not to pray. One white
 * point is "now" — the only one on the screen. In the middle, the next
 * prayer. No numbers and no legend: the ring says it by itself.
 *
 * Opening the screen, the ring draws itself from midnight round, and the gold
 * of the present prayer follows.
 */
export function DayDial({
  size,
  times,
  forbidden,
  now,
  current,
  center,
}: {
  size: number;
  times: Record<DayTime, Date>;
  forbidden: Span[];
  now: Date;
  /** The prayer whose time it is now, if any. */
  current?: PrayerName;
  center: { title: string; time: string; line: string };
}) {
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
  // Outside the ring, each time is a small picture over its clock time.
  const R = size / 2 - 58;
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
  const window = current ? dialWindows(hours).find((w) => w.prayer === current) : undefined;
  const labelHours = spreadLabels(
    DAY_TIMES.map((name) => hours[name]),
    1.25,
  );
  const here = point(nowH, R);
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

  // The day arc starts at sunrise and the night arc at maghrib: both drawn from
  // their starts, the night first (from midnight it is the first to be seen).
  const dayLen = arcLength(hours.sunrise, hours.maghrib);
  const nightLen = arcLength(hours.maghrib, hours.sunrise);
  const goneLen = window ? arcLength(window.from, nowH) : 0;
  const fullLen = window ? arcLength(window.from, window.to) : 0;
  const appear = draw.interpolate({
    inputRange: [0.55, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ width: size, alignSelf: 'center' }}>
      <View style={{ width: size, height }}>
        <Svg width={size} height={height}>
          <AnimatedPath
            d={arc(hours.maghrib, hours.sunrise, R)}
            stroke={NIGHT_ARC}
            strokeWidth={RING}
            fill="none"
            {...drawn(nightLen)}
          />
          <AnimatedPath
            d={arc(hours.sunrise, hours.maghrib, R)}
            stroke={DAY_ARC}
            strokeWidth={RING}
            fill="none"
            {...drawn(dayLen, 0.2)}
          />

          {/* The prayer of now: its whole time faint, the part gone in full gold. */}
          {window && (
            <>
              <AnimatedPath
                d={arc(window.from, window.to, R)}
                stroke={SKY_GOLD}
                strokeOpacity={0.35}
                strokeWidth={RING}
                fill="none"
                {...drawn(fullLen, 0.45)}
              />
              <AnimatedPath
                d={arc(window.from, nowH, R)}
                stroke={SKY_GOLD}
                strokeWidth={RING}
                strokeLinecap="round"
                fill="none"
                {...drawn(goneLen, 0.5)}
              />
            </>
          )}

          {forbidden.map((span, index) => (
            <AnimatedPath
              key={index}
              d={arc(hoursOf(span.start), hoursOf(span.end), R + RING / 2 + 6)}
              stroke={FORBIDDEN_RED}
              strokeWidth={4}
              strokeLinecap="round"
              fill="none"
              opacity={appear}
            />
          ))}

          {/* Where each time begins, its picture and clock time beside it. */}
          {DAY_TIMES.map((name, index) => {
            const dot = point(hours[name], R);
            const at = point(labelHours[index], LABEL);
            const isNow = name === current;
            const prayer = name !== 'sunrise';
            const tint = isNow ? SKY_GOLD : prayer ? WHITE : SOFT;
            return (
              <G key={name}>
                <Circle cx={dot.x} cy={dot.y} r={3.5} fill={WHITE} opacity={prayer ? 1 : 0.7} />
                <GlyphShapes name={name} color={tint} x={at.x - 10} y={at.y - 22} scale={20 / 24} />
                <SvgText
                  x={at.x}
                  y={at.y + 15}
                  fontSize={13}
                  fontFamily="sans-serif"
                  fontWeight="600"
                  fill={tint}
                  textAnchor="middle"
                >
                  {clock(times[name])}
                </SvgText>
              </G>
            );
          })}

          {/* Now: one white point on the ring, with a soft halo. */}
          <AnimatedCircle
            cx={here.x}
            cy={here.y}
            r={18}
            fill={WHITE}
            opacity={draw.interpolate({
              inputRange: [0.7, 1],
              outputRange: [0, 0.18],
              extrapolate: 'clamp',
            })}
          />
          <AnimatedCircle cx={here.x} cy={here.y} r={8} fill={WHITE} opacity={appear} />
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
          <Text
            style={[type.title, ON_SKY]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            maxFontSizeMultiplier={1.2}
          >
            {center.title}
          </Text>
          <Text style={[styles.time, ON_SKY, tabular]} maxFontSizeMultiplier={1.3}>
            {center.time}
          </Text>
          <RollText
            value={center.line}
            style={[type.small, ON_SKY, styles.soft]}
            numberOfLines={1}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  time: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  soft: { color: SOFT, textAlign: 'center' },
});
