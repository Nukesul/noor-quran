import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Tap } from '../../components/motion';
import { spacing, useColors } from '../../theme';

type Icon = ComponentProps<typeof Feather>['name'];

export function SmallButton({
  icon,
  label,
  accessibilityLabel,
  onPress,
  active,
}: {
  icon: Icon;
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  active?: boolean;
}) {
  const colors = useColors();
  const ink = active ? colors.onAccent : colors.textPrimary;
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      radius={22}
      style={[styles.small, { backgroundColor: active ? colors.accent : colors.surface }]}
    >
      <Feather name={icon} size={16} color={ink} />
      <Text style={[styles.smallText, { color: ink }]}>{label}</Text>
    </Tap>
  );
}

export function BigButton({
  label,
  icon,
  primary,
  onPress,
}: {
  label: string;
  icon?: Icon;
  primary?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const ink = primary ? colors.onAccent : colors.textPrimary;
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      radius={18}
      style={[styles.big, { backgroundColor: primary ? colors.accent : colors.surface }]}
    >
      {icon && <Feather name={icon} size={18} color={ink} />}
      <Text
        style={[styles.bigText, { color: ink }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {label}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  small: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
  },
  smallText: { fontSize: 15 },
  big: {
    flex: 1,
    minHeight: 58,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    paddingHorizontal: spacing.sm,
  },
  bigText: { fontSize: 17, fontWeight: '600', flexShrink: 1 },
});
