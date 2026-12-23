import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Reanimated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { Tap, useReduceMotion } from '../../components/motion';
import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState } from '../../services/prayer/prayerStore';
import {
  DAY_TIMES,
  dayTimes,
  type DayMoment,
  type DayTime,
  type Place,
  type PrayerSettings,
} from '../../services/prayer/prayerTimes';
import {
  prayerColors,
  screenPadding,
  spacing,
  tabular,
  type,
  useColors,
  useTheme,
} from '../../theme';
import { ForbiddenSoon } from './ForbiddenSoon';
import { clock, countdown, duration } from './format';

/** The arch: its feet stand this far from the screen's edges, this deep under the top. */
const SIDE = 38;
const BASE = 194;
const RISE = 142;
const STROKE = 12;
const LABEL_W = 132;

const Going = Reanimated.createAnimatedComponent(Path);

/**
 * The top of Today: one arch, from the prayer of now to the next one. The sun
 * walks along it (the moon at night), so how much has gone and how much is
 * left is seen before it is read. The name of the prayer of now stands inside,
 * large; the feet say when it began and what comes next. When no prayer's time
 * is running, the arch leads to the prayer we wait for, and says so. The
 * hadith of the day waits behind the sun; its name goes along above it.
 */
export function NowHero({
  place,
  settings,
  moment,
  now,
  onOpen,
  onHadith,
}: {
  place: Place;
  settings: PrayerSettings;
  moment: DayMoment;
  now: Date;
  onOpen: () => void;
  onHadith: () => void;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const reduce = useReduceMotion();
  const screen = useWindowDimensions().width;
  const width = Math.min(screen, 480);
  const tint = prayerColors(isDark);
  const orb = isDark ? '#F1E3BD' : '#F3BE3C';

  const whole = moment.to.getTime() - moment.from.getTime();
  const gone = Math.min(1, Math.max(0, (now.getTime() - moment.from.getTime()) / whole));
  const name = t(`prayer.${moment.prayer}`);
  const nextName = t(`prayer.${moment.next.name}`);
  const nextAt = clock(moment.next.at);
  const left = moment.isNow
    ? t('prayer.left', { time: duration(now, moment.to, t) })
    : countdown(now, moment.to, t);
  // Which of the day's times the arch starts from and leads to.
  const today = dayTimes(place, now, settings);
  const named = (at: Date): DayTime =>
    DAY_TIMES.find((item) => today[item].getTime() === at.getTime()) ??
    (at.getTime() > now.getTime() ? 'fajr' : 'isha');
  const start = named(moment.from);
  const end = named(moment.to);

  const c = width / 2;
  const rx = c - SIDE;
  const { d, steps, lengths } = useMemo(() => archOf(c, rx), [c, rx]);
  const total = lengths[lengths.length - 1];

  // On opening, the sun walks from the start of this prayer to where it is; then it only creeps.
  const at = useSharedValue(reduce ? gone : 0);
  const met = useRef(reduce);
  useEffect(() => {
    if (reduce) {
      at.value = gone;
      return;
    }
    at.value = met.current
      ? withTiming(gone, { duration: 600 })
      : withDelay(250, withTiming(gone, { duration: 1100, easing: Easing.out(Easing.cubic) }));
    met.current = true;
  }, [at, gone, reduce]);

  const path = useAnimatedProps(() => ({
    strokeDashoffset: total - interpolate(at.value, steps, lengths),
  }));
  const walk = useAnimatedStyle(() => ({
    transform: [
      { translateX: c - rx * Math.cos(Math.PI * at.value) },
      { translateY: BASE - RISE * Math.sin(Math.PI * at.value) },
    ],
  }));
  const word = useAnimatedStyle(() => {
    const x = c - rx * Math.cos(Math.PI * at.value) - LABEL_W / 2;
    return { transform: [{ translateX: Math.min(Math.max(x, 8), width - 8 - LABEL_W) }] };
  });
  const thread = useAnimatedStyle(() => {
    const y = BASE - RISE * Math.sin(Math.PI * at.value);
    return {
      height: Math.max(0, y - 26 - 30),
      opacity: y > 64 ? 0.35 : 0,
      transform: [{ translateX: c - rx * Math.cos(Math.PI * at.value) }],
    };
  });

  const foot = (label: string, value: string, side: 'left' | 'right') => (
    <View style={side === 'right' && styles.right}>
      <Text style={[type.small, { color: colors.textSecondary }]} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
      <Text
        style={[
          styles.foot,
          side === 'right' && styles.strongest,
          tabular,
          { color: colors.textPrimary },
        ]}
        maxFontSizeMultiplier={1.3}
      >
        {value}
      </Text>
    </View>
  );

  return (
    <View>
      <View style={[styles.sky, { width, marginLeft: -screenPadding }]}>
        <Reanimated.View style={[styles.air, walk]} pointerEvents="none">
          <Svg width={AIR} height={AIR}>
            <Defs>
              <RadialGradient id="air" cx="50%" cy="50%" r="50%">
                <Stop offset="0.12" stopColor={orb} stopOpacity={isDark ? 0.16 : 0.42} />
                <Stop offset="0.45" stopColor={orb} stopOpacity={isDark ? 0.05 : 0.1} />
                <Stop offset="1" stopColor={orb} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={AIR / 2} cy={AIR / 2} r={AIR / 2} fill="url(#air)" />
          </Svg>
        </Reanimated.View>
        <Svg width={width} height={BASE + STROKE} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient
              id="way"
              x1={c - rx}
              y1={0}
              x2={c + rx}
              y2={0}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor={tint[start]} />
              <Stop offset="1" stopColor={tint[end]} />
            </LinearGradient>
          </Defs>
          {isDark &&
            STARS.map(([x, y, r]) => (
              <Circle
                key={x}
                cx={x * width}
                cy={y}
                r={r}
                fill={colors.textSecondary}
                opacity={0.55}
              />
            ))}
          <G fill="none" strokeWidth={STROKE} strokeLinecap="round">
            <Path d={d} stroke={colors.background} />
            <Path d={d} stroke="url(#way)" strokeOpacity={0.3} />
            <Going
              d={d}
              stroke={tint[start]}
              strokeDasharray={[total, total]}
              animatedProps={path}
            />
          </G>
        </Svg>

        <View style={styles.inside} pointerEvents="box-none">
          <Tap
            onPress={onOpen}
            accessibilityRole="button"
            accessibilityLabel={
              moment.isNow
                ? `${t('day.now')}: ${name}, ${left}. ${t('prayer.nextWord')}: ${nextName}, ${nextAt}`
                : `${t('prayer.next')}: ${name}, ${nextAt}, ${left}`
            }
            sink={0.98}
            radius={24}
            style={[styles.now, { width: rx * 1.52 }]}
          >
            <Text style={[styles.label, { color: colors.highlight }]} maxFontSizeMultiplier={1.15}>
              {moment.isNow ? t('day.now') : t('prayer.next')}
            </Text>
            <Text
              style={[
                styles.big,
                { fontSize: Math.min(54, width * (name.length > 7 ? 0.108 : 0.131)) },
                { color: colors.textPrimary },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
              maxFontSizeMultiplier={1.1}
            >
              {name}
            </Text>
            <Text
              style={[styles.left, tabular, { color: colors.textPrimary }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.15}
            >
              {left}
            </Text>
          </Tap>
        </View>

        <Reanimated.View
          pointerEvents="none"
          style={[styles.thread, { backgroundColor: colors.highlight }, thread]}
        />
        <Reanimated.View style={[styles.word, word]}>
          <Pressable
            onPress={onHadith}
            hitSlop={8}
            accessible={false}
            importantForAccessibility="no"
          >
            <Text
              style={[type.small, styles.strong, styles.wordText, { color: colors.textPrimary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              {t('home.hadithOfDay')}
            </Text>
          </Pressable>
        </Reanimated.View>
        <Reanimated.View style={[styles.orb, walk]}>
          <Tap
            onPress={onHadith}
            accessibilityRole="button"
            accessibilityLabel={t('home.hadithOfDay')}
            sink={0.9}
            radius={ORB / 2}
          >
            <Svg width={ORB} height={ORB} viewBox="0 0 56 56">
              <Circle cx={28} cy={28} r={21} fill={colors.background} />
              {isDark ? (
                <Path
                  transform="translate(5.5 5.5) scale(1.05)"
                  d="M35.5 25.2A13.5 13.5 0 1 1 20.8 8.6 10.5 10.5 0 0 0 35.5 25.2z"
                  fill={orb}
                />
              ) : (
                <Circle cx={28} cy={28} r={18} fill={orb} />
              )}
            </Svg>
          </Tap>
        </Reanimated.View>
      </View>

      <View style={styles.feet}>
        {moment.isNow
          ? foot(t('prayer.began'), clock(moment.from), 'left')
          : foot(t(`prayer.${start}`), clock(moment.from), 'left')}
        {!moment.isNow
          ? foot(name, clock(moment.to), 'right')
          : end === moment.next.name
            ? foot(t('prayer.nextWord'), `${nextName} ${nextAt}`, 'right')
            : // Fajr ends with the sunrise, long before the next prayer.
              foot(t('prayer.ends'), `${t(`prayer.${end}`)} ${clock(moment.to)}`, 'right')}
      </View>
      <ForbiddenSoon place={place} settings={settings} now={now} />
    </View>
  );
}

const AIR = 230;
const ORB = 56;
/** A few still stars: a share of the width, a height, a size. */
const STARS = [
  [0.06, 74, 1.3],
  [0.14, 42, 1],
  [0.22, 58, 1.4],
  [0.73, 36, 1],
  [0.79, 52, 1.2],
  [0.86, 84, 1],
  [0.94, 58, 1.4],
] as const;

/** Half an ellipse, and how long it is up to each step: the sun's share of the way is an angle, a dash is a length. */
function archOf(c: number, rx: number) {
  const steps: number[] = [];
  const lengths: number[] = [];
  let sum = 0;
  let before = { x: c - rx, y: BASE };
  for (let i = 0; i <= 60; i++) {
    const a = (Math.PI * i) / 60;
    const point = { x: c - rx * Math.cos(a), y: BASE - RISE * Math.sin(a) };
    sum += Math.hypot(point.x - before.x, point.y - before.y);
    steps.push(i / 60);
    lengths.push(sum);
    before = point;
  }
  return { d: `M${c - rx} ${BASE}A${rx} ${RISE} 0 0 1 ${c + rx} ${BASE}`, steps, lengths };
}

/** Without a city: one tap to find it, or choose it by hand. */
export function CityNeeded({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const find = async () => {
    setBusy(true);
    setError(null);
    const result = await locate();
    setBusy(false);
    if ('place' in result) {
      updatePrayerState((value) => ({ ...value, place: result.place }));
      reschedule();
    } else setError(result.error === 'denied' ? t('prayer.denied') : t('prayer.unavailable'));
  };

  return (
    <View style={styles.city}>
      <Text style={[type.title, { color: colors.textPrimary }]}>{t('prayer.title')}</Text>
      <Text style={[type.body, { color: colors.textSecondary }]}>
        {error ?? t('prayer.needCity')}
      </Text>
      <View style={styles.findRow}>
        <Tap
          onPress={find}
          accessibilityRole="button"
          radius={26}
          style={[styles.find, { backgroundColor: colors.accent }]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <>
              <Feather name="map-pin" size={18} color={colors.onAccent} />
              <Text style={[type.body, styles.strong, { color: colors.onAccent }]}>
                {t('prayer.locate')}
              </Text>
            </>
          )}
        </Tap>
        <Tap onPress={onOpen} accessibilityRole="button" radius={20} hitSlop={12}>
          <Text style={[type.body, styles.strong, { color: colors.accent }]}>
            {t('prayer.chooseCity')}
          </Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { height: BASE + STROKE, marginTop: 6 },
  air: { position: 'absolute', left: -AIR / 2, top: -AIR / 2, width: AIR, height: AIR },
  inside: { position: 'absolute', left: 0, right: 0, top: 80, alignItems: 'center' },
  now: { alignItems: 'center' },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  big: { ...type.hero, fontSize: 54, lineHeight: 64, textAlign: 'center' },
  left: { fontSize: 18, lineHeight: 26, fontWeight: '600', textAlign: 'center' },
  thread: { position: 'absolute', left: -0.75, top: 30, width: 1.5, borderRadius: 1 },
  word: { position: 'absolute', left: 0, top: 0, width: LABEL_W },
  wordText: { textAlign: 'center', lineHeight: 28 },
  orb: { position: 'absolute', left: -ORB / 2, top: -ORB / 2, width: ORB, height: ORB },
  feet: { flexDirection: 'row', justifyContent: 'space-between', columnGap: 12, marginTop: 4 },
  right: { alignItems: 'flex-end' },
  foot: { fontSize: 20, lineHeight: 28, fontWeight: '500' },
  strongest: { fontWeight: '700' },
  strong: { fontWeight: '600' },
  city: { rowGap: spacing.md, marginTop: spacing.lg },
  findRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.lg },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: 26,
  },
});
