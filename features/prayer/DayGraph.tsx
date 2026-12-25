import Feather from '@expo/vector-icons/Feather';
import { useEffect, useRef } from 'react';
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
import Svg, { Circle, Line, Path } from 'react-native-svg';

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
const FOOT = 142;
const NAMES = 26;
/** The hand's label: over the highest point of the line, so it never lies on it. */
const LABEL = { top: 2, width: 90, height: 32 };
const GLYPH = 18;
const DOT = 14;

/** What follows each prayer on the line: the end of its time. */
const ENDS: Record<PrayerName, DayTime | null> = {
  fajr: 'sunrise',
  dhuhr: 'asr',
  asr: 'maghrib',
  maghrib: 'isha',
  isha: null,
};

/**
 * The graph of the day: the sun's way over the horizon, each prayer a point on
 * it with its name under it, its time a stretch in its own colour. A hand
 * comes down from a label with the time — the sun or the moon beside it — and
 * ends in a dot on the line: that is now, to the pixel. What has passed is
 * bright, what is ahead is pale, and nothing ever covers the line. A finger
 * along the graph takes the hand with it and reads any moment of the day.
 */
export function DayGraph({
  graph,
  forbidden,
  now,
  lit,
  onPick,
  onProbe,
  probe,
  halo,
}: {
  graph: Graph;
  forbidden: (Span & { kind: ForbiddenKind })[];
  /** Null on another day: there is no hand on it. */
  now: Date | null;
  /** The chosen prayer: the same one is lit in the list. */
  lit: PrayerName;
  onPick: (prayer: PrayerName) => void;
  /** The instant under the finger; null when it leaves. */
  onProbe: (instant: number | null) => void;
  /** That instant, back again: the label says it. */
  probe: number | null;
  /** The colour behind the line: a rim round the points. */
  halo: string;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const reduce = useReduceMotion();
  const tint = prayerColors(isDark);
  const { width } = graph;
  const place = (name: DayTime) => PLACE[name] * width;
  const nowX = now ? xOf(graph, now.getTime()) : null;
  /** What the label says: the moment under the finger, or now. */
  const shown = probe ?? now?.getTime() ?? null;
  const shownX = shown === null ? 0 : xOf(graph, shown);
  const night = shownX < place('sunrise') || shownX > place('maghrib');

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

  /** A stretch of the line, cut at now: bright behind it, pale ahead. */
  const stretch = (key: string, from: number, to: number, color: string, thick: boolean) => {
    const cut = nowX === null ? to : Math.min(Math.max(nowX, from), to);
    const part = (a: number, b: number, opacity: number) =>
      b - a > 0.5 && (
        <Path
          key={`${key}${a}`}
          d={lineOf(width, a, b)}
          fill="none"
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={thick ? 8 : 5}
        />
      );
    return [part(from, cut, 1), part(cut, to, thick ? 0.55 : 0.4)];
  };

  // The hand walks to its place once, when the graph appears; then it only creeps.
  const at = useSharedValue(nowX ?? 0);
  const met = useRef(false);
  useEffect(() => {
    if (nowX === null) return;
    if (reduce) at.value = nowX;
    else if (met.current) at.value = withTiming(nowX, { duration: 500 });
    else {
      at.value = Math.max(graph.x[0], nowX - width * 0.3);
      at.value = withDelay(
        200,
        withTiming(nowX, { duration: 900, easing: Easing.out(Easing.cubic) }),
      );
    }
    met.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowX, reduce]);
  const dot = useAnimatedStyle(() => ({
    transform: [{ translateX: at.value }, { translateY: yOf(width, at.value) }],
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
  const live = now !== null;
  const hand = useAnimatedStyle(() => {
    const px = finger.value < 0 ? at.value : finger.value;
    return {
      opacity: live || finger.value >= 0 ? 1 : 0,
      height: yOf(width, px) - LABEL.top - LABEL.height / 2,
      transform: [{ translateX: px }],
    };
  });
  // At the edges the label stays on the screen; the hand is always exact.
  const label = useAnimatedStyle(() => {
    const px = finger.value < 0 ? at.value : finger.value;
    return {
      opacity: live || finger.value >= 0 ? 1 : 0,
      transform: [
        { translateX: Math.min(Math.max(px - LABEL.width / 2, 6), width - LABEL.width - 6) },
      ],
    };
  });
  const knob = useAnimatedStyle(() => ({
    opacity: finger.value < 0 ? 0 : 1,
    transform: [{ translateX: finger.value }, { translateY: yOf(width, finger.value) }],
  }));

  const nameSize = Math.min(14.5, width * 0.036);
  return (
    <View style={{ width, height: FOOT + NAMES }}>
      <GestureDetector gesture={Gesture.Exclusive(pan, touch)}>
        <View style={{ width, height: FOOT + NAMES }} accessible={false}>
          <Svg width={width} height={FOOT}>
            <Line
              x1={0}
              y1={HORIZON}
              x2={width}
              y2={HORIZON}
              stroke={colors.textPrimary}
              strokeOpacity={0.16}
              strokeWidth={1.2}
            />
            {PRAYERS.map((name) => (
              <Line
                key={name}
                x1={place(name)}
                y1={yOf(width, place(name)) + 13}
                x2={place(name)}
                y2={FOOT}
                stroke={colors.textPrimary}
                strokeOpacity={0.35}
                strokeWidth={1.2}
                strokeDasharray={[1, 5]}
                strokeLinecap="round"
              />
            ))}
            {/* From sunrise to noon there is no prayer: a plain line. */}
            {stretch('free', place('sunrise'), place('dhuhr'), colors.textSecondary, false)}
            {PRAYERS.map((name) =>
              spans(name).map(([from, to]) =>
                stretch(`${name}${from}`, from, to, tint[name], name === lit),
              ),
            )}
            {forbidden.map((span) => {
              // Ten minutes before noon would hide under the point: they are drawn beside it.
              const from =
                span.kind === 'zenith' ? place('dhuhr') - 22 : xOf(graph, span.start.getTime()) + 3;
              const to =
                span.kind === 'zenith' ? place('dhuhr') - 15 : xOf(graph, span.end.getTime()) - 2;
              return (
                <Path
                  key={span.kind}
                  d={lineOf(width, from, to)}
                  fill="none"
                  stroke={colors.danger}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              );
            })}
            {PRAYERS.map((name) => (
              <Circle
                key={name}
                cx={place(name)}
                cy={yOf(width, place(name))}
                r={name === lit ? 9 : 7}
                fill={tint[name]}
                stroke={halo}
                strokeWidth={2}
              />
            ))}
            <Circle
              cx={place('sunrise')}
              cy={HORIZON}
              r={6}
              fill={tint.sunrise}
              stroke={halo}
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
          <Feather
            name="sunrise"
            size={15}
            color={colors.textSecondary}
            style={[styles.sunrise, { left: place('sunrise') - 7.5 }]}
          />
        </View>
      </GestureDetector>

      <Reanimated.View
        pointerEvents="none"
        style={[styles.hand, { backgroundColor: colors.textPrimary }, hand]}
      />
      {live && (
        <Reanimated.View
          pointerEvents="none"
          style={[styles.dot, { backgroundColor: colors.textPrimary, borderColor: halo }, dot]}
        />
      )}
      <Reanimated.View
        pointerEvents="none"
        style={[styles.knob, { backgroundColor: halo, borderColor: colors.textPrimary }, knob]}
      />
      <Reanimated.View
        pointerEvents="none"
        style={[styles.label, { backgroundColor: colors.textPrimary }, label]}
      >
        <SunOrMoon moon={night} color={colors.background} />
        <Text
          style={[styles.time, tabular, { color: colors.background }]}
          maxFontSizeMultiplier={1.1}
        >
          {shown === null ? '' : clock(new Date(shown))}
        </Text>
      </Reanimated.View>
    </View>
  );
}

/** The sun with its rays; at night, the moon. */
function SunOrMoon({ moon, color }: { moon: boolean; color: string }) {
  const c = GLYPH / 2;
  return (
    <Svg width={GLYPH} height={GLYPH}>
      {moon ? (
        <Path
          transform={`translate(${c - 8.6} ${c - 8.6}) scale(0.72)`}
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
                x1={c + 6.4 * Math.cos(a)}
                y1={c + 6.4 * Math.sin(a)}
                x2={c + 8.2 * Math.cos(a)}
                y2={c + 8.2 * Math.sin(a)}
                stroke={color}
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            );
          })}
          <Circle cx={c} cy={c} r={4.4} fill={color} />
        </>
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  // It begins behind the label, so there is no gap at its round corners.
  hand: { position: 'absolute', left: -1, top: LABEL.top + LABEL.height / 2, width: 2 },
  label: {
    position: 'absolute',
    left: 0,
    top: LABEL.top,
    width: LABEL.width,
    height: LABEL.height,
    borderRadius: LABEL.height / 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 6,
  },
  time: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  dot: {
    position: 'absolute',
    left: -DOT / 2,
    top: -DOT / 2,
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2.5,
  },
  knob: {
    position: 'absolute',
    left: -10,
    top: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
  },
  sunrise: { position: 'absolute', top: FOOT + 4 },
  name: { position: 'absolute', top: FOOT + 2, width: 90, lineHeight: 20, textAlign: 'center' },
  strong: { fontWeight: '700' },
});
