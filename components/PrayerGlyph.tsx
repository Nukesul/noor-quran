import Svg, { Circle, G, Line, Path } from 'react-native-svg';

import type { DayTime } from '../services/prayer/prayerTimes';

/**
 * A small picture of where the sun is at each time of the day: still under the
 * horizon at Fajr, rising, high at Dhuhr, lower at Asr, setting, and the moon
 * at Isha. One look tells which prayer a chip or a row is about.
 */
export function PrayerGlyph({
  name,
  size = 22,
  color,
}: {
  name: DayTime;
  size?: number;
  color: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <GlyphShapes name={name} color={color} />
    </Svg>
  );
}

/** The same picture as a group, to place inside another drawing (24×24 units). */
export function GlyphShapes({
  name,
  color,
  x = 0,
  y = 0,
  scale = 1,
}: {
  name: DayTime;
  color: string;
  x?: number;
  y?: number;
  scale?: number;
}) {
  const stroke = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, fill: 'none' };
  const horizon = <Line x1={3} y1={18} x2={21} y2={18} {...stroke} />;
  let body: React.ReactNode = null;
  switch (name) {
    case 'fajr':
      // Light before the sun: rays fanning up from under the horizon, the last star.
      body = (
        <>
          {horizon}
          {[-60, -30, 0, 30, 60].map((deg) => {
            const a = ((deg - 90) * Math.PI) / 180;
            return (
              <Line
                key={deg}
                x1={12 + Math.cos(a) * 3.5}
                y1={18 + Math.sin(a) * 3.5}
                x2={12 + Math.cos(a) * 8}
                y2={18 + Math.sin(a) * 8}
                {...stroke}
              />
            );
          })}
          <Circle cx={19.5} cy={5} r={1.2} fill={color} />
        </>
      );
      break;
    case 'sunrise':
    case 'maghrib': {
      const up = name === 'sunrise';
      body = (
        <>
          {horizon}
          <Path d="M7.5 18 A4.5 4.5 0 0 1 16.5 18" {...stroke} />
          <Path d={up ? 'M9.5 8 L12 5.5 L14.5 8' : 'M9.5 5.5 L12 8 L14.5 5.5'} {...stroke} />
        </>
      );
      break;
    }
    case 'dhuhr':
      body = (
        <>
          <Circle cx={12} cy={10} r={3.6} {...stroke} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const a = (deg * Math.PI) / 180;
            return (
              <Line
                key={deg}
                x1={12 + Math.cos(a) * 6}
                y1={10 + Math.sin(a) * 6}
                x2={12 + Math.cos(a) * 7.8}
                y2={10 + Math.sin(a) * 7.8}
                {...stroke}
              />
            );
          })}
          <Line x1={3} y1={21} x2={21} y2={21} {...stroke} />
        </>
      );
      break;
    case 'asr':
      body = (
        <>
          {horizon}
          <Circle cx={15} cy={10.5} r={3.4} {...stroke} />
          <Line x1={15} y1={4} x2={15} y2={5.2} {...stroke} />
          <Line x1={21} y1={10.5} x2={19.8} y2={10.5} {...stroke} />
          <Line x1={9} y1={10.5} x2={10.2} y2={10.5} {...stroke} />
        </>
      );
      break;
    case 'isha':
      body = (
        <>
          <Path d="M15 4.5 A7.5 7.5 0 1 0 19.5 16 A6 6 0 0 1 15 4.5 Z" {...stroke} />
          <Circle cx={18.5} cy={6.5} r={1.1} fill={color} />
        </>
      );
      break;
  }
  return <G transform={`translate(${x} ${y}) scale(${scale})`}>{body}</G>;
}
