import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import {
  DAY_TIMES,
  dayTimes,
  momentStatus,
  nextPrayer,
  type DayTime,
} from '../../services/prayer/prayerTimes';
import { skyPhase, type SkyPhase } from '../../services/prayer/sky';
import { SERIF_FONT, spacing } from '../../theme';
import { clock, countdown } from './format';

/** Height under the status bar: brand row, the next prayer, today's times, a strip of hills. */
const HEIGHT = 236;
/** Extra room for the row of today's times once a city is known. */
const STRIP = 50;
/** The small dome on the right where the sun or moon travels. */
const DOME_W = 116;
const DOME_H = 66;

/** Flat colours per phase: sky, sun/moon, text, near and far hills. */
export const SKY: Record<
  SkyPhase,
  { sky: string; body: string; ink: string; far: string; near: string }
> = {
  night: { sky: '#1F2A47', body: '#E8E4D9', ink: '#EDE9DF', far: '#18213A', near: '#121A2E' },
  dawn: { sky: '#E9B8A6', body: '#FFF1DC', ink: '#3A2A2E', far: '#C99486', near: '#A9746A' },
  morning: { sky: '#CFE5EF', body: '#FFF6D6', ink: '#1E2A33', far: '#A7C9B6', near: '#86AD97' },
  noon: { sky: '#BFDCEB', body: '#FFF6D6', ink: '#1E2A33', far: '#9CC2B0', near: '#7FA894' },
  golden: { sky: '#E8CF8E', body: '#FFF3C4', ink: '#3A2E12', far: '#C9AE6A', near: '#A88E4E' },
  sunset: { sky: '#D9825B', body: '#FFD9A8', ink: '#2E1A12', far: '#A85B42', near: '#7E4232' },
  dusk: { sky: '#5B4A7A', body: '#F3E9D2', ink: '#F3EEF8', far: '#46395F', near: '#33294A' },
};

