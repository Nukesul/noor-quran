import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { BackButton } from '../../components/BackButton';
import { NavRow } from '../../components/NavRow';
import { useTranslation } from '../../locales';
import {
  FACING_TOLERANCE,
  qiblaBearing,
  turnToQibla,
  unwrapDegrees,
} from '../../services/prayer/qibla';
import { usePrayerState } from '../../services/prayer/prayerStore';
import { screenPadding, spacing, tabular, type, typography, useColors } from '../../theme';
import { useHeading } from './useHeading';

/**
 * Which way to pray. A dial that turns with the phone, the Kaaba marked on
 * it, and a fixed pointer at the top: turn until the two meet. Without a
 * compass the dial stays still, north up, and the words say how to use it.
 */
export function QiblaScreen({
  onBack,
  onChoosePlace,
}: {
  onBack: () => void;
  onChoosePlace: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const { width } = useWindowDimensions();
  const place = usePrayerState()?.place ?? null;
  const compass = useHeading();

  const bearing = useMemo(() => (place ? qiblaBearing(place) : null), [place]);
  const live = compass.status === 'live';
  const heading = live ? compass.heading : 0;
  const turn = bearing === null ? 0 : turnToQibla(heading, bearing);
  const facing = live && bearing !== null && Math.abs(turn) <= FACING_TOLERANCE;

  // One continuous angle, so passing north does not spin the dial all the way round.
  const angle = useSharedValue(0);
  const last = useRef(0);
  useEffect(() => {
    last.current = unwrapDegrees(last.current, heading);
    angle.value = withTiming(last.current, { duration: 160, easing: Easing.out(Easing.quad) });
  }, [heading, angle]);
  const dialStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-angle.value}deg` }] }));

  // A light tap in the hand when the phone comes round to the qibla.
  const wasFacing = useRef(false);
  useEffect(() => {
    if (facing && !wasFacing.current && Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
    wasFacing.current = facing;
  }, [facing]);

  const size = Math.min(width - screenPadding * 2, 300);
  const mark = facing ? colors.accent : colors.textPrimary;

  let guide: string;
  if (compass.status === 'denied') guide = t('qibla.denied');
  else if (compass.status === 'none') guide = t('qibla.noCompass');
  else guide = t('qibla.live');

  const headline = !live
    ? null
    : facing
      ? t('qibla.facing')
      : turn > 0
        ? t('qibla.turnRight', { deg: Math.round(turn) })
        : t('qibla.turnLeft', { deg: Math.round(-turn) });

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('qibla.title')}</Text>

        {!place || bearing === null ? (
          <>
            <Text style={[type.body, { color: colors.textSecondary }]}>{t('prayer.noCity')}</Text>
            <NavRow icon="map-pin" accent title={t('qibla.choosePlace')} onPress={onChoosePlace} />
          </>
        ) : (
          <>
            <View style={styles.placeRow}>
              <Feather name="map-pin" size={16} color={colors.textSecondary} />
              <Text style={[type.small, { color: colors.textSecondary }]}>{place.name}</Text>
            </View>

            {/* The phone's own direction: a fixed pointer above the dial. */}
            <View style={styles.dialBox}>
              <Svg width={24} height={18} style={styles.pointer}>
                <Path d="M12 18 L2 2 L22 2 Z" fill={mark} />
              </Svg>
              <Reanimated.View style={[{ width: size, height: size }, dialStyle]}>
                <Dial size={size} bearing={bearing} facing={facing} />
              </Reanimated.View>
            </View>

            <Text
              accessibilityLiveRegion="polite"
              style={[styles.headline, { color: facing ? colors.accent : colors.textPrimary }]}
            >
              {headline ?? t('qibla.bearing', { deg: Math.round(bearing) })}
            </Text>
            {headline && (
              <Text style={[type.body, tabular, { color: colors.textSecondary }]}>
                {t('qibla.bearing', { deg: Math.round(bearing) })}
              </Text>
            )}
            <Text style={[type.body, styles.guide, { color: colors.textSecondary }]}>{guide}</Text>
            {live && compass.accuracy <= 1 && (
              <View style={styles.warn}>
                <Feather name="alert-circle" size={18} color={colors.highlight} />
                <Text style={[type.small, styles.warnText, { color: colors.textPrimary }]}>
                  {t('qibla.calibrate')}
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** The compass card, north up: drawn once, turned as a whole. */
function Dial({ size, bearing, facing }: { size: number; bearing: number; facing: boolean }) {
  const { t } = useTranslation();
  const colors = useColors();
  const c = size / 2;
  const r = c - 6;
  const rad = ((bearing - 90) * Math.PI) / 180;
  const kx = c + (r - 26) * Math.cos(rad);
  const ky = c + (r - 26) * Math.sin(rad);
  const line = facing ? colors.accent : colors.textPrimary;

  return (
    <Svg width={size} height={size}>
      <Circle cx={c} cy={c} r={r} fill={colors.surface} />
      {Array.from({ length: 72 }, (_, index) => {
        const a = ((index * 5 - 90) * Math.PI) / 180;
        const long = index % 6 === 0;
        const inner = r - (long ? 14 : 7);
        return (
          <Line
            key={index}
            x1={c + inner * Math.cos(a)}
            y1={c + inner * Math.sin(a)}
            x2={c + (r - 2) * Math.cos(a)}
            y2={c + (r - 2) * Math.sin(a)}
            stroke={colors.textSecondary}
            strokeWidth={long ? 2 : 1}
            opacity={long ? 0.8 : 0.45}
          />
        );
      })}
      <SvgText
        x={c}
        y={34}
        fontSize={20}
        fontWeight="700"
        fill={colors.highlight}
        textAnchor="middle"
      >
        {t('qibla.north')}
      </SvgText>
      {/* From the centre to the Kaaba. */}
      <Line x1={c} y1={c} x2={kx} y2={ky} stroke={line} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={c} cy={c} r={6} fill={line} />
      <G rotation={bearing} origin={`${kx}, ${ky}`}>
        <Rect x={kx - 13} y={ky - 13} width={26} height={26} rx={3} fill="#1B1B1B" />
        <Rect x={kx - 13} y={ky - 6} width={26} height={4} fill="#D9B45A" />
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl, alignItems: 'stretch' },
  title: { ...typography.surahName, marginTop: spacing.sm, marginBottom: spacing.sm },
  placeRow: { flexDirection: 'row', alignItems: 'center', columnGap: 6 },
  dialBox: { alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.lg },
  pointer: { marginBottom: 4 },
  headline: { fontSize: 26, lineHeight: 32, fontWeight: '700', textAlign: 'center' },
  guide: { marginTop: spacing.md },
  warn: {
    flexDirection: 'row',
    columnGap: spacing.sm,
    alignItems: 'flex-start',
    marginTop: spacing.md,
  },
  warnText: { flex: 1 },
});
