import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTranslation } from '../../locales';
import { useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { dayTimes, momentStatus, type DayTime } from '../../services/prayer/prayerTimes';
import { skyPhase, type SkyPhase } from '../../services/prayer/sky';
import { SERIF_FONT, spacing } from '../../theme';
import { clock } from './format';

/** Height under the status bar. The next-prayer card overlaps its lower part. */
export const SKY_HEIGHT = 216;
/** How far the card below rises into the sky. */
export const SKY_OVERLAP = 76;

interface Palette {
  top: string;
  bottom: string;
  body: string;
  ink: string;
  far: string;
  near: string;
  mosque: string;
}

/** Soft, misty colours per phase: a calm picture, never a loud one. */
export const SKY: Record<SkyPhase, Palette> = {
  night: {
    top: '#1B2440',
    bottom: '#3B4A6E',
    body: '#EDE9DC',
    ink: '#EEEAE0',
    far: '#4A577A',
    near: '#2C3756',
    mosque: '#222B47',
  },
  dawn: {
    top: '#C9C3D9',
    bottom: '#F2D2C1',
    body: '#FFF4E2',
    ink: '#2F2A35',
    far: '#C7B4BE',
    near: '#A99AA8',
    mosque: '#8F8191',
  },
  morning: {
    top: '#D7E7EE',
    bottom: '#F3F1EA',
    body: '#FFF3C9',
    ink: '#1F2A30',
    far: '#C9D8D6',
    near: '#AFC5BB',
    mosque: '#8FA79B',
  },
  noon: {
    top: '#CFE3EE',
    bottom: '#EEF2EE',
    body: '#FFF1C2',
    ink: '#1F2A30',
    far: '#C4D6D3',
    near: '#A8C1B6',
    mosque: '#88A296',
  },
  golden: {
    top: '#EBD9AE',
    bottom: '#F6EEDB',
    body: '#FFF0BF',
    ink: '#3A2F16',
    far: '#D9C79A',
    near: '#C2AE7E',
    mosque: '#A99566',
  },
  sunset: {
    top: '#D98C6A',
    bottom: '#F2C7A1',
    body: '#FFE2B8',
    ink: '#2E1C14',
    far: '#C98A72',
    near: '#A8705C',
    mosque: '#8C5A49',
  },
  dusk: {
    top: '#3E3560',
    bottom: '#8C7598',
    body: '#F3E9D2',
    ink: '#F3EEF8',
    far: '#6E5F86',
    near: '#4F4468',
    mosque: '#3F3658',
  },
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

/** Fixed little stars for the night sky: the same every time, no flicker. */
const STARS = [
  [0.52, 0.18, 1.2],
  [0.61, 0.32, 0.9],
  [0.7, 0.12, 1.1],
  [0.83, 0.24, 0.8],
  [0.93, 0.1, 1.2],
  [0.44, 0.08, 0.8],
  [0.76, 0.4, 0.7],
] as const;

/**
 * A mosque drawn in plain shapes, 120×92 with its base on y = 92: a hall, an
 * onion dome on a drum, two small domes and a minaret.
 */
function Mosque({ x, y, scale, color }: { x: number; y: number; scale: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* minaret */}
      <Rect x={104} y={22} width={7} height={70} fill={color} />
      <Rect x={101.5} y={36} width={12} height={3.5} rx={1} fill={color} />
      <Rect x={102.5} y={58} width={10} height={3} rx={1} fill={color} />
      <Path d="M104 22 L107.5 6 L111 22 Z" fill={color} />
      <Rect x={107} y={1} width={1} height={6} fill={color} />
      {/* hall */}
      <Rect x={8} y={64} width={92} height={28} fill={color} />
      {/* main dome on its drum */}
      <Rect x={30} y={58} width={48} height={8} fill={color} />
      <Path
        d="M30 59 C30 44 42 38 49 32 C52 29 53 26 54 21 C55 26 56 29 59 32 C66 38 78 44 78 59 Z"
        fill={color}
      />
      <Rect x={53.4} y={12} width={1.2} height={10} fill={color} />
      <Circle cx={54} cy={11} r={1.6} fill={color} />
      {/* small domes */}
      <Path d="M8 66 C8 57 14 53 18 50 C22 53 28 57 28 66 Z" fill={color} />
      <Path d="M80 66 C80 57 86 53 90 50 C94 53 100 57 100 66 Z" fill={color} />
    </G>
  );
}

/**
 * The top of Home: the sky as it is now, drawn calmly — its colour follows the
 * prayers, the sun or the moon stands where it is on its arc, a mosque on the
 * hills. Under the place name, one line says what time it is for prayer. The
 * next prayer itself is on the card that rises over the bottom of the sky.
 */
export function SkyHeader({ actions }: { actions: (ink: string) => React.ReactNode }) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const state = usePrayerState();
  const now = useNow();

  const place = state?.place ?? null;
  const times = place && state ? dayTimes(place, now, state.settings) : clockTimes(now);
  const sky = skyPhase(times, now);
  const c = SKY[sky.phase];
  const H = SKY_HEIGHT + insets.top;

  // The sun's arc runs over the right part of the sky, clear of the words on the left.
  const x0 = width * 0.6;
  const x1 = width - 28;
  const rx = (x1 - x0) / 2;
  const cx = x0 + rx;
  // Its ends sit just above the far mountains, so the sun is seen from the moment it rises.
  const baseY = H - 126;
  const ry = Math.min(68, baseY - insets.top - 24);
  const bodyX = cx - rx * Math.cos(Math.PI * sky.progress);
  const bodyY = baseY - ry * Math.sin(Math.PI * sky.progress);
  const night = sky.body === 'moon';

  // Misty mountains far away, a soft hill near, the mosque on it.
  const far = `M0 ${H - 96} L${width * 0.12} ${H - 122} L${width * 0.24} ${H - 104} L${width * 0.38} ${H - 134} L${width * 0.52} ${H - 108} L${width * 0.66} ${H - 128} L${width * 0.8} ${H - 102} L${width * 0.92} ${H - 118} L${width} ${H - 106} L${width} ${H} L0 ${H} Z`;
  const near = `M0 ${H - 72} C${width * 0.25} ${H - 92} ${width * 0.45} ${H - 70} ${width * 0.65} ${H - 84} S${width * 0.9} ${H - 96} ${width} ${H - 90} L${width} ${H} L0 ${H} Z`;
  const mosqueScale = Math.min(1.05, width / 400);
  const mosqueW = 120 * mosqueScale;

  // The forbidden times are said on the card, in red; here only the prayer whose time it is.
  let status: string | null = null;
  if (place && state) {
    const moment = momentStatus(place, now, state.settings);
    if (moment.kind === 'prayer') {
      status = t('sky.timeOf', { name: t(`prayer.${moment.prayer}`), end: clock(moment.endsAt) });
    }
  }

  return (
    <View style={[styles.wrap, { height: H, paddingTop: insets.top }]}>
      <Svg width={width} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.top} />
            <Stop offset="1" stopColor={c.bottom} />
          </LinearGradient>
          <LinearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.bottom} stopOpacity={0} />
            <Stop offset="1" stopColor={c.bottom} stopOpacity={0.55} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={H} fill="url(#sky)" />
        {night &&
          STARS.map(([sx, sy, r], i) => (
            <Circle
              key={i}
              cx={width * sx}
              cy={insets.top + 40 + (H - 200) * sy}
              r={r}
              fill={c.body}
              opacity={0.7}
            />
          ))}
        <Circle cx={bodyX} cy={bodyY} r={26} fill={c.body} opacity={0.18} />
        <Circle cx={bodyX} cy={bodyY} r={night ? 12 : 14} fill={c.body} />
        {night && <Circle cx={bodyX + 5} cy={bodyY - 4} r={11} fill={c.top} opacity={0.92} />}
        <Path d={far} fill={c.far} opacity={0.7} />
        <Rect x={0} y={H - 140} width={width} height={70} fill="url(#mist)" />
        <Mosque
          x={width - mosqueW - 14}
          y={H - 86 - 92 * mosqueScale}
          scale={mosqueScale}
          color={c.mosque}
        />
        <Path d={near} fill={c.near} />
      </Svg>

      <View style={styles.top}>
        <Text style={[styles.brand, { color: c.ink }]}>Noor</Text>
        {actions(c.ink)}
      </View>
      <View style={styles.text}>
        {place && (
          <Text style={[styles.place, { color: c.ink }]} numberOfLines={1}>
            {place.name}
          </Text>
        )}
        {status && (
          <Text style={[styles.status, { color: c.ink }]} numberOfLines={2}>
            {status}
          </Text>
        )}
      </View>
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
  brand: { fontFamily: SERIF_FONT, fontSize: 26 },
  text: { paddingHorizontal: spacing.lg, rowGap: 2, maxWidth: '60%' },
  place: { fontSize: 17, fontWeight: '600' },
  status: { fontSize: 14, opacity: 0.85 },
});
