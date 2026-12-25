import Feather from '@expo/vector-icons/Feather';
import { useEffect, useRef, type ComponentProps } from 'react';
import { ActivityIndicator, Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tap } from '../../../components/motion';

import { useTranslation } from '../../../locales';
import { PLAYBACK_RATES } from '../../../services/audio/recitation';
import { spacing, useColors } from '../../../theme';
import type { Recitation } from '../useRecitation';
import { haptic } from './VerseToolbar';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

interface AudioPanelProps {
  recitation: Recitation;
  versesCount: number;
  /** The compact bar, for while the page is being read. */
  collapsed: boolean;
  /** The phone lies on its side: narrower, in the middle, over the phone's own line. */
  low?: boolean;
  onExpand: () => void;
  onCollapse: () => void;
}

/**
 * Audio controls floating over the page while a recitation is on.
 *
 * Two settled states, never in between:
 * - a slim bar while reading — play/pause, where you are, speed, next — so the
 *   essentials stay one tap away without covering the text;
 * - the full panel when reached for — every control, speed as four plain
 *   choices rather than a button to cycle.
 * Scrolling the page brings the bar; tapping the bar, the headphones or an
 * ayah brings the panel.
 */
export function AudioPanel({
  recitation,
  versesCount,
  collapsed,
  low = false,
  onExpand,
  onCollapse,
}: AudioPanelProps) {
  const { t } = useTranslation();
  const colors = useColors();

  const { bottom } = useSafeAreaInsets();
  const place = low && [styles.low, { bottom: Math.max(bottom, spacing.sm) }];
  const appear = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(appear, {
      toValue: 1,
      damping: 20,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [appear]);

  // Each state fades and rises into place, so the switch reads as one surface
  // changing size rather than two things swapping.
  const morph = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    morph.setValue(0);
    Animated.timing(morph, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [collapsed, morph]);

  const { ayah, isPlaying, isLoading, failed, rate, repeat, position, duration } = recitation;
  if (ayah === null) return null;

  const fraction = duration > 0 ? Math.min(1, position / duration) : 0;
  const playIcon: FeatherIconName = isPlaying ? 'pause' : 'play';
  const playLabel = isPlaying ? t('reader.audio.pause') : t('reader.audio.play');
  const surface = {
    backgroundColor: colors.background,
    borderColor: colors.divider,
    shadowColor: colors.shadow,
  };
  const morphStyle = {
    opacity: morph,
    transform: [{ translateY: morph.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
  };

  const progressLine = (
    <View style={[styles.track, { backgroundColor: colors.divider }]}>
      <View
        style={[styles.trackFill, { backgroundColor: colors.accent, width: `${fraction * 100}%` }]}
      />
    </View>
  );

  const playButton = (size: number) => (
    <Tap
      onPress={() => {
        haptic();
        recitation.toggle();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={playLabel}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2 },
        styles.play,
        { backgroundColor: colors.accent },
        pressed && styles.pressedScale,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={colors.onAccent} />
      ) : (
        <Feather
          name={playIcon}
          size={Math.round(size * 0.4)}
          color={colors.onAccent}
          // The play triangle's visual centre sits left of its box.
          style={isPlaying ? undefined : { marginLeft: size * 0.05 }}
        />
      )}
    </Tap>
  );

  const enter = {
    opacity: appear,
    transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
  };

  if (collapsed) {
    return (
      <Animated.View pointerEvents="box-none" style={[styles.layer, place, enter]}>
        <Animated.View style={[styles.bar, surface, morphStyle]}>
          {progressLine}
          <View style={styles.barRow}>
            {playButton(40)}

            <Tap
              onPress={() => {
                haptic();
                onExpand();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('reader.audio.expand')}
              style={styles.barInfo}
            >
              <Text style={[styles.barTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                {t('reader.audio.ayahOf', { ayah, total: versesCount })}
              </Text>
              <Text style={[styles.barMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                {failed
                  ? t('reader.audio.failedShort')
                  : isLoading
                    ? t('reader.audio.loading')
                    : [`${rate}×`, repeat ? t('reader.audio.repeatOn') : null]
                        .filter(Boolean)
                        .join(' · ')}
              </Text>
            </Tap>

            <SmallButton
              icon="skip-forward"
              label={t('reader.audio.next')}
              onPress={recitation.next}
              color={ayah < versesCount ? colors.textPrimary : colors.divider}
            />
            <SmallButton
              icon="chevron-up"
              label={t('reader.audio.expand')}
              onPress={onExpand}
              color={colors.textSecondary}
            />
          </View>
        </Animated.View>
      </Animated.View>
    );
  }

  return (
    <Animated.View pointerEvents="box-none" style={[styles.layer, place, enter]}>
      <Animated.View style={[styles.panel, surface, morphStyle]}>
        <View style={styles.header}>
          <SmallButton
            icon="chevron-down"
            label={t('reader.audio.collapse')}
            onPress={onCollapse}
            color={colors.textSecondary}
          />
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t('reader.audio.ayahOf', { ayah, total: versesCount })}
            </Text>
            {(isLoading || failed) && (
              <Text style={[styles.status, { color: colors.textSecondary }]}>
                {failed ? t('reader.audio.failed') : t('reader.audio.loading')}
              </Text>
            )}
          </View>
          <SmallButton
            icon="x"
            label={t('reader.audio.close')}
            onPress={recitation.stop}
            color={colors.textSecondary}
          />
        </View>

        {progressLine}

        <View style={styles.transport}>
          <SmallButton
            icon="skip-back"
            label={t('reader.audio.previous')}
            onPress={recitation.previous}
            color={colors.textPrimary}
            big
          />
          {playButton(60)}
          <SmallButton
            icon="skip-forward"
            label={t('reader.audio.next')}
            onPress={recitation.next}
            color={ayah < versesCount ? colors.textPrimary : colors.divider}
            big
          />
        </View>

        <View style={styles.options}>
          <View style={[styles.rates, { borderColor: colors.divider }]}>
            {PLAYBACK_RATES.map((option) => {
              const active = option === rate;
              return (
                <Tap
                  key={option}
                  onPress={() => {
                    haptic();
                    recitation.setRate(option);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={t('reader.audio.speed', { rate: option })}
                  style={[styles.rate, active && { backgroundColor: colors.verseSelected }]}
                >
                  <Text
                    style={[
                      styles.rateText,
                      { color: active ? colors.textPrimary : colors.textSecondary },
                      active && styles.rateActive,
                    ]}
                  >
                    {`${option}×`}
                  </Text>
                </Tap>
              );
            })}
          </View>

          <Tap
            onPress={() => {
              haptic();
              recitation.toggleRepeat();
            }}
            accessibilityRole="switch"
            accessibilityState={{ checked: repeat }}
            accessibilityLabel={t('reader.audio.repeat')}
            style={[
              styles.repeat,
              { borderColor: repeat ? colors.accent : colors.divider },
              repeat && { backgroundColor: colors.accentSoft },
            ]}
          >
            <Feather
              name="repeat"
              size={16}
              color={repeat ? colors.accent : colors.textSecondary}
            />
            <Text
              style={[styles.repeatText, { color: repeat ? colors.accent : colors.textSecondary }]}
            >
              {t('reader.audio.repeatShort')}
            </Text>
          </Tap>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

interface SmallButtonProps {
  icon: FeatherIconName;
  label: string;
  onPress: () => void;
  color: string;
  big?: boolean;
}

function SmallButton({ icon, label, onPress, color, big }: SmallButtonProps) {
  return (
    <Tap
      onPress={() => {
        haptic();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [big ? styles.bigIcon : styles.icon, pressed && styles.pressed]}
    >
      <Feather name={icon} size={big ? 26 : 20} color={color} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
  },
  low: { left: undefined, right: undefined, alignSelf: 'center', width: 520 },
  bar: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.sm,
    paddingRight: spacing.xs,
    height: 60,
  },
  barInfo: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    alignSelf: 'stretch',
  },
  barTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  barMeta: {
    fontSize: 15,
    lineHeight: 20,
  },
  panel: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  status: {
    fontSize: 15,
    lineHeight: 20,
  },
  track: {
    height: 3,
    marginHorizontal: 0,
  },
  trackFill: {
    height: 3,
  },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.xl,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  play: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigIcon: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  options: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  rates: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 3,
  },
  rate: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateText: {
    fontSize: 15,
  },
  rateActive: {
    fontWeight: '600',
  },
  repeat: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    height: 44,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
  },
  repeatText: {
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.55,
  },
  pressedScale: {
    transform: [{ scale: 0.94 }],
  },
});
