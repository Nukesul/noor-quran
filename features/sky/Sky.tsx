import { createContext, useContext, useId, useMemo, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { litPath, moonPhase } from '../../services/prayer/moon';
import { useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { dayTimes, type DayTime } from '../../services/prayer/prayerTimes';
import { skyPhase, type Sky, type SkyPhase } from '../../services/prayer/sky';
import { ColorsOverride, type Colors } from '../../theme';

interface SkyPalette {
  /** Top of the screen, the horizon behind the hills, the bottom where the cards are. */
  top: string;
  mid: string;
  bottom: string;
  far: string;
  near: string;
  mosque: string;
  /** Cards are dark glass with white text, or light glass with dark text. */
  dark: boolean;
}

/** The sky through the day: deep blue night, dawn, blue day, golden Asr, sunset, dusk. */
export const SKY: Record<SkyPhase, SkyPalette> = {
  night: {
    top: '#06102E',
    mid: '#132A6E',
    bottom: '#0A1843',
    far: '#1C3273',
    near: '#0D1C4A',
    mosque: '#0A1639',
    dark: true,
  },
  dawn: {
    top: '#17214C',
    mid: '#B9818E',
    bottom: '#2C2A5C',
    far: '#7A6290',
    near: '#3E3768',
    mosque: '#2F2A55',
    dark: true,
  },
  morning: {
    top: '#3A7CC6',
    mid: '#A3CDEB',
    bottom: '#E6F0F6',
    far: '#9FBFD6',
    near: '#7DA4BE',
    mosque: '#6487A2',
    dark: false,
  },
  noon: {
    top: '#2C74C4',
    mid: '#93C5EC',
    bottom: '#E3EFF7',
    far: '#99BCD6',
    near: '#77A0BD',
    mosque: '#5E84A1',
    dark: false,
  },
  golden: {
    top: '#4F85C2',
    mid: '#EFC57C',
    bottom: '#F6E8CC',
    far: '#D2AE78',
    near: '#B08A58',
    mosque: '#946E44',
    dark: false,
  },
  sunset: {
    top: '#2A2760',
    mid: '#E27E5C',
    bottom: '#F4CCA8',
    far: '#9A5A66',
    near: '#6C3B4F',
    mosque: '#532F49',
    dark: false,
  },
  dusk: {
    top: '#10163F',
    mid: '#47377A',
    bottom: '#1A1B46',
    far: '#3B3774',
    near: '#1F1F4D',
    mosque: '#16163C',
    dark: true,
  },
};

/** Card and text colours on the sky. */
const GLASS_DARK: Colors = {
  background: 'rgba(255,255,255,0.07)',
  surface: 'rgba(8,16,48,0.34)',
  onAccent: '#0B1838',
  textPrimary: '#F5F7FC',
  textSecondary: 'rgba(230,236,250,0.70)',
  divider: 'rgba(255,255,255,0.13)',
  accent: '#93D6AA',
  accentSoft: 'rgba(147,214,170,0.17)',
  verseSelected: 'rgba(255,255,255,0.08)',
  recitingTint: 'rgba(255,255,255,0.06)',
  shadow: '#000000',
};

const GLASS_LIGHT: Colors = {
  background: 'rgba(255,255,255,0.55)',
  surface: 'rgba(255,255,255,0.74)',
  onAccent: '#FFFFFF',
  textPrimary: '#142033',
  textSecondary: '#4A5568',
  divider: 'rgba(20,40,80,0.10)',
  accent: '#2B7A4F',
  accentSoft: 'rgba(43,122,79,0.12)',
  verseSelected: 'rgba(20,40,80,0.06)',
  recitingTint: 'rgba(20,40,80,0.05)',
  shadow: '#1A2A40',
};

interface SkyValue {
  sky: Sky;
  palette: SkyPalette;
}

const SkyContext = createContext<SkyValue | null>(null);

/** The sky of this moment, for things drawn on it (the hero text, the dial). */
export function useSky(): SkyValue {
  const value = useContext(SkyContext);
  if (!value) throw new Error('useSky must be used inside SkyScope');
  return value;
}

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

/**
 * A screen under the sky of the moment: the picture behind everything, fixed,
 * and its cards turned to glass — dark glass at night, light glass by day.
 * `sceneY` is where the hills stand, measured from the top of the screen.
 */
/** The sky of this moment from the prayer times (or a believable one without a city). */
function useSkyNow() {
  const state = usePrayerState();
  const now = useNow();
  const place = state?.place ?? null;
  const times = place && state ? dayTimes(place, now, state.settings) : clockTimes(now);
  const sky = skyPhase(times, now);
  return { sky, palette: SKY[sky.phase], now };
}

/**
 * The bar under a sky screen (the tab bar): the sky's colours, solid, so it
 * reads as the ground of the picture and not a white strip under the night.
 */
export function SkyBar({ children }: { children: ReactNode }) {
  const { palette } = useSkyNow();
  const glass = palette.dark ? GLASS_DARK : GLASS_LIGHT;
  const colors = useMemo(() => ({ ...glass, background: palette.bottom }), [glass, palette.bottom]);
  return (
    <ColorsOverride colors={colors} isDark={palette.dark}>
      {children}
    </ColorsOverride>
  );
}

export function SkyScope({ sceneY, children }: { sceneY: number; children: ReactNode }) {
  const { sky, palette, now } = useSkyNow();
  const value = useMemo(() => ({ sky, palette }), [sky.phase, sky.progress, sky.body]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SkyContext.Provider value={value}>
      <View style={[styles.fill, { backgroundColor: palette.bottom }]}>
        <SkyBackdrop sky={sky} palette={palette} sceneY={sceneY} now={now} />
        <ColorsOverride colors={palette.dark ? GLASS_DARK : GLASS_LIGHT} isDark={palette.dark}>
          {children}
        </ColorsOverride>
      </View>
    </SkyContext.Provider>
  );
}

/** Stars at fixed places (a small seeded random), so the night never flickers. */
const STARS = (() => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 70 }, () => ({
    x: random(),
    y: random(),
    r: 0.5 + random() * 1.1,
    o: 0.25 + random() * 0.6,
  }));
})();