/** Without a city: rough clock times, just to paint a believable sky. */
function clockTimes(now: Date): Record<DayTime, Date> {
  const at = (h: number, m = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  return {
    fajr: at(5),
    sunrise: at(6, 30),
    dhuhr: at(12),
    asr: at(15),
    maghrib: at(17, 30),
    isha: at(19),
  };
}

interface SkyHeaderProps {
  onOpen: () => void;
  /** The search and settings buttons, drawn on the sky in its text colour. */
  actions: (ink: string) => React.ReactNode;
}

/**
 * The top of Home: the sky as it is now. Its colour follows the prayers
 * (dawn, morning, golden Asr, sunset, night), the sun — or the moon — stands
 * where it is on its arc, and the text says what time it is for prayer.
 */
export function SkyHeader({ onOpen, actions }: SkyHeaderProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const state = usePrayerState();
  const now = useNow();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const place = state?.place ?? null;
  const times = place && state ? dayTimes(place, now, state.settings) : clockTimes(now);
  const height = HEIGHT + (place ? STRIP : 0);
  const nextName = place && state ? nextPrayer(place, now, state.settings).name : null;
  const sky = skyPhase(times, now);
  const c = SKY[sky.phase];

  // The arc: a shallow circle from the eastern to the western horizon.
  // The sun on a little dome to the right of the text: it can never run into the words.
  const domeR = DOME_W / 2 - 8;
  const domeCx = DOME_W / 2;
  const domeCy = DOME_H - 6;
  const angle = Math.PI + Math.PI * sky.progress;
  const bodyX = domeCx + domeR * Math.cos(angle);
  const bodyY = domeCy + domeR * Math.sin(angle);
  const dome = `M${domeCx - domeR} ${domeCy} A${domeR} ${domeR} 0 0 1 ${domeCx + domeR} ${domeCy}`;
  const base = height - 30;
  const far = `M0 ${base + 6} C${width * 0.2} ${base - 14} ${width * 0.32} ${base + 4} ${width * 0.5} ${base - 6} S${width * 0.82} ${base - 2} ${width} ${base - 10} L${width} ${height} L0 ${height} Z`;
  const near = `M0 ${base + 26} C${width * 0.25} ${base + 12} ${width * 0.42} ${base + 26} ${width * 0.62} ${base + 18} S${width * 0.9} ${base + 22} ${width} ${base + 16} L${width} ${height} L0 ${height} Z`;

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

  let label: React.ReactNode = null;
  let title = t('prayer.title');
  let line = '';
  if (place && state) {
    const status = momentStatus(place, now, state.settings);
    const next = nextPrayer(place, now, state.settings);
    // The name alone is big; its time is already gold in the row below.
    title = t(`prayer.${next.name}`);
    line = `${clock(next.at)} · ${countdown(now, next.at, t)}`;
    if (status.kind === 'forbidden') {
      label = (
        <View style={styles.forbidden}>
          <Feather name="slash" size={12} color="#FFFFFF" />
          <Text style={styles.forbiddenText}>
            {t(`sky.forbidden.${status.window}`)} · {countdown(now, status.endsAt, t)}
          </Text>
        </View>
      );
    } else if (status.kind === 'prayer') {
      label = (
        <Text style={[styles.label, { color: c.ink }]}>
          {t('sky.timeOf', { name: t(`prayer.${status.prayer}`), end: clock(status.endsAt) })}
        </Text>
      );
    } else {
      label = <Text style={[styles.label, { color: c.ink }]}>{t('prayer.next')}</Text>;
    }
  }

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: c.sky, height: height + insets.top, paddingTop: insets.top },
      ]}
    >
      <Svg width={width} height={height} style={[StyleSheet.absoluteFill, { top: insets.top }]}>
        <Rect x={0} y={0} width={width} height={height} fill={c.sky} />
        <Path d={far} fill={c.far} />
        <Path d={near} fill={c.near} />
      </Svg>

      <View style={styles.top}>
        <Text style={[styles.brand, { color: c.ink }]}>Noor</Text>
        {actions(c.ink)}
      </View>

      {place && (
        <Pressable onPress={onOpen} accessibilityRole="button" style={styles.status}>
          <Text style={[styles.place, { color: c.ink }]} numberOfLines={1}>
            {place.name}
          </Text>
          {label}
        </Pressable>
      )}

      <View style={styles.body}>
        <Pressable onPress={onOpen} accessibilityRole="button" style={styles.text}>
          {place ? (
            <>
              <Text style={[styles.title, { color: c.ink }]} numberOfLines={1} adjustsFontSizeToFit>
                {title}
              </Text>
              <Text style={[styles.line, { color: c.ink }]}>{line}</Text>
            </>
          ) : (
            <>
              <Text style={[styles.title, { color: c.ink }]}>{t('prayer.title')}</Text>
              <Text style={[styles.line, { color: c.ink }]}>{error ?? t('prayer.needCity')}</Text>
            </>
          )}
        </Pressable>
        <Svg width={DOME_W} height={DOME_H} style={styles.dome}>
          <Path
            d={dome}
            fill="none"
            stroke={c.ink}
            strokeOpacity={0.25}
            strokeWidth={2}
            strokeDasharray="2 5"
          />
          <Path
            d={`M${domeCx - domeR - 6} ${domeCy} L${domeCx + domeR + 6} ${domeCy}`}
            stroke={c.ink}
            strokeOpacity={0.2}
            strokeWidth={1.5}
          />
          <Circle cx={bodyX} cy={bodyY} r={sky.body === 'sun' ? 11 : 9} fill={c.body} />
          {sky.body === 'moon' && <Circle cx={bodyX + 4} cy={bodyY - 3} r={8} fill={c.sky} />}
        </Svg>
      </View>
      {place && state && (
        // Today's six times in one row, the next prayer in gold: readable at a glance.
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          style={[styles.strip, { backgroundColor: `${c.ink}1A` }]}
        >
          {DAY_TIMES.map((name) => {
            const next = name === nextName;
            return (
              <View key={name} style={[styles.cell, next && styles.cellNext]}>
                <Text
                  style={[styles.cellName, { color: next ? '#2B2317' : c.ink }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {t(`prayer.${name}`)}
                </Text>
                <Text style={[styles.cellTime, { color: next ? '#2B2317' : c.ink }]}>
                  {clock(times[name])}
                </Text>
              </View>
            );
          })}
        </Pressable>
      )}

      {!place && (
        <View style={styles.findRow}>
          <Pressable
            onPress={find}
            accessibilityRole="button"
            style={({ pressed }) => [styles.find, pressed && { opacity: 0.8 }]}
          >
            {busy ? (
              <ActivityIndicator color="#1E1B16" />
            ) : (
              <>
                <Feather name="map-pin" size={16} color="#1E1B16" />
                <Text style={styles.findText}>{t('prayer.locate')}</Text>
              </>
            )}
          </Pressable>
          <Pressable onPress={onOpen} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.manual, { color: c.ink }]}>{t('prayer.chooseCity')}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    minHeight: 52,
  },
  brand: { fontFamily: SERIF_FONT, fontSize: 24 },
  body: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    paddingTop: spacing.xs,
    columnGap: spacing.sm,
  },
  text: { flex: 1, rowGap: 2 },
  status: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, rowGap: 2 },
  strip: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderRadius: 16,
    padding: 4,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 1,
    borderRadius: 12,
  },
  cellNext: { backgroundColor: '#E3BC6A' },
  cellName: { fontSize: 10.5, fontWeight: '600', opacity: 0.9 },
  cellTime: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  dome: { marginBottom: 6 },
  place: { fontSize: 13, opacity: 0.8 },
  label: { fontSize: 14, fontWeight: '600', opacity: 0.9 },
  title: { fontFamily: SERIF_FONT, fontSize: 34, lineHeight: 42 },
  line: { fontSize: 15, fontWeight: '600', opacity: 0.85 },
  forbidden: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    columnGap: 6,
    backgroundColor: '#8E2F25',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  forbiddenText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  findRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    backgroundColor: '#FFFDF8',
  },
  findText: { fontSize: 15, fontWeight: '700', color: '#1E1B16' },
  manual: { fontSize: 15, textDecorationLine: 'underline' },
});
