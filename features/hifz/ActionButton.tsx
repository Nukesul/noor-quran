import { Pressable, StyleSheet, Text } from 'react-native';

import { spacing, useColors } from '../../theme';

/** Buttons in the session are at least this tall. */
export const BUTTON_HEIGHT = 56;

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  /** Filled for the one main action on a screen, outlined for everything else. */
  variant?: 'primary' | 'outline';
  disabled?: boolean;
  /** Lets three buttons share a row at equal width. */
  flex?: boolean;
  accessibilityLabel?: string;
}

/**
 * The one button shape of the memorization screens.
 *
 * Rating buttons use `outline` three times over on purpose: if "Know" were
 * filled or green, the screen would nudge people toward saying they know it,
 * and the schedule is only as honest as those answers.
 */
export function ActionButton({
  label,
  onPress,
  variant = 'outline',
  disabled = false,
  flex = false,
  accessibilityLabel,
}: ActionButtonProps) {
  const colors = useColors();
  const filled = variant === 'primary';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      android_ripple={null}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        flex && styles.flex,
        filled
          ? { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary }
          : { backgroundColor: 'transparent', borderColor: colors.divider },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text
        numberOfLines={flex ? 1 : 2}
        adjustsFontSizeToFit={flex}
        minimumFontScale={0.8}
        style={[
          styles.label,
          flex && styles.labelCompact,
          { color: filled ? colors.background : colors.textPrimary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: BUTTON_HEIGHT,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  label: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  // Three buttons share a row: a size that keeps "Не уверен" on one line.
  labelCompact: {
    fontSize: 16,
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.85,
  },
});
