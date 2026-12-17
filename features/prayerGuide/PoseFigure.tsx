import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';

import {
  FIGURES,
  FIGURES_WOMEN,
  GROUND,
  HEAD_R,
  WIDTH,
  type Pose,
} from '../../services/prayerGuide/poses';
import { useColors } from '../../theme';

const points = (list: [number, number][]) => list.map((point) => point.join(',')).join(' ');

/** A faceless figure in one position of the prayer, facing the qibla on the left. */
export function PoseFigure({
  pose,
  height = 180,
  women = false,
}: {
  pose: Pose;
  height?: number;
  women?: boolean;
}) {
  const colors = useColors();
  const figure = (women ? FIGURES_WOMEN : FIGURES)[pose];
  const [hx, hy] = figure.head;
  const stroke = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

  return (
    <Svg width={(height * 100) / 120} height={height} viewBox="0 0 100 120">
      <Line
        x1={6}
        x2={98}
        y1={GROUND + 5}
        y2={GROUND + 5}
        stroke={colors.divider}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {figure.robe && (
        <Polygon
          points={points(figure.robe)}
          fill={colors.textPrimary}
          stroke={colors.textPrimary}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      )}
      <Polyline
        points={points(figure.legs)}
        stroke={colors.textPrimary}
        strokeWidth={WIDTH.legs}
        {...stroke}
      />
      <Polyline
        points={points(figure.torso)}
        stroke={colors.textPrimary}
        strokeWidth={WIDTH.torso}
        {...stroke}
      />
      <Polyline
        points={points(figure.arm)}
        stroke={colors.accent}
        strokeWidth={WIDTH.arm}
        {...stroke}
      />
      <Circle cx={hx} cy={hy} r={HEAD_R} fill={colors.textPrimary} />
    </Svg>
  );
}
