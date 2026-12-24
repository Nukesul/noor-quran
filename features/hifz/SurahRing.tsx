import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import Svg, { G, Path } from 'react-native-svg';

import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { ringArcs, type ArcState } from '../../services/hifz/ring';
import { ARABIC_FONT, SERIF_SEMI, spacing, useColors } from '../../theme';

/** Due today: a soft gold — an invitation to review, not an alarm. */
const DUE = '#E3BC6A';
const STROKE = 20;
/** The touch area of an arc, wider than its line so a finger finds it. */
const HIT = 44;
const ORDER: readonly ArcState[] = ['due', 'learning', 'learned', 'new'];

function arcPath(cx: number, cy: number, r: number, from: number, to: number): string {
  const point = (angle: number) => [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  const [x0, y0] = point(from);
  const [x1, y1] = point(to);
  const large = to - from > Math.PI ? 1 : 0;
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

/**
 * A surah as a ring, one arc per ayah (or per group in long surahs), coloured
 * by where its memorization stands. Tap an arc to open its ayahs.
 */
export function SurahRing({
  surahNumber,
  total,
  arabicName,
  progress,
  today,
  onOpenAyah,
  size = 232,
}: {
  surahNumber: number;
  total: number;
  arabicName: string;
  progress: HifzProgressMap;
  today: number;
  onOpenAyah: (ayah: number) => void;
  size?: number;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const arcs = useMemo(
    () => ringArcs(surahNumber, total, progress, today),
    [surahNumber, total, progress, today],
  );
  // Counts are per ayah, whatever the grouping of the arcs.
  const counts = useMemo(() => {
    const result: Record<ArcState, number> = { due: 0, learning: 0, learned: 0, new: 0 };
    ringArcs(surahNumber, total, progress, today, total).forEach((arc) => (result[arc.state] += 1));
    return result;
  }, [surahNumber, total, progress, today]);

  const fill: Record<ArcState, string> = {
    due: DUE,
    learning: colors.accent,
    learned: colors.accent,
    new: colors.divider,
  };
  const half = size / 2;
  const r = half - HIT / 2;
  const step = (2 * Math.PI) / arcs.length;
  // A hair of air between arcs, so single ayahs read as pieces.
  const gap = Math.min(step * 0.18, 0.05);
  const top = -Math.PI / 2;

  return (
    <View style={styles.wrap}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          {arcs.map((arc, index) => {
            const d = arcPath(
              half,
              half,
              r,
              top + index * step + gap / 2,
              top + (index + 1) * step - gap / 2,
            );
            return (
              <G key={arc.from} onPress={() => onOpenAyah(arc.from)}>
                <Path d={d} stroke="transparent" strokeWidth={HIT} fill="none" />
                <Path
                  d={d}
                  stroke={fill[arc.state]}
                  strokeOpacity={arc.state === 'learning' ? 0.4 : 1}
                  strokeWidth={STROKE}
                  strokeLinecap="butt"
                  fill="none"
                />
              </G>
            );
          })}
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <ArabicText inline style={[styles.arabic, { color: colors.textPrimary }]}>
            {arabicName}
          </ArabicText>
          <Text style={[styles.count, { color: colors.textPrimary }]}>
            {counts.learned} / {total}
          </Text>
          <Text style={[styles.countLabel, { color: colors.textSecondary }]}>
            {t('hifz.ring.learned')}
          </Text>
        </View>
      </View>

      <View style={styles.legend}>
        {ORDER.map((state) => (
          <View key={state} style={styles.legendItem}>
            <View
              style={[
                styles.swatch,
                { backgroundColor: fill[state], opacity: state === 'learning' ? 0.4 : 1 },
              ]}
            />
            <Text style={[styles.legendText, { color: colors.textSecondary }]}>
              {t(`hifz.ring.${state}`)} {counts[state]}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', rowGap: spacing.md },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  arabic: { fontFamily: ARABIC_FONT, fontSize: 34, lineHeight: 64 },
  count: { fontFamily: SERIF_SEMI, fontSize: 20, textAlign: 'center' },
  countLabel: { fontSize: 15, textAlign: 'center' },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.md,
    rowGap: 6,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', columnGap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 15 },
});
