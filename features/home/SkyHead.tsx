import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme, type SkyColors } from '../../theme';

/** Between the two columns of words and over the line, never behind a letter: across and down in percent, size. */
const STARS: readonly (readonly [number, number, number])[] = [
  [47, 7, 0.9],
  [57, 4, 1.1],
  [61, 17, 1.4],
  [52, 23, 0.9],
  [67, 29, 1.1],
  [57, 34, 0.9],
  [50, 41, 1.2],
  [65, 43, 0.9],
  [30, 50, 1.2],
  [42, 55, 0.9],
  [58, 50, 1.3],
  [71, 55, 1],
  [81, 50, 1.1],
];

/**
 * The head of Today lies on the sky of the hour: dawn, day, a low sun, night.
 * At the foot it runs out into the page, so there is no edge between them.
 */
export function SkyHead({ sky, children }: { sky: SkyColors; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={sky.top} />
            <Stop offset="0.45" stopColor={sky.mid} />
            <Stop offset="0.8" stopColor={sky.low} />
            <Stop offset="1" stopColor={colors.background} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#sky)" />
        {sky.stars &&
          STARS.map(([x, y, r]) => (
            <Circle key={x} cx={`${x}%`} cy={`${y}%`} r={r} fill="#FFF3D6" fillOpacity={0.55} />
          ))}
      </Svg>
      {children}
    </View>
  );
}
