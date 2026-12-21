import { useId, type ReactNode } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Reanimated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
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

import { useBreath } from '../../components/motion';
import { litPath, moonPhase } from '../../services/prayer/moon';
import type { Sky, SkyPhase } from '../../services/prayer/sky';
import { useSkyNow } from '../../services/prayer/useSkyNow';

interface SkyPalette {
  /** Top of the screen and the horizon behind the hills. */
  top: string;
  mid: string;
  far: string;
  near: string;
  mosque: string;
}

/**
 * The sky through the day. At night a warm indigo with a touch of violet —
 * not black, not cold blue — so the dark is restful. By day a deep, clear
 * blue that stays deep all the way down to the hills, so white text reads on
 * it everywhere it is written.
 */
export const SKY: Record<SkyPhase, SkyPalette> = {
  night: { top: '#0A0D2B', mid: '#2A2466', far: '#2B2C6E', near: '#1A1945', mosque: '#15153A' },
  dawn: { top: '#16173F', mid: '#8C5F6C', far: '#5E4E86', near: '#2C2860', mosque: '#221F4E' },
  morning: { top: '#1D509C', mid: '#2C62AA', far: '#4F7FBF', near: '#7398C8', mosque: '#4470A8' },
  noon: { top: '#1A4C96', mid: '#2A5FA6', far: '#4D7EBD', near: '#7196C6', mosque: '#426EA6' },
  golden: { top: '#2A5596', mid: '#8F6232', far: '#9C7650', near: '#B89A72', mosque: '#76583A' },
  sunset: { top: '#262463', mid: '#9A4A3F', far: '#8E5063', near: '#6A3C55', mosque: '#4F2D47' },
  dusk: { top: '#141238', mid: '#4A3A80', far: '#3B3478', near: '#1E1B4C', mosque: '#17153D' },
};

/** Stars at fixed places (a small seeded random), so the night never jumps. */
const STARS = (() => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 84 }, () => ({
    x: random(),
    y: random(),
    r: 0.5 + random() * 1.2,
    o: 0.3 + random() * 0.6,
  }));
})();

/** Three sets of stars that breathe out of step: the night shimmers, never blinks. */
const STAR_SETS = [0, 1, 2].map((set) => STARS.filter((_, index) => index % 3 === set));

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

/** The sky's colours this moment, for what is drawn on it. */
export function useSkyPalette(): { sky: Sky; palette: SkyPalette; dark: boolean } {
  const { sky } = useSkyNow();
  return {
    sky,
    palette: SKY[sky.phase],
    dark: sky.phase === 'night' || sky.phase === 'dusk' || sky.phase === 'dawn',
  };
}

/**
 * The sky of this moment, painted at the top of a scrolling screen: it moves
 * with the content, so the moon never slides over the text. The hills stand at
 * `sceneY`; under them the picture melts into the page (`ground`), which is
 * where the rest of the screen lives.
 *
 * `body` hides the sun or the moon (the prayer screen: there the ring is the
 * only "now").
 */
