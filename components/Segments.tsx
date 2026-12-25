import { Pressable, StyleSheet, Text, View } from 'react-native';

import { spacing, type, useColors } from '../theme';

/** Two or three ways side by side, one of them chosen. */
export function Segments<T extends string>({
  items,
  chosen,
  onChoose,
}: {
  items: readonly { id: T; label: string }[];
  chosen: T;
  onChoose: (id: T) => void;
}) {
  const colors = useColors();
  return (
    <View style={[styles.all, { backgroundColor: colors.surface }]} accessibilityRole="tablist">
      {items.map(({ id, label }) => {
        const on = id === chosen;
        return (
          <Pressable
            key={id}
            onPress={() => onChoose(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.one, on && { backgroundColor: colors.accent }]}
          >
            <Text
              style={[
                type.body,
                on && styles.on,
                { color: on ? colors.onAccent : colors.textPrimary },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { flexDirection: 'row', borderRadius: 20, padding: 4 },
  one: {
    flex: 1,
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  on: { fontWeight: '600' },
});
