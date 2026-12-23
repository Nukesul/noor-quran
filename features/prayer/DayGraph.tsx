import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { noteTakeover, tick, useReduceMotion } from '../../components/motion';
import { fingerTaken } from '../../components/SwipeBack';
import { useTranslation } from '../../locales';
import {
  HORIZON,
  instantAt,
  lineOf,
  PLACE,
  xOf,
  yOf,
  type Graph,
} from '../../services/prayer/dayGraph';
import {
  PRAYERS,
  type DayTime,
  type ForbiddenKind,
  type PrayerName,
  type Span,
} from '../../services/prayer/prayerTimes';
import { prayerColors, tabular, useTheme } from '../../theme';
import { clock } from './format';

/** Under the line stand the names. */
const FOOT = 194;
const NAMES = 26;
/** The sun's own row, up in the sky, clear of the line. */
const SKY = 17;
const SUN = 34;
/** Where the line down from the sun begins. */
const THREAD = 33;

/** What follows each prayer on the line: the end of its time. */
const ENDS: Record<PrayerName, DayTime | null> = {
  fajr: 'sunrise',
  dhuhr: 'asr',
  asr: 'maghrib',
  maghrib: 'isha',
  isha: null,
};

/** A few still stars: a share of the width, a height, a size. */
const STARS = [
  [0.07, 60, 1.2],
  [0.16, 36, 1],
  [0.22, 88, 1.3],
  [0.64, 30, 1],
  [0.73, 48, 1],
  [0.82, 92, 1.3],
  [0.89, 40, 1],
  [0.96, 74, 1.2],
] as const;

/**
 * The graph of the day: the sun's way over the horizon, each prayer a point on
 * it with its name under it, its time a stretch in its own colour. The sun
 * itself stays up in the sky with the clock beside it; a thin line comes down
 * from it to the exact place of now, so nothing covers the graph. The chosen
 * prayer is lit here and in the list below. A finger along the graph reads any
 * moment of the day.
 */
