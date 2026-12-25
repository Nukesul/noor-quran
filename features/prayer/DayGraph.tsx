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
import Feather from '@expo/vector-icons/Feather';

import { noteTakeover, tick, useReduceMotion } from '../../components/motion';
import { fingerTaken } from '../../components/SwipeBack';
import { useTranslation } from '../../locales';
import {
  asideOf,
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
import { tabular, useTheme, type SkyColors } from '../../theme';
import { clock } from './format';

/** What ends each prayer's time. */
const AFTER: Record<Exclude<PrayerName, 'isha'>, DayTime> = {
  fajr: 'sunrise',
  dhuhr: 'asr',
  asr: 'maghrib',
  maghrib: 'isha',
};

/** The way of the sun, and under it the five names: SkyHead's near range begins between them. */
const FOOT = 138;
const NAMES = 24;
/** The sun with its glow. */
const BODY = 52;
/** The time over the sun. */
const LABEL = { width: 56, height: 26, up: 46, reach: 27 };

/**
 * The day in one picture: the sun goes over the mountains, and under its way
 * stand the names of the five prayers, each beneath its own point; their hours
 * are in the large rows below. The sun is now, to the pixel, with the time over
 * it; at night it is the moon. The time of the prayer that lasts is a bright
 * stretch: what of it has gone is full, what is left is paler. Only the times
 * not to pray are red. The sun can be drawn along its way with a finger, and the
 * words above then tell of that moment.
 */
export function DayGraph({
  graph,
  forbidden,
  now,
  lit,
  lasts,
  sky,
  onPick,
  onProbe,
  probe,
}: {
  graph: Graph;
  forbidden: readonly (Span & { kind: ForbiddenKind })[];
  now: Date;
  lit?: PrayerName;
  /** The prayer whose time it is right now. */
  lasts?: PrayerName;
  sky: SkyColors;
  onPick: (prayer: PrayerName) => void;
  /** The instant under the finger; null when it leaves. */
  onProbe: (instant: number | null) => void;
  /** That instant, back again. */
  probe: number | null;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const { width } = graph;
  const place = (name: DayTime) => PLACE[name] * width;
  const nowX = xOf(graph, now.getTime());
  const shownX = probe === null ? nowX : xOf(graph, probe);
  const night = shownX < place('sunrise') || shownX > place('maghrib');

  // The sun walks to its place once, when the graph appears; then it only creeps.
  const at = useSharedValue(reduce ? nowX : Math.max(graph.x[0], nowX - width * 0.3));
  const met = useRef(false);
  useEffect(() => {
    if (reduce) at.value = nowX;
    else if (met.current) at.value = withTiming(nowX, { duration: 500 });
    else
      at.value = withDelay(
        200,
        withTiming(nowX, { duration: 900, easing: Easing.out(Easing.cubic) }),
      );
    met.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowX, reduce]);

  // A finger along the way of the sun. Up and down still scrolls the page.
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
      if (finger.value >= 0) {
        // It goes home from where the finger left it.
        const back = at.value;
        at.value = finger.value;
        at.value = withTiming(back, { duration: 400, easing: Easing.out(Easing.cubic) });
        runOnJS(end)();
      }
      finger.value = -1;
      minute.value = -1;
    });
  const touch = Gesture.Tap()
    .maxDistance(10)
    .onEnd((event) => {
      runOnJS(near)(event.x);
    });
  const body = useAnimatedStyle(() => {
    const px = finger.value < 0 ? at.value : finger.value;
    return { transform: [{ translateX: px }, { translateY: yOf(width, px) }] };
  });
  // At the edges the label stays on the screen; the sun is always exact.
  const label = useAnimatedStyle(() => {
    const px = finger.value < 0 ? at.value : finger.value;
    const left = px - LABEL.width / 2 + asideOf(width, px, LABEL.reach);
    return {
      transform: [
        { translateX: Math.min(Math.max(left, 6), width - LABEL.width - 6) },
        { translateY: yOf(width, px) - LABEL.up },
      ],
    };
  });

  const way = (
    key: string,
    from: number,
    to: number,
    color: string,
    opacity: number,
    thick: number,
  ) =>
    to - from > 0.5 && (
      <Path
        key={key}
        d={lineOf(width, from, to)}
        fill="none"
        stroke={color}
        strokeOpacity={opacity}
        strokeWidth={thick}
      />
    );
  // The line is whole under the red: cut out of it, the red would shine through.
  const red = forbidden.map((span) => ({
    kind: span.kind,
    from: xOf(graph, span.start.getTime()),
    to: xOf(graph, span.end.getTime()),
  }));
  // The prayer that lasts. Isha runs over the edge of the night: before Fajr it is the
  // stretch at the left, in the evening the one at the right, never both.
  const own: [number, number][] = !lasts
    ? []
    : lasts !== 'isha'
      ? [[place(lasts), place(AFTER[lasts])]]
      : nowX < place('fajr')
        ? [[0, place('fajr')]]
        : [[place('isha'), width]];
  /** The line without its red and its bright stretches: each is drawn once, never through another. */
  const without = (
    whole: readonly [number, number][],
    cuts: readonly (readonly [number, number])[],
  ) =>
    cuts.reduce<[number, number][]>(
      (left, [a, b]) =>
        left.flatMap(([from, to]): [number, number][] =>
          b <= from || a >= to
            ? [[from, to]]
            : [
                [from, Math.max(from, a)],
                [Math.min(to, b), to],
              ],
        ),
      [...whole],
    );
  const reds = red.map(({ from, to }) => [from, to] as const);
  const plain = without([[0, width]], [...reds, ...own]);
  const bright = without(own, reds);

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
              strokeOpacity={0.14}
              strokeWidth={1}
            />
            {/* From each point down to its name. */}
            {PRAYERS.map((name) => (
              <Line
                key={name}
                x1={place(name)}
                y1={yOf(width, place(name)) + 11}
                x2={place(name)}
                y2={FOOT}
                stroke={colors.textPrimary}
                strokeOpacity={0.3}
                strokeWidth={1.2}
                strokeDasharray={[1, 5]}
                strokeLinecap="round"
              />
            ))}
            {plain.map(([a, b]) => {
              const cut = Math.min(Math.max(nowX, a), b);
              return [
                way(`gone${a}`, a, cut, colors.textPrimary, 0.55, 3),
                way(`ahead${a}`, cut, b, colors.textPrimary, 0.24, 3),
              ];
            })}
            {bright.map(([a, b]) => {
              const cut = Math.min(Math.max(nowX, a), b);
              return [
                way(`spent${a}`, a, cut, colors.accent, 1, 6),
                way(`left${a}`, cut, b, colors.accent, 0.38, 6),
              ];
            })}
            {red.map((span) => way(span.kind, span.from, span.to, colors.danger, 0.9, 6))}
            {PRAYERS.map((name) => (
              <Circle
                key={name}
                cx={place(name)}
                cy={yOf(width, place(name))}
                r={name === lit ? 7 : 5}
                fill={name === lit ? colors.accent : colors.textPrimary}
                stroke={sky.low}
                strokeWidth={2}
              />
            ))}
          </Svg>
          <Feather
            name="sunrise"
            size={17}
            color={sky.quiet}
            style={[styles.sunrise, { left: place('sunrise') - 21 }]}
          />
          {PRAYERS.map((name) => (
            <Text
              key={name}
              style={[
                styles.name,
                {
                  left: place(name) - 45,
                  fontSize: nameSize,
                  color: name === lit ? colors.accent : colors.textPrimary,
                },
                name === lit && styles.strong,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.06}
            >
              {t(`prayer.${name}`)}
            </Text>
          ))}
        </View>
      </GestureDetector>

      <Reanimated.View pointerEvents="none" style={[styles.body, body]}>
        <SunOrMoon moon={night} sky={sky} />
      </Reanimated.View>
      <Reanimated.View
        pointerEvents="none"
        style={[styles.label, { backgroundColor: colors.raised }, label]}
      >
        <Text
          style={[styles.time, tabular, { color: colors.textPrimary }]}
          maxFontSizeMultiplier={1.06}
        >
          {clock(probe === null ? now : new Date(probe))}
        </Text>
      </Reanimated.View>
    </View>
  );
}

/** The sun in its glow; at night, the moon. */
function SunOrMoon({ moon, sky }: { moon: boolean; sky: SkyColors }) {
  const c = BODY / 2;
  const color = moon ? sky.moon : sky.sun;
  return (
    <Svg width={BODY} height={BODY}>
      <Circle cx={c} cy={c} r={24} fill={color} fillOpacity={0.12} />
      <Circle cx={c} cy={c} r={17} fill={color} fillOpacity={0.2} />
      {moon ? (
        <>
          {/* The dark of the moon hides the line; the crescent lies on it. */}
          <Circle cx={c} cy={c} r={10.5} fill={sky.mid} />
          <Path
            transform={`translate(${c - 12.4} ${c - 11.6})`}
            d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"
            fill={color}
          />
        </>
      ) : (
        <Circle cx={c} cy={c} r={10.5} fill={color} />
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  body: { position: 'absolute', left: -BODY / 2, top: -BODY / 2 },
  label: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: LABEL.width,
    height: LABEL.height,
    borderRadius: LABEL.height / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
  sunrise: { position: 'absolute', top: HORIZON - 25 },
  name: { position: 'absolute', top: FOOT, width: 90, lineHeight: 20, textAlign: 'center' },
  strong: { fontWeight: '700' },
});
