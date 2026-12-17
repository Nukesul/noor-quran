import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Path,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { useTranslation } from '../../locales';
import { dialWindows, spreadLabels } from '../../services/prayer/dial';
import type { DayTime, PrayerName, Span } from '../../services/prayer/prayerTimes';
import { DAY_TIMES } from '../../services/prayer/prayerTimes';
import { SERIF_FONT, useColors } from '../../theme';
import { FORBIDDEN_RED } from './NextPrayerCard';
import { clock } from './format';
import { GlyphShapes } from '../../components/PrayerGlyph';

const DAY = '#F2C661';
const NIGHT = '#4C64B0';
const SUN = '#FFD66B';
const MOON = '#E9EDF8';

/** Width of the ring. */
const RING = 14;

function hoursOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

/**
 * The day as one ring, noon at the top and midnight at the bottom: gold while
 * the sun is up, blue at night. Each prayer's time begins at its dot and is
 * named beside it; the prayer whose time it is now is drawn green, the part
 * already gone brighter. Red marks the three times not to pray. The sun — or
 * the moon — stands on the ring at this moment. In the middle, only the next
 * prayer.
 */
export function DayDial({
  size,
  times,
  forbidden,
  now,
  next,
  current,
  center,
}: {
  size: number;
  times: Record<DayTime, Date>;
  forbidden: Span[];
  now: Date;
  next: PrayerName;
  /** The prayer whose time it is now, if any. */
  current?: PrayerName;
  center: { kicker: string; title: string; line: string };
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const c = size / 2;
  // Outside the ring, each time is a small picture over its clock time: short
  // in every language, so the ring can be large.
  const R = size / 2 - 60;
  const LABEL = R + RING / 2 + 30;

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

  const hours = Object.fromEntries(DAY_TIMES.map((name) => [name, hoursOf(times[name])])) as Record<
    DayTime,
    number
  >;
  const nowH = hoursOf(now);
  const isDay = (nowH - hours.sunrise + 24) % 24 < (hours.maghrib - hours.sunrise + 24) % 24;
  const window = current ? dialWindows(hours).find((w) => w.prayer === current) : undefined;
  const labelHours = spreadLabels(
    DAY_TIMES.map((name) => hours[name]),
    1.25,
  );
  const body = point(nowH, R);
  // No empty band under the ring: the drawing ends below its lowest mark.
  const lowest = Math.max(c + R + RING / 2 + 8, ...labelHours.map((h) => point(h, LABEL).y + 24));
  const height = Math.min(size, Math.ceil(lowest));

  return (
    <View style={{ width: size, alignSelf: 'center' }}>
      <View style={{ width: size, height }}>
        <Svg width={size} height={height}>
          <Defs>
            <RadialGradient
              id="dialGlow"
              cx={body.x}
              cy={body.y}
              r={30}
              fx={body.x}
              fy={body.y}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor={isDay ? SUN : MOON} stopOpacity={0.6} />
              <Stop offset="1" stopColor={isDay ? SUN : MOON} stopOpacity={0} />
            </RadialGradient>
          </Defs>

          {/* Night and day. */}
          <Circle
            cx={c}
            cy={c}
            r={R}
            stroke={NIGHT}
            strokeOpacity={0.55}
            strokeWidth={RING}
            fill="none"
          />
          <Path
            d={arc(hours.sunrise, hours.maghrib, R)}
            stroke={DAY}
            strokeOpacity={0.6}
            strokeWidth={RING}
            fill="none"
          />

          {/* The prayer of now: its whole time faint, the part gone bright. */}
          {window && (
            <>
              <Path
                d={arc(window.from, window.to, R)}
                stroke={colors.accent}
                strokeOpacity={0.45}
                strokeWidth={RING}
                fill="none"
              />
              <Path
                d={arc(window.from, nowH, R)}
                stroke={colors.accent}
                strokeWidth={RING}
                strokeLinecap="round"
                fill="none"
              />
            </>
          )}

          {forbidden.map((span, index) => (
            <Path
              key={index}
              d={arc(hoursOf(span.start), hoursOf(span.end), R + RING / 2 + 5)}
              stroke={FORBIDDEN_RED}
              strokeWidth={4}
              strokeLinecap="round"
              fill="none"
            />
          ))}

          {/* Hours inside the ring, quietly. */}
          {[0, 6, 12, 18].map((hour) => {
            const p = point(hour, R - RING / 2 - 12);
            return (
              <SvgText
                key={hour}
                x={p.x}
                y={p.y + 4}
                fontSize={10}
                fontFamily="sans-serif"
                fill={colors.textSecondary}
                textAnchor="middle"
              >
                {hour === 0 ? '24' : String(hour)}
              </SvgText>
            );
          })}

          {/* Where each time begins, with its name beside it. */}
          {DAY_TIMES.map((name, index) => {
            const dot = point(hours[name], R);
            const at = point(labelHours[index], LABEL);
            const focused = name === next || name === current;
            const prayer = name !== 'sunrise';
            const tint = focused ? colors.accent : colors.textPrimary;
            return (
              <G key={name} opacity={prayer || focused ? 1 : 0.7}>
                <Circle
                  cx={dot.x}
                  cy={dot.y}
                  r={prayer ? 4.5 : 3.5}
                  fill={focused ? colors.accent : colors.textPrimary}
                  stroke={colors.surface}
                  strokeWidth={1.5}
                />
                <GlyphShapes name={name} color={tint} x={at.x - 10} y={at.y - 22} scale={20 / 24} />
                <SvgText
                  x={at.x}
                  y={at.y + 15}
                  fontSize={14}
                  fontFamily="sans-serif"
                  fontWeight={focused ? '700' : '600'}
                  fill={tint}
                  textAnchor="middle"
                >
                  {clock(times[name])}
                </SvgText>
              </G>
            );
          })}

          {/* Now: the sun or the moon on the ring, glowing. */}
          <Circle cx={body.x} cy={body.y} r={30} fill="url(#dialGlow)" />
          <Circle
            cx={body.x}
            cy={body.y}
            r={10}
            fill={isDay ? SUN : MOON}
            stroke="#FFFFFF"
            strokeWidth={2}
          />
        </Svg>
        <View
          style={[
            // Centred on the ring, not on the trimmed drawing.
            { position: 'absolute', top: 0, left: 0, width: size, height: size },
            styles.center,
            { paddingHorizontal: c - (R - RING / 2 - 24) },
          ]}
          pointerEvents="none"
        >
          <Text style={[styles.kicker, { color: colors.textSecondary }]}>{center.kicker}</Text>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {center.title}
          </Text>
          <Text style={[styles.line, { color: colors.accent }]} numberOfLines={2}>
            {center.line}
          </Text>
        </View>
      </View>

      {/* What the colours mean. */}
      <View style={styles.legend}>
        <Key color={colors.accent}>{t('dial.window')}</Key>
        <Key pair>{t('dial.dayNight')}</Key>
        <Key color={FORBIDDEN_RED} thin>
          {t('dial.forbidden')}
        </Key>
      </View>
    </View>
  );
}

function Key({
  color,
  pair,
  thin,
  children,
}: {
  color?: string;
  pair?: boolean;
  thin?: boolean;
  children: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.key}>
      {pair ? (
        <View style={styles.pair}>
          <View style={[styles.half, { backgroundColor: DAY }]} />
          <View style={[styles.half, { backgroundColor: NIGHT }]} />
        </View>
      ) : (
        <View style={[thin ? styles.thin : styles.bar, { backgroundColor: color }]} />
      )}
      <Text style={[styles.keyText, { color: colors.textSecondary }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Inside the ring: the next prayer only.
  center: { alignItems: 'center', justifyContent: 'center' },
  kicker: { fontSize: 13, textAlign: 'center' },
  title: { fontFamily: SERIF_FONT, fontSize: 30, lineHeight: 38 },
  line: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 16,
    rowGap: 6,
  },
  key: { flexDirection: 'row', alignItems: 'center', columnGap: 6 },
  keyText: { fontSize: 12 },
  bar: { width: 16, height: 8, borderRadius: 4 },
  thin: { width: 16, height: 4, borderRadius: 2 },
  pair: { flexDirection: 'row', width: 16, height: 8, borderRadius: 4, overflow: 'hidden' },
  half: { flex: 1 },
});
