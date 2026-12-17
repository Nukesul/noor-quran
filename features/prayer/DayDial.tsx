import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

import { useTranslation } from '../../locales';
import { dialWindows, spreadLabels } from '../../services/prayer/dial';
import type { DayTime } from '../../services/prayer/prayerTimes';
import type { PrayerName, Span } from '../../services/prayer/prayerTimes';
import { SERIF_FONT, useColors } from '../../theme';
import { clock } from './format';

const NIGHT = '#2E3A5C';
const DAY = '#EBCB72';
const FORBIDDEN = '#C0504D';
const SUN = '#E8A93C';
const MOON = '#C9D2E8';

/** Ring widths. */
const WINDOW = 20;
const INNER = 6;

function hoursOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

/**
 * The day as a clock face, noon at the top and midnight at the bottom.
 * The wide ring is the five prayer windows — when each prayer's time begins
 * and ends — with the one you are in drawn solid. Red marks the three times
 * not to pray. The thin inner ring is day and night. The hand points at now.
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
  center: { label: string; title: string; line: string; alert?: boolean };
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const c = size / 2;
  const R = size / 2 - 58;
  const inner = R - WINDOW / 2 - 10;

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

  const hours = {
    fajr: hoursOf(times.fajr),
    sunrise: hoursOf(times.sunrise),
    dhuhr: hoursOf(times.dhuhr),
    asr: hoursOf(times.asr),
    maghrib: hoursOf(times.maghrib),
    isha: hoursOf(times.isha),
  };
  const windows = dialWindows(hours);
  // A sliver of air between windows, so each reads as its own piece.
  const GAP = 0.12;
  const labelHours = spreadLabels(
    windows.map((w) => w.mid),
    1.7,
  );
  const nowH = hoursOf(now);
  const isDay = (nowH - hours.sunrise + 24) % 24 < (hours.maghrib - hours.sunrise + 24) % 24;
  const handIn = point(nowH, inner - 8);
  const handOut = point(nowH, R + WINDOW / 2 + 6);
  const knob = point(nowH, R);
  const focus = current ?? next;

  return (
    <View style={{ width: size, alignSelf: 'center' }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          {/* Day and night, thin, inside. */}
          <Circle cx={c} cy={c} r={inner} stroke={NIGHT} strokeWidth={INNER} fill="none" />
          <Path
            d={arc(hours.sunrise, hours.maghrib, inner)}
            stroke={DAY}
            strokeWidth={INNER}
            fill="none"
          />
          {/* Noon and midnight only: at 6 and 18 the numbers would run into the title. */}
          {[0, 12].map((hour) => {
            const p = point(hour, inner - 14);
            return (
              <SvgText
                key={hour}
                x={p.x}
                y={p.y + 4}
                fontSize={10}
                fontFamily="system-ui"
                fill={colors.textSecondary}
                textAnchor="middle"
              >
                {hour === 0 ? '24' : String(hour)}
              </SvgText>
            );
          })}

          {/* The hours between the windows: no prayer's time. */}
          <Circle cx={c} cy={c} r={R} stroke={colors.divider} strokeWidth={4} fill="none" />
          {windows.map((w) => {
            const focused = w.prayer === focus;
            const opacity = w.prayer === current ? 1 : focused ? 0.55 : 0.28;
            return (
              <Path
                key={w.prayer}
                d={arc(w.from + GAP / 2, w.to - GAP / 2, R)}
                stroke={colors.accent}
                strokeOpacity={opacity}
                strokeWidth={WINDOW}
                fill="none"
              />
            );
          })}

          {forbidden.map((span, index) => (
            <Path
              key={index}
              d={arc(hoursOf(span.start), hoursOf(span.end), R + WINDOW / 2 + 5)}
              stroke={FORBIDDEN}
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
            />
          ))}

          {windows.map((w, index) => {
            const label = point(labelHours[index], R + WINDOW / 2 + 26);
            const focused = w.prayer === focus;
            return (
              <G key={w.prayer}>
                <SvgText
                  x={label.x}
                  y={label.y - 2}
                  fontSize={12}
                  fontFamily="system-ui"
                  fontWeight={focused ? '700' : '500'}
                  fill={focused ? colors.accent : colors.textSecondary}
                  textAnchor="middle"
                >
                  {t(`prayer.${w.prayer}`)}
                </SvgText>
                <SvgText
                  x={label.x}
                  y={label.y + 12}
                  fontSize={12}
                  fontFamily="system-ui"
                  fontWeight="700"
                  fill={focused ? colors.accent : colors.textPrimary}
                  textAnchor="middle"
                >
                  {clock(times[w.prayer])}
                </SvgText>
              </G>
            );
          })}

          {/* Now: a hand across both rings, the sun or moon where it meets the day. */}
          <Line
            x1={handIn.x}
            y1={handIn.y}
            x2={handOut.x}
            y2={handOut.y}
            stroke={colors.textPrimary}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Circle
            cx={knob.x}
            cy={knob.y}
            r={9}
            fill={isDay ? SUN : MOON}
            stroke={colors.textPrimary}
            strokeWidth={2.5}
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

      {/* What the colours mean. */}
      <View style={styles.legend}>
        <Key swatch={<View style={[styles.bar, { backgroundColor: colors.accent }]} />}>
          {t('dial.now')}
        </Key>
        <Key
          swatch={<View style={[styles.bar, { backgroundColor: colors.accent, opacity: 0.28 }]} />}
        >
          {t('dial.window')}
        </Key>
        <Key swatch={<View style={[styles.thin, { backgroundColor: FORBIDDEN }]} />}>
          {t('dial.forbidden')}
        </Key>
        <Key
          swatch={
            <View style={styles.pair}>
              <View style={[styles.half, { backgroundColor: DAY }]} />
              <View style={[styles.half, { backgroundColor: NIGHT }]} />
            </View>
          }
        >
          {t('dial.dayNight')}
        </Key>
      </View>
    </View>
  );
}

function Key({ swatch, children }: { swatch: React.ReactNode; children: string }) {
  const colors = useColors();
  return (
    <View style={styles.key}>
      {swatch}
      <Text style={[styles.keyText, { color: colors.textSecondary }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // The inner circle is narrow: room for «Фаджр 05:17» in any language.
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 86 },
  label: { fontSize: 12, fontWeight: '600', textAlign: 'center' },
  title: { fontFamily: SERIF_FONT, fontSize: 24, lineHeight: 32 },
  line: { fontSize: 14, fontWeight: '600' },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 14,
    rowGap: 6,
    marginTop: 4,
  },
  key: { flexDirection: 'row', alignItems: 'center', columnGap: 6 },
  keyText: { fontSize: 12 },
  bar: { width: 18, height: 8, borderRadius: 4 },
  thin: { width: 18, height: 4, borderRadius: 2 },
  pair: { flexDirection: 'row', width: 18, height: 6, borderRadius: 3, overflow: 'hidden' },
  half: { flex: 1 },
});
