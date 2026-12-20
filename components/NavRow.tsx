import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, type, useColors } from '../theme';
import { Tap } from './motion';

/**
 * One row of the app's lists, everywhere the same: an icon, a line (and maybe a
 * second, quieter one), and on the right an arrow or something of its own.
 * No frame and no line under it — rows are told apart by air.
 */
export function NavRow({
  icon,
  title,
  sub,
  right,
  onPress,
  accent,
}: {
  icon: ComponentProps<typeof Feather>['name'];
  title: string;
  sub?: string;
  /** Replaces the arrow: a small button, a switch, a value. */
  right?: ReactNode;
  onPress?: () => void;
  /** The icon in the accent colour: the row that matters most in its group. */
  accent?: boolean;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title}, ${sub}` : title}
      glow={colors.accentSoft}
      sink={0.985}
      radius={14}
      style={styles.row}
    >
      <Feather name={icon} size={24} color={accent ? colors.accent : colors.textSecondary} />
      <View style={styles.text}>
        <Text style={[type.body, { color: colors.textPrimary }]} numberOfLines={2}>
          {title}
        </Text>
        {sub && (
          <Text style={[type.small, { color: colors.textSecondary }]} numberOfLines={1}>
            {sub}
          </Text>
        )}
      </View>
      {right ?? <Feather name="chevron-right" size={22} color={colors.textSecondary} />}
    </Tap>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 60,
    paddingVertical: spacing.sm,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  text: { flex: 1, rowGap: 1 },
});
