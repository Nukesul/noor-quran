import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

/** Under the line begin the clock times. */
export const FOOT = 232;
const COLUMN = 74;
/** How far the lifted tab runs under the panel, so that no seam or corner shows. */
const UNDER = 26;
const WORD = 124;
const SUN = 44;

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
 * The graph of the day and its clock times, one thing: the sun's way over the
 * horizon, each prayer a point on it, and from each point a line down to its
 * time. The chosen prayer's line is solid, its stretch of the way is lit, and
 * its time stands on a tab that opens into the panel below. The sun is now.
 * A finger along the graph reads any moment of the day.
 */
export function DayGraph({
  graph,
  times,
  forbidden,
  now,
  current,
  next,
  lit,
  probing,
  onPick,
  onProbe,
  onHadith,
}: {
  graph: Graph;
  times: Record<DayTime, Date>;
  forbidden: (Span & { kind: ForbiddenKind })[];
  /** Null on another day: there is no sun on it. */
  now: Date | null;
  /** The prayer whose time it is. */
  current?: PrayerName;
  /** The next one, when it is still today. */
  next?: PrayerName;
  /** The prayer the panel speaks of. */
  lit: PrayerName;
  /** A finger is on the graph. */
  probing: boolean;
  onPick: (prayer: PrayerName) => void;
  /** The instant under the finger; null when it leaves. */
  onProbe: (instant: number | null) => void;
  onHadith: () => void;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const reduce = useReduceMotion();
  const tint = prayerColors(isDark);
  const { width } = graph;
  const place = (name: DayTime) => PLACE[name] * width;
  const sunX = now ? Math.min(Math.max(xOf(graph, now.getTime()), 18), width - 18) : null;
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
  const walk = useAnimatedStyle(() => ({
    transform: [{ translateX: at.value }, { translateY: yOf(width, at.value) }],
  }));
  const word = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.min(Math.max(at.value - WORD / 2, 6), width - 6 - WORD) }],
  }));
  const thread = useAnimatedStyle(() => {
    const y = yOf(width, at.value);
    return {
      height: Math.max(0, y - 20 - 26),
      opacity: y > 56 ? 0.4 : 0,
      transform: [{ translateX: at.value }],
    };
  });

  // The tab under the chosen prayer slides to it.
  const tabW = lit === 'fajr' ? 68 : 62;
  const tabX = Math.min(Math.max(place(lit) - tabW / 2, 8), width - 8 - tabW);
  const slide = useSharedValue(tabX);
  useEffect(() => {
    slide.value = reduce
      ? tabX
      : withTiming(tabX, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [reduce, slide, tabX]);
  const tab = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value }] }));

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
  const timeSize = Math.min(19, width * 0.0465);

  return (
    <View style={{ width, height: FOOT + COLUMN }}>
      <Reanimated.View style={[styles.tab, { width: tabW, backgroundColor: colors.raised }, tab]} />
      <GestureDetector gesture={Gesture.Exclusive(pan, touch)}>
        <View style={{ width, height: FOOT }} accessible={false}>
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
          <Reanimated.View
            pointerEvents="none"
            style={[styles.ruler, { backgroundColor: colors.accent }, ruler]}
          />
        </View>
      </GestureDetector>

      {now && (
        <>
          <Reanimated.View
            pointerEvents="none"
            style={[styles.thread, { backgroundColor: colors.highlight }, thread]}
          />
          <Reanimated.View style={[styles.orb, walk]} pointerEvents={probing ? 'none' : 'auto'}>
            <Pressable
              onPress={onHadith}
              accessibilityRole="button"
              accessibilityLabel={t('home.hadithOfDay')}
            >
              <SunOrMoon moon={isDark} color={orb} page={colors.background} />
            </Pressable>
          </Reanimated.View>
          <Reanimated.View style={[styles.word, word]}>
            <Pressable
              onPress={onHadith}
              hitSlop={{ top: 8, bottom: 6 }}
              accessible={false}
              importantForAccessibility="no"
            >
              <Text
                style={[styles.wordText, { color: colors.textPrimary }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
              >
                {t('home.hadithOfDay')}
              </Text>
            </Pressable>
          </Reanimated.View>
        </>
      )}
      <Reanimated.View
        pointerEvents="none"
        style={[styles.knob, { backgroundColor: colors.raised, borderColor: colors.accent }, knob]}
      />

      <View
        pointerEvents="none"
        style={[styles.column, { left: place('sunrise') - 30, width: 60 }]}
        accessible
        accessibilityLabel={`${t('prayer.sunrise')}, ${clock(times.sunrise)}`}
      >
        <Feather name="sunrise" size={17} color={colors.textSecondary} style={styles.sunrise} />
        <Text
          style={[
            styles.time,
            tabular,
            { fontSize: timeSize - 4, color: colors.textSecondary, fontWeight: '400' },
          ]}
          maxFontSizeMultiplier={1.06}
        >
          {clock(times.sunrise)}
        </Text>
      </View>
      {PRAYERS.map((name) => {
        const isNow = name === current;
        const passed = !!now && !isNow && times[name].getTime() <= now.getTime();
        const ink = passed ? colors.textSecondary : colors.textPrimary;
        const tag = isNow ? t('prayer.nowShort') : name === next ? t('prayer.nextTag') : null;
        // Fajr's name is the longest, and it has the room.
        const w = (name === 'fajr' ? 0.19 : 0.158) * width + 4;
        return (
          <Pressable
            key={name}
            onPress={() => {
              tick('select');
              onPick(name);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: name === lit }}
            accessibilityLabel={`${t(`prayer.${name}`)}, ${clock(times[name])}${tag ? `, ${tag}` : ''}`}
            style={({ pressed }) => [
              styles.column,
              { left: place(name) - w / 2, width: w, height: COLUMN },
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[styles.name, { fontSize: nameSize, color: ink }, isNow && styles.strong]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.06}
            >
              {t(`prayer.${name}`)}
            </Text>
            <Text
              style={[
                styles.time,
                tabular,
                { fontSize: timeSize, color: ink },
                passed && styles.quiet,
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.06}
            >
              {clock(times[name])}
            </Text>
            {tag && (
              <Text
                style={[styles.tag, { color: colors.highlight }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.06}
              >
                {tag}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Small, with rays, so that it never hides how much of the way is left. */
function SunOrMoon({ moon, color, page }: { moon: boolean; color: string; page: string }) {
  const c = SUN / 2;
  return (
    <Svg width={SUN} height={SUN}>
      {moon ? (
        <>
          <Circle cx={c} cy={c} r={14} fill={page} />
          <Path
            transform={`translate(${c - 12} ${c - 12})`}
            d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"
            fill={color}
          />
        </>
      ) : (
        <>
          <Circle cx={c} cy={c} r={18} fill={page} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <Line
                key={i}
                x1={c + 12.5 * Math.cos(a)}
                y1={c + 12.5 * Math.sin(a)}
                x2={c + 16.5 * Math.cos(a)}
                y2={c + 16.5 * Math.sin(a)}
                stroke="#E0A21E"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            );
          })}
          <Circle cx={c} cy={c} r={8.5} fill={color} />
        </>
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  tab: {
    position: 'absolute',
    left: 0,
    top: FOOT,
    height: COLUMN + UNDER,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  ruler: { position: 'absolute', left: -0.75, top: 30, width: 1.5, height: FOOT - 30 },
  knob: {
    position: 'absolute',
    left: -10,
    top: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
  },
  thread: { position: 'absolute', left: -0.75, top: 26, width: 1.5, borderRadius: 1 },
  orb: { position: 'absolute', left: -SUN / 2, top: -SUN / 2, width: SUN, height: SUN },
  word: { position: 'absolute', left: 0, top: -4, width: WORD },
  wordText: { fontSize: 15, lineHeight: 28, fontWeight: '600', textAlign: 'center' },
  column: { position: 'absolute', top: FOOT, paddingTop: 8, alignItems: 'center' },
  pressed: { opacity: 0.6 },
  name: { lineHeight: 19 },
  strong: { fontWeight: '600' },
  time: { lineHeight: 25, fontWeight: '700' },
  quiet: { fontWeight: '500' },
  tag: { fontSize: 13, lineHeight: 17, fontWeight: '600' },
  sunrise: { height: 19 },
});
