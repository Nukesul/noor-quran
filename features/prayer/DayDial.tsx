import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { useTranslation } from '../../locales';
import type { DayTime } from '../../services/prayer/prayerTimes';
import { PRAYERS, type PrayerName, type Span } from '../../services/prayer/prayerTimes';
import { SERIF_FONT, useColors } from '../../theme';
import { clock } from './format';

const NIGHT = '#2E3A5C';
const TWILIGHT = '#9C8FB8';
const DAY = '#E8D49A';
const FORBIDDEN = '#C0504D';
const SUN = '#E8B44C';

function hoursOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

/**
 * The whole day on one circle: noon at the top, midnight at the bottom, so
 * the sun travels the way it does across the sky. Night, twilight and day are
 * shaded; the three forbidden times are red; the five prayers are dots; the
 * sun stands where it is now.
 */
export function DayDial({
  size,
  times,
  forbidden,
  now,
  next,
  center,
}: {
  size: number;
  times: Record<DayTime, Date>;
  forbidden: Span[];
  now: Date;
  next: PrayerName;
  center: { label: string; title: string; line: string; alert?: boolean };
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const c = size / 2;
  // Room outside the ring for two-line labels (name, time).
  const R = size / 2 - 64;

  // Noon on top: angle grows clockwise from the bottom (midnight).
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

  const h = (name: DayTime) => hoursOf(times[name]);
  const sun = point(hoursOf(now), R);

  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={R} stroke={NIGHT} strokeWidth={16} fill="none" />
        <Path d={arc(h('fajr'), h('isha'), R)} stroke={TWILIGHT} strokeWidth={16} fill="none" />
        <Path d={arc(h('sunrise'), h('maghrib'), R)} stroke={DAY} strokeWidth={16} fill="none" />
        {forbidden.map((span, index) => (
          <Path
            key={index}
            d={arc(hoursOf(span.start), hoursOf(span.end), R + 13)}
            stroke={FORBIDDEN}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
        ))}
        {PRAYERS.map((name) => {
          const p = point(h(name), R);
          const label = point(h(name), R + 34);
          const active = name === next;
          return (
            <G key={name}>
              <Circle
                cx={p.x}
                cy={p.y}
                r={6}
                fill={colors.background}
                stroke={active ? colors.accent : colors.textSecondary}
                strokeWidth={2.5}
              />
              <SvgText
                x={label.x}
                y={label.y - 2}
                fontSize={11}
                fontFamily="system-ui"
                fontWeight={active ? '700' : '400'}
                fill={active ? colors.accent : colors.textSecondary}
                textAnchor="middle"
              >
                {t(`prayer.${name}`)}
              </SvgText>
              <SvgText
                x={label.x}
                y={label.y + 11}
                fontSize={12}
                fontFamily="system-ui"
                fontWeight="700"
                fill={active ? colors.accent : colors.textPrimary}
                textAnchor="middle"
              >
                {clock(times[name])}
              </SvgText>
            </G>
          );
        })}
        <Circle
          cx={sun.x}
          cy={sun.y}
          r={10}
          fill={SUN}
          stroke={colors.background}
          strokeWidth={2}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
        <Text style={[styles.label, { color: center.alert ? FORBIDDEN : colors.textSecondary }]}>
          {center.label}
        </Text>
        <Text
          style={[styles.title, { color: colors.textPrimary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {center.title}
        </Text>
        <Text style={[styles.line, { color: colors.accent }]}>{center.line}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The inner circle is narrow: room for «Фаджр 05:17» in any language.
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 58 },
  label: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  title: { fontFamily: SERIF_FONT, fontSize: 26, lineHeight: 34 },
  line: { fontSize: 15, fontWeight: '600' },
});