/** A mosque in plain shapes, 120×92, its base on y = 92. */
function Mosque({ x, y, scale, color }: { x: number; y: number; scale: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Rect x={104} y={22} width={7} height={70} fill={color} />
      <Rect x={101.5} y={36} width={12} height={3.5} rx={1} fill={color} />
      <Rect x={102.5} y={58} width={10} height={3} rx={1} fill={color} />
      <Path d="M104 22 L107.5 6 L111 22 Z" fill={color} />
      <Rect x={107} y={1} width={1} height={6} fill={color} />
      <Rect x={8} y={64} width={92} height={28} fill={color} />
      <Rect x={30} y={58} width={48} height={8} fill={color} />
      <Path
        d="M30 59 C30 44 42 38 49 32 C52 29 53 26 54 21 C55 26 56 29 59 32 C66 38 78 44 78 59 Z"
        fill={color}
      />
      <Rect x={53.4} y={12} width={1.2} height={10} fill={color} />
      <Circle cx={54} cy={11} r={1.6} fill={color} />
      <Path d="M8 66 C8 57 14 53 18 50 C22 53 28 57 28 66 Z" fill={color} />
      <Path d="M80 66 C80 57 86 53 90 50 C94 53 100 57 100 66 Z" fill={color} />
    </G>
  );
}

