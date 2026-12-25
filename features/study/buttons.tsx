import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
  sub,
  icon,
  primary,
  onPress,
}: {
  label: string;
  /** A second, smaller line: what the answer leads to. */
  sub?: string;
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
      radius={20}
      accessibilityLabel={sub ? `${label}, ${sub}` : label}
      style={[styles.big, { backgroundColor: primary ? colors.accent : colors.surface }]}
    >
      {icon && <Feather name={icon} size={20} color={ink} />}
      <View style={!icon && styles.words}>
        <Text style={[styles.bigText, { color: ink }]} numberOfLines={2}>
          {label}
        </Text>
        {sub && (
          <Text style={[styles.sub, { color: ink }]} numberOfLines={1}>
            {sub}
          </Text>
        )}
      </View>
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
    minHeight: 64,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    paddingHorizontal: spacing.sm,
  },
  words: { flex: 1 },
  bigText: { fontSize: 18, lineHeight: 24, fontWeight: '600', textAlign: 'center' },
  sub: { fontSize: 14, lineHeight: 18, textAlign: 'center' },
});
