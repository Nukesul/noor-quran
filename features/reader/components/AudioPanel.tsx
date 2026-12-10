import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useTranslation } from '../../../locales';
import { spacing, touchTarget, useColors } from '../../../theme';
import type { Recitation } from '../useRecitation';

interface AudioPanelProps {
  recitation: Recitation;
  versesCount: number;
  /** Collapsed to a small pill so it stays out of the text while reading. */
  collapsed: boolean;
  onExpand: () => void;
}

/** A light tick under the thumb for every control, so a press is felt. */
function tap() {
  void Haptics.selectionAsync().catch(() => undefined);
}

/**
 * Audio controls that float over the page while a recitation is on.
 *
 * Absent until something is played. Full while the listener is reaching for
 * it; a small pill in the corner once they go back to scrolling, so the text
 * gets the screen. One tap on the pill brings the controls back.
 */
export function AudioPanel({ recitation, versesCount, collapsed, onExpand }: AudioPanelProps) {
  const { t } = useTranslation();
  const colors = useColors();

  const appear = useRef(new Animated.Value(0)).current;
  const expanded = useRef(new Animated.Value(collapsed ? 0 : 1)).current;

  useEffect(() => {
    Animated.spring(appear, {
      toValue: 1,
      damping: 20,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [appear]);

  useEffect(() => {
    Animated.timing(expanded, {
      toValue: collapsed ? 0 : 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [collapsed, expanded]);

  const { ayah, isPlaying, isLoading, failed, rate, repeat } = recitation;
  if (ayah === null) return null;

  const enter = {
    opacity: appear,
    transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
  };

  const playIcon = isPlaying ? 'pause' : 'play';
  const playLabel = isPlaying ? t('reader.audio.pause') : t('reader.audio.play');

  return (
    <Animated.View pointerEvents="box-none" style={[styles.layer, enter]}>
      {/* The pill: present only while collapsed. */}
      {collapsed && (
        <Animated.View
          style={{
            opacity: expanded.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          }}
        >
          <Pressable
            onPress={() => {
              tap();
              onExpand();
            }}
            accessibilityRole="button"
            accessibilityLabel={t('reader.audio.expand')}
            style={({ pressed }) => [
              styles.pill,
              {
                backgroundColor: colors.background,
                borderColor: colors.divider,
                shadowColor: colors.shadow,
              },
              pressed && styles.pressed,
            ]}
          >
            <Pressable
              onPress={() => {
                tap();
                recitation.toggle();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={playLabel}
              style={[styles.pillPlay, { backgroundColor: colors.textPrimary }]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.background} />
              ) : (
                <Feather name={playIcon} size={16} color={colors.background} />
              )}
            </Pressable>
            <Text style={[styles.pillText, { color: colors.textPrimary }]}>
              {t('reader.audio.ayahShort', { ayah })}
            </Text>
            <Feather name="chevron-up" size={18} color={colors.textSecondary} />
          </Pressable>
        </Animated.View>
      )}

      {!collapsed && (
        <Animated.View
          style={[
            styles.panel,
            {
              backgroundColor: colors.background,
              borderColor: colors.divider,
              shadowColor: colors.shadow,
              opacity: expanded,
              transform: [
                {
                  translateY: expanded.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
                },
              ],
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t('reader.audio.ayahOf', { ayah, total: versesCount })}
            </Text>
            {isLoading && (
              <Text style={[styles.status, { color: colors.textSecondary }]}>
                {t('reader.audio.loading')}
              </Text>
            )}
            <View style={styles.headerSpacer} />
            <IconButton
              icon="x"
              label={t('reader.audio.close')}
              onPress={recitation.stop}
              color={colors.textSecondary}
            />
          </View>

          {failed && (
            <Text style={[styles.failed, { color: colors.textSecondary }]}>
              {t('reader.audio.failed')}
            </Text>
          )}

          <View style={styles.controls}>
            <Pressable
              onPress={() => {
                tap();
                recitation.cycleRate();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('reader.audio.speed', { rate })}
              style={({ pressed }) => [
                styles.rate,
                { borderColor: rate === 1 ? colors.divider : colors.accent },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.rateText,
                  { color: rate === 1 ? colors.textPrimary : colors.accent },
                ]}
              >
                {`${rate}×`}
              </Text>
            </Pressable>

            <IconButton
              icon="skip-back"
              label={t('reader.audio.previous')}
              onPress={recitation.previous}
              color={colors.textPrimary}
            />

            <Pressable
              onPress={() => {
                tap();
                recitation.toggle();
              }}
              accessibilityRole="button"
              accessibilityLabel={playLabel}
              style={({ pressed }) => [
                styles.play,
                { backgroundColor: colors.textPrimary },
                pressed && styles.pressedScale,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <Feather
                  name={playIcon}
                  size={26}
                  color={colors.background}
                  // The play triangle's visual centre sits left of its box.
                  style={isPlaying ? undefined : styles.playNudge}
                />
              )}
            </Pressable>

            <IconButton
              icon="skip-forward"
              label={t('reader.audio.next')}
              onPress={recitation.next}
              color={ayah < versesCount ? colors.textPrimary : colors.divider}
            />

            <Pressable
              onPress={() => {
                tap();
                recitation.toggleRepeat();
              }}
              accessibilityRole="switch"
              accessibilityState={{ checked: repeat }}
              accessibilityLabel={t('reader.audio.repeat')}
              style={({ pressed }) => [
                styles.repeat,
                repeat && { backgroundColor: colors.accentSoft },
                pressed && styles.pressed,
              ]}
            >
              <Feather
                name="repeat"
                size={20}
                color={repeat ? colors.accent : colors.textSecondary}
              />
              {repeat && <View style={[styles.repeatDot, { backgroundColor: colors.accent }]} />}
            </Pressable>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

interface IconButtonProps {
  icon: 'x' | 'skip-back' | 'skip-forward';
  label: string;
  onPress: () => void;
  color: string;
}

function IconButton({ icon, label, onPress, color }: IconButtonProps) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
    >
      <Feather name={icon} size={icon === 'x' ? 20 : 24} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    alignItems: 'flex-end',
  },
  panel: {
    alignSelf: 'stretch',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.xs,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  status: {
    fontSize: 14,
    lineHeight: 20,
    marginLeft: spacing.sm,
  },
  headerSpacer: {
    flex: 1,
  },
  failed: {
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.xs,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  icon: {
    width: touchTarget + 4,
    height: touchTarget + 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playNudge: {
    marginLeft: 3,
  },
  rate: {
    minWidth: 56,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  rateText: {
    fontSize: 15,
    fontWeight: '600',
  },
  repeat: {
    width: 56,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatDot: {
    position: 'absolute',
    bottom: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    paddingLeft: spacing.xs + 2,
    paddingRight: spacing.md,
    height: 52,
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  pillPlay: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
  pressedScale: {
    transform: [{ scale: 0.94 }],
  },
});