function SkyBackdrop({
  sky,
  palette: c,
  sceneY,
  now,
}: {
  sky: Sky;
  palette: SkyPalette;
  sceneY: number;
  now: Date;
}) {
  const { width: w, height: screenH } = useWindowDimensions();
  // Home stays mounted under the prayer screen: each sky needs its own gradient ids.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `${name}${uid}`;
  const H = Math.max(screenH, sceneY + 400);
  const night = sky.body === 'moon';
  const stars = sky.phase === 'night' || sky.phase === 'dusk' || sky.phase === 'dawn';

  // The sun or the moon on its arc over the right part of the sky.
  // Kept to the right of the big words; its ends sink behind the mountains.
  const x0 = w * 0.7;
  const x1 = w - 30;
  const rx = (x1 - x0) / 2;
  const baseY = sceneY + 16;
  const ry = Math.min(170, sceneY - 90);
  const bx = x0 + rx - rx * Math.cos(Math.PI * sky.progress);
  const by = baseY - ry * Math.sin(Math.PI * sky.progress);

  const moon = moonPhase(now);
  const R = 17;

  const far = `M0 ${sceneY + 18} L${w * 0.1} ${sceneY - 10} L${w * 0.22} ${sceneY + 6} L${w * 0.36} ${sceneY - 24} L${w * 0.5} ${sceneY + 2} L${w * 0.64} ${sceneY - 18} L${w * 0.78} ${sceneY + 8} L${w * 0.9} ${sceneY - 8} L${w} ${sceneY + 4} L${w} ${H} L0 ${H} Z`;
  const near = `M0 ${sceneY + 44} C${w * 0.25} ${sceneY + 26} ${w * 0.45} ${sceneY + 50} ${w * 0.65} ${sceneY + 36} S${w * 0.9} ${sceneY + 22} ${w} ${sceneY + 28} L${w} ${H} L0 ${H} Z`;
  const ms = Math.min(1.1, w / 380);

  return (
    <Svg width={w} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id('sky')} x1="0" y1="0" x2="0" y2={H} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={c.top} />
          <Stop offset={String(Math.min(0.9, (sceneY + 20) / H))} stopColor={c.mid} />
          <Stop offset="1" stopColor={c.bottom} />
        </LinearGradient>
        <LinearGradient
          id={id('ground')}
          x1="0"
          y1={sceneY}
          x2="0"
          y2={sceneY + 220}
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor={c.near} />
          <Stop offset="1" stopColor={c.bottom} />
        </LinearGradient>
        <RadialGradient
          id={id('glow')}
          cx={bx}
          cy={by}
          r={night ? 70 : 95}
          fx={bx}
          fy={by}
          gradientUnits="userSpaceOnUse"
        >
          <Stop
            offset="0"
            stopColor={night ? '#DDE6FF' : '#FFF3C4'}
            stopOpacity={night ? 0.35 : 0.7}
          />
          <Stop offset="1" stopColor={night ? '#DDE6FF' : '#FFF3C4'} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient
          id={id('moonLight')}
          cx={bx - 5}
          cy={by - 5}
          r={R * 1.4}
          fx={bx - 5}
          fy={by - 5}
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#FFFDF3" />
          <Stop offset="1" stopColor="#D9DCE6" />
        </RadialGradient>
        <ClipPath id={id('lit')}>
          <Path d={litPath(bx, by, R, moon)} />
        </ClipPath>
      </Defs>

      <Rect x={0} y={0} width={w} height={H} fill={`url(#${id('sky')})`} />
      {stars &&
        STARS.map((s, i) => (
          <Circle
            key={i}
            cx={s.x * w}
            cy={s.y * (sceneY - 10)}
            r={s.r}
            fill="#FFFFFF"
            opacity={sky.phase === 'night' ? s.o : s.o * 0.5}
          />
        ))}

      <Circle cx={bx} cy={by} r={night ? 70 : 95} fill={`url(#${id('glow')})`} />
      {night ? (
        <G>
          {/* The dark side, faintly: earthshine. */}
          <Circle cx={bx} cy={by} r={R} fill="#FFFFFF" opacity={0.07} />
          <G clipPath={`url(#${id('lit')})`}>
            <Circle cx={bx} cy={by} r={R} fill={`url(#${id('moonLight')})`} />
            <Circle cx={bx - 5} cy={by - 4} r={4} fill="#9AA0B4" opacity={0.25} />
            <Circle cx={bx + 6} cy={by + 3} r={3} fill="#9AA0B4" opacity={0.22} />
            <Circle cx={bx - 1} cy={by + 8} r={2.4} fill="#9AA0B4" opacity={0.2} />
            <Circle cx={bx + 4} cy={by - 8} r={1.8} fill="#9AA0B4" opacity={0.2} />
          </G>
        </G>
      ) : (
        <Circle cx={bx} cy={by} r={18} fill="#FFF6D8" />
      )}

      <Path d={far} fill={c.far} opacity={0.75} />
      <Mosque x={w - 120 * ms - 22} y={sceneY + 32 - 92 * ms} scale={ms} color={c.mosque} />
      <Path d={near} fill={`url(#${id('ground')})`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