export function SkyBackdrop({
  sceneY,
  ground,
  body = true,
  scrollY,
  top = 0,
}: {
  sceneY: number;
  ground: string;
  body?: boolean;
  /** The status bar's height: the sky is drawn under it, the words below it. */
  top?: number;
  /** The screen's scroll: far things move slower than near ones (depth). */
  scrollY?: SharedValue<number>;
}) {
  const { sky, now } = useSkyNow();
  const c = SKY[sky.phase];
  const { width: w } = useWindowDimensions();
  // Home stays mounted under the prayer screen: each sky needs its own gradient ids.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `${name}${uid}`;
  const H = sceneY + 200;
  const night = sky.body === 'moon';
  const stars = sky.phase === 'night' || sky.phase === 'dusk' || sky.phase === 'dawn';

  // The sun or the moon crosses the top of the screen as the day goes, on a
  // flat arc in the strip between the header and the words: left at dawn,
  // right at dusk. Anywhere lower it sat on the countdown or, with a large
  // phone font, on the place name.
  const x0 = w * 0.24;
  const x1 = w - 44;
  const rx = (x1 - x0) / 2;
  const baseY = top + 70;
  const ry = 12;
  const bx = x0 + rx - rx * Math.cos(Math.PI * sky.progress);
  const by = baseY - ry * Math.sin(Math.PI * sky.progress);
  const moon = moonPhase(now);
  const R = 15;

  const far = `M0 ${sceneY + 18} L${w * 0.1} ${sceneY - 10} L${w * 0.22} ${sceneY + 6} L${w * 0.36} ${sceneY - 24} L${w * 0.5} ${sceneY + 2} L${w * 0.64} ${sceneY - 18} L${w * 0.78} ${sceneY + 8} L${w * 0.9} ${sceneY - 8} L${w} ${sceneY + 4} L${w} ${H} L0 ${H} Z`;
  const near = `M0 ${sceneY + 44} C${w * 0.25} ${sceneY + 26} ${w * 0.45} ${sceneY + 50} ${w * 0.65} ${sceneY + 36} S${w * 0.9} ${sceneY + 22} ${w} ${sceneY + 28} L${w} ${H} L0 ${H} Z`;
  const ms = Math.min(1.1, w / 380);

  const twinkle = [useBreath(5200, 0), useBreath(6400, 900), useBreath(4600, 1700)];

  return (
    <View pointerEvents="none" style={[styles.backdrop, { height: H }]}>
      <Svg width={w} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id('sky')} x1="0" y1="0" x2="0" y2={H} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={c.top} />
            <Stop offset={String(Math.min(0.95, (sceneY + 10) / H))} stopColor={c.mid} />
            <Stop offset="1" stopColor={ground} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={w} height={H} fill={`url(#${id('sky')})`} />
      </Svg>

      {stars &&
        STAR_SETS.map((set, index) => (
          <Depth key={index} scrollY={scrollY} lag={STAR_LAG[index]}>
            <Animated.View
              // Drawn once into a GPU layer; the twinkle only fades the layer.
              renderToHardwareTextureAndroid
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: twinkle[index].interpolate({
                    inputRange: [0, 1],
                    // Barely moving: a quiet sky, not a blinking one.
                    outputRange: sky.phase === 'night' ? [0.75, 0.95] : [0.3, 0.42],
                  }),
                },
              ]}
            >
              <Svg width={w} height={sceneY}>
                {set.map((s, i) => (
                  <Circle
                    key={i}
                    cx={s.x * w}
                    cy={s.y * (sceneY - 10)}
                    r={s.r}
                    fill="#FFF6E0"
                    opacity={s.o}
                  />
                ))}
              </Svg>
            </Animated.View>
          </Depth>
        ))}

      <Depth scrollY={scrollY} lag={0.45}>
        {body && (
          <Animated.View
            renderToHardwareTextureAndroid
            style={[
              styles.glow,
              {
                left: bx - 70,
                top: by - 70,
              },
            ]}
          >
            {/* A small, still halo: a big one washed out the words around it. */}
            <Svg width={140} height={140}>
              <Defs>
                <RadialGradient
                  id={id('glow')}
                  cx={70}
                  cy={70}
                  r={70}
                  gradientUnits="userSpaceOnUse"
                >
                  <Stop
                    offset="0"
                    stopColor={night ? '#FFE7A8' : '#FFF1B8'}
                    stopOpacity={night ? 0.32 : 0.3}
                  />
                  <Stop offset="1" stopColor={night ? '#FFE7A8' : '#FFF1B8'} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={70} cy={70} r={70} fill={`url(#${id('glow')})`} />
            </Svg>
          </Animated.View>
        )}
        {body && (
          <Svg width={w} height={H} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient
                id={id('moonLight')}
                cx={bx - 5}
                cy={by - 5}
                r={R * 1.4}
                fx={bx - 5}
                fy={by - 5}
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor="#FFFBEA" />
                <Stop offset="1" stopColor="#F1E3BD" />
              </RadialGradient>
              <ClipPath id={id('lit')}>
                <Path d={litPath(bx, by, R, moon)} />
              </ClipPath>
            </Defs>
            {night ? (
              <G>
                {/* The dark side, faintly: earthshine. */}
                <Circle cx={bx} cy={by} r={R} fill="#FFFFFF" opacity={0.08} />
                <G clipPath={`url(#${id('lit')})`}>
                  <Circle cx={bx} cy={by} r={R} fill={`url(#${id('moonLight')})`} />
                  <Circle cx={bx - 5} cy={by - 4} r={4} fill="#B3A98E" opacity={0.25} />
                  <Circle cx={bx + 6} cy={by + 3} r={3} fill="#B3A98E" opacity={0.22} />
                  <Circle cx={bx - 1} cy={by + 8} r={2.4} fill="#B3A98E" opacity={0.2} />
                </G>
              </G>
            ) : (
              <Circle cx={bx} cy={by} r={R} fill="#FFF4C7" />
            )}
          </Svg>
        )}
      </Depth>

      <Svg width={w} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient
            id={id('ground')}
            x1="0"
            y1={sceneY}
            x2="0"
            y2={H}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={c.near} />
            <Stop offset="0.75" stopColor={ground} />
          </LinearGradient>
        </Defs>

        <Path d={far} fill={c.far} opacity={0.8} />
        <Mosque x={w - 120 * ms - 22} y={sceneY + 32 - 92 * ms} scale={ms} color={c.mosque} />
        <Path d={near} fill={`url(#${id('ground')})`} />
        <Rect x={0} y={H - 2} width={w} height={2} fill={ground} />
      </Svg>
    </View>
  );
}

/** How much each star layer lags behind the scroll: the farther, the more. */
const STAR_LAG = [0.62, 0.5, 0.38];

/**
 * A layer of the sky that scrolls slower than the page, by `lag` (0 = with
 * the page, 1 = stays put), so the sky has depth. Runs on the UI thread.
 */
function Depth({
  scrollY,
  lag,
  children,
}: {
  scrollY?: SharedValue<number>;
  lag: number;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: scrollY ? Math.max(0, scrollY.value) * lag : 0 }],
  }));
  return (
    <Reanimated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
  glow: { position: 'absolute', width: 140, height: 140 },
});