export function DayGraph({
  graph,
  forbidden,
  now,
  current,
  lit,
  onPick,
  onProbe,
}: {
  graph: Graph;
  forbidden: (Span & { kind: ForbiddenKind })[];
  /** Null on another day: there is no sun on it. */
  now: Date | null;
  /** The prayer whose time it is. */
  current?: PrayerName;
  /** The chosen prayer: the same one is lit in the list. */
  lit: PrayerName;
  onPick: (prayer: PrayerName) => void;
  /** The instant under the finger; null when it leaves. */
  onProbe: (instant: number | null) => void;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const reduce = useReduceMotion();
  const tint = prayerColors(isDark);
  const { width } = graph;
  const place = (name: DayTime) => PLACE[name] * width;
  const sunX = now ? Math.min(Math.max(xOf(graph, now.getTime()), 16), width - 16) : null;
  const orb = isDark ? '#F1E3BD' : '#F3B72E';

  /** The stretches of a prayer's time; the night runs off one edge and in at the other. */
  const spans = (name: PrayerName): [number, number][] => {
    const end = ENDS[name];
    return end
      ? [[place(name), place(end)]]
      : [
          [place(name), width],
          [0, place('fajr')],
        ];
  };

  const ground = useMemo(() => {
    const rise = place('sunrise');
    const set = place('maghrib');
    return (
      <G>
        <Defs>
          <LinearGradient id="day" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={orb} stopOpacity={isDark ? 0.1 : 0.4} />
            <Stop offset="1" stopColor={orb} stopOpacity={isDark ? 0.02 : 0.06} />
          </LinearGradient>
          <LinearGradient id="night" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#5A4FB0" stopOpacity={isDark ? 0.24 : 0.13} />
            <Stop offset="1" stopColor="#5A4FB0" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {isDark &&
          STARS.map(([x, y, r]) => (
            <Circle key={x} cx={x * width} cy={y} r={r} fill={colors.textSecondary} opacity={0.5} />
          ))}
        <Path d={`${lineOf(width, rise, set)}Z`} fill="url(#day)" />
        <Path d={`${lineOf(width, 0, rise)}L0 ${HORIZON}Z`} fill="url(#night)" />
        <Path d={`${lineOf(width, set, width)}L${width} ${HORIZON}Z`} fill="url(#night)" />
        <Line
          x1={0}
          y1={HORIZON}
          x2={width}
          y2={HORIZON}
          stroke={colors.divider}
          strokeWidth={1.5}
        />
        {/* From sunrise to noon there is no prayer: a plain line. */}
        <Path
          d={lineOf(width, rise, place('dhuhr'))}
          fill="none"
          stroke={colors.divider}
          strokeWidth={4}
        />
        {PRAYERS.map((name) =>
          spans(name).map(([from, to]) => (
            <G key={`${name}${from}`} fill="none" strokeWidth={5}>
              <Path d={lineOf(width, from, to)} stroke={colors.background} />
              <Path d={lineOf(width, from, to)} stroke={tint[name]} strokeOpacity={0.42} />
            </G>
          )),
        )}
        {PRAYERS.map((name) => (
          <Line
            key={name}
            x1={place(name)}
            y1={yOf(width, place(name)) + 11}
            x2={place(name)}
            y2={FOOT}
            stroke={colors.textSecondary}
            strokeOpacity={0.45}
            strokeWidth={1.4}
            strokeDasharray={[1, 5]}
            strokeLinecap="round"
          />
        ))}
      </G>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, colors, isDark]);

  // The part of this prayer's time that has gone.
  const gone: [number, number][] =
    current && sunX !== null
      ? sunX >= place(current)
        ? [[place(current), sunX]]
        : [
            [place(current), width],
            [0, sunX],
          ]
      : [];

  // The sun walks to its place once, when the graph appears; then it only creeps.
  const at = useSharedValue(sunX ?? 0);
  const met = useRef(false);
  useEffect(() => {
    if (sunX === null) return;
    if (reduce) at.value = sunX;
    else if (met.current) at.value = withTiming(sunX, { duration: 500 });
    else {
      const begin = sunX > place('sunrise') ? place('sunrise') : 18;
      at.value = begin;
      at.value = withDelay(
        250,
        withTiming(sunX, { duration: 1200, easing: Easing.out(Easing.cubic) }),
      );
    }
    met.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sunX, reduce]);
  const sun = useAnimatedStyle(() => ({ transform: [{ translateX: at.value }] }));
  const here = useAnimatedStyle(() => ({
    transform: [{ translateX: at.value }, { translateY: yOf(width, at.value) }],
  }));
  const thread = useAnimatedStyle(() => ({
    height: Math.max(0, yOf(width, at.value) - 6 - THREAD),
    transform: [{ translateX: at.value }],
  }));

  // A finger along the graph. Up and down still scrolls the page.
  const finger = useSharedValue(-1);
  const minute = useSharedValue(-1);
  const read = (px: number) => onProbe(instantAt(graph, px));
  const end = () => onProbe(null);
  const near = (px: number) => {
    let best: PrayerName = 'fajr';
    for (const name of PRAYERS) {
      if (Math.abs(place(name) - px) < Math.abs(place(best) - px)) best = name;
    }
    tick('select');
    onPick(best);
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-14, 14])
    .onStart(() => {
      fingerTaken.value = true;
      runOnJS(noteTakeover)();
    })
    .onUpdate((event) => {
      const px = Math.min(Math.max(event.x, 6), width - 6);
      finger.value = px;
      // The words change about once per pixel, not once per event.
      if (Math.round(px) !== minute.value) {
        minute.value = Math.round(px);
        runOnJS(read)(px);
      }
    })
    .onFinalize(() => {
      fingerTaken.value = false;
      if (finger.value >= 0) runOnJS(end)();
      finger.value = -1;
      minute.value = -1;
    });
  const touch = Gesture.Tap()
    .maxDistance(10)
    .onEnd((event) => {
      runOnJS(near)(event.x);
    });
  const ruler = useAnimatedStyle(() => ({
    opacity: finger.value < 0 ? 0 : 1,
    transform: [{ translateX: finger.value }],
  }));
  const knob = useAnimatedStyle(() => ({
    opacity: finger.value < 0 ? 0 : 1,
    transform: [{ translateX: finger.value }, { translateY: yOf(width, finger.value) }],
  }));

  const nameSize = Math.min(14, width * 0.035);
  // The clock stands beside the sun, on the side where there is room.
  const clockRight = (sunX ?? 0) < width * 0.72;

  return (
    <View style={{ width, height: FOOT + NAMES }}>
      <GestureDetector gesture={Gesture.Exclusive(pan, touch)}>
        <View style={{ width, height: FOOT + NAMES }} accessible={false}>
          <Svg width={width} height={FOOT}>
            {ground}
            {spans(lit).map(([from, to]) => (
              <Path
                key={from}
                d={lineOf(width, from, to)}
                fill="none"
                stroke={tint[lit]}
                strokeOpacity={lit === current ? 0.45 : 0.9}
                strokeWidth={8}
              />
            ))}
            {gone.map(([from, to]) => (
              <Path
                key={from}
                d={lineOf(width, from, to)}
                fill="none"
                stroke={tint[current as PrayerName]}
                strokeWidth={8}
              />
            ))}
            {forbidden.map((span) => {
              // Ten minutes before noon would hide under the point: they are drawn beside it.
              const from =
                span.kind === 'zenith' ? place('dhuhr') - 17 : xOf(graph, span.start.getTime()) + 3;
              const to =
                span.kind === 'zenith' ? place('dhuhr') - 12 : xOf(graph, span.end.getTime()) - 2;
              return (
                <Path
                  key={span.kind}
                  d={lineOf(width, from, to)}
                  fill="none"
                  stroke={colors.danger}
                  strokeWidth={8}
                  strokeLinecap="round"
                />
              );
            })}
            <Line
              x1={place(lit)}
              y1={yOf(width, place(lit))}
              x2={place(lit)}
              y2={FOOT}
              stroke={tint[lit]}
              strokeWidth={2.5}
            />
            <Circle
              cx={place(lit)}
              cy={yOf(width, place(lit))}
              r={12}
              fill={tint[lit]}
              fillOpacity={0.3}
            />
            {PRAYERS.map((name) => (
              <Circle
                key={name}
                cx={place(name)}
                cy={yOf(width, place(name))}
                r={7}
                fill={tint[name]}
                stroke={colors.background}
                strokeWidth={2.5}
              />
            ))}
            <Circle
              cx={place('sunrise')}
              cy={HORIZON}
              r={4}
              fill={tint.sunrise}
              stroke={colors.background}
              strokeWidth={2}
            />
          </Svg>
          {PRAYERS.map((name) => (
            <Text
              key={name}
              style={[
                styles.name,
                { left: place(name) - 45, fontSize: nameSize, color: colors.textPrimary },
                name === lit && styles.strong,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.06}
            >
              {t(`prayer.${name}`)}
            </Text>
          ))}
          <Reanimated.View
            pointerEvents="none"
            style={[styles.ruler, { backgroundColor: colors.accent }, ruler]}
          />
        </View>
      </GestureDetector>

      {now && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Reanimated.View
            style={[styles.thread, { backgroundColor: colors.textPrimary }, thread]}
          />
          <Reanimated.View
            style={[
              styles.here,
              { backgroundColor: colors.background, borderColor: colors.textPrimary },
              here,
            ]}
          />
          <Reanimated.View style={[styles.sun, sun]}>
            <SunOrMoon moon={isDark} color={orb} />
            <Text
              style={[
                styles.clock,
                tabular,
                clockRight ? styles.clockRight : styles.clockLeft,
                { color: colors.textPrimary },
              ]}
              maxFontSizeMultiplier={1.15}
            >
              {clock(now)}
            </Text>
          </Reanimated.View>
        </View>
      )}
      <Reanimated.View
        pointerEvents="none"
        style={[styles.knob, { backgroundColor: colors.raised, borderColor: colors.accent }, knob]}
      />
    </View>
  );
}

/** The sun with its rays; at night, the moon. */
function SunOrMoon({ moon, color }: { moon: boolean; color: string }) {
  const c = SUN / 2;
  return (
    <Svg width={SUN} height={SUN}>
      {moon ? (
        <Path
          transform={`translate(${c - 13} ${c - 13}) scale(1.08)`}
          d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"
          fill={color}
        />
      ) : (
        <>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <Line
                key={i}
                x1={c + 11 * Math.cos(a)}
                y1={c + 11 * Math.sin(a)}
                x2={c + 15 * Math.cos(a)}
                y2={c + 15 * Math.sin(a)}
                stroke="#E0A21E"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            );
          })}
          <Circle cx={c} cy={c} r={7.5} fill={color} />
        </>
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  ruler: { position: 'absolute', left: -0.75, top: 34, width: 1.5, height: FOOT - 34 },
  knob: {
    position: 'absolute',
    left: -10,
    top: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
  },
  thread: { position: 'absolute', left: -0.8, top: THREAD, width: 1.6, opacity: 0.75 },
  here: {
    position: 'absolute',
    left: -6,
    top: -6,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2.4,
  },
  sun: { position: 'absolute', left: -SUN / 2, top: SKY - SUN / 2, width: SUN, height: SUN },
  clock: {
    position: 'absolute',
    top: 6,
    width: 70,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  clockRight: { left: SUN + 5 },
  clockLeft: { right: SUN + 5, textAlign: 'right' },
  name: { position: 'absolute', top: FOOT, width: 90, lineHeight: 20, textAlign: 'center' },
  strong: { fontWeight: '700' },
});
