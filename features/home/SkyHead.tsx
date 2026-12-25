import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme, type SkyColors } from '../../theme';

/** Beside the words, never behind a letter: across and down in percent, size. */
const STARS: readonly (readonly [number, number, number])[] = [
  [7, 19, 1.2],
  [15, 31, 0.9],
  [5, 43, 1],
  [20, 52, 1.3],
  [34, 57, 0.9],
  [50, 14, 0.9],
  [62, 55, 1.1],
  [73, 60, 0.9],
  [84, 47, 1.3],
  [94, 38, 0.9],
  [88, 25, 1.1],
  [79, 17, 0.9],
];

type Ridge = readonly (readonly [number, number])[];
/** The ranges at the foot of the sky, far to near: across as a share, height over the foot. */
const FAR: Ridge = [
  [0, 66],
  [0.07, 90],
  [0.16, 60],
  [0.27, 88],
  [0.37, 64],
  [0.48, 76],
  [0.6, 60],
  [0.7, 84],
  [0.8, 66],
  [0.89, 100],
  [1, 72],
];
const MIDDLE: Ridge = [
  [0, 54],
  [0.11, 43],
  [0.21, 58],
  [0.35, 44],
  [0.5, 52],
  [0.63, 41],
  [0.78, 60],
  [0.9, 46],
  [1, 56],
];
/** The nearest is the page itself: the names of the day's graph stand on it. */
const NEAR: Ridge = [
  [0, 32],
  [0.12, 27],
  [0.3, 35],
  [0.5, 29],
  [0.72, 34],
  [0.88, 27],
  [1, 32],
];
const RANGE = 104;

/** A range as a closed path; `soft` rounds the peaks from middle to middle. */
function range(ridge: Ridge, width: number, soft: number): string {
  const at = ridge.map(([x, up]) => [x * width, RANGE - up] as const);
  let d = `M0 ${RANGE}L0 ${at[0][1]}`;
  for (let i = 1; i < at.length - 1; i++) {
    const [x, y] = at[i];
    const from = [x + (at[i - 1][0] - x) * soft, y + (at[i - 1][1] - y) * soft];
    const to = [x + (at[i + 1][0] - x) * soft, y + (at[i + 1][1] - y) * soft];
    d += `L${from[0]} ${from[1]}Q${x} ${y} ${to[0]} ${to[1]}`;
  }
  return `${d}L${width} ${at[at.length - 1][1]}L${width} ${RANGE}Z`;
}

/**
 * The head of Today: the sky of the hour — dawn, day, a low sun, night — over
 * three ranges of mountains. The nearest has the colour of the page, so the
 * page begins as land under the sky, without an edge.
 */
export function SkyHead({ sky, children }: { sky: SkyColors; children: ReactNode }) {
  const { colors } = useTheme();
  // A little over the edge: rounded down to pixels, the sky would show beside the land.
  const width = useWindowDimensions().width + 2;
  return (
    <View>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={sky.top} />
            <Stop offset="0.45" stopColor={sky.mid} />
            <Stop offset="0.8" stopColor={sky.low} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#sky)" />
        {sky.stars &&
          STARS.map(([x, y, r]) => (
            <Circle key={x} cx={`${x}%`} cy={`${y}%`} r={r} fill="#FFF3D6" fillOpacity={0.55} />
          ))}
      </Svg>
      <Svg style={styles.land} width={width} height={RANGE} pointerEvents="none">
        <Path d={range(FAR, width, 0.12)} fill={colors.background} fillOpacity={0.5} />
        <Path d={range(MIDDLE, width, 0.25)} fill={colors.background} fillOpacity={0.65} />
        <Path d={range(NEAR, width, 0.5)} fill={colors.background} />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  land: { position: 'absolute', left: 0, bottom: 0 },
});
