import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardTop } from '../hooks/useKeyboardTop';
import { useTranslation } from '../locales';
import { screenPadding, spacing, type, useColors } from '../theme';
import { BackButton } from './BackButton';

/**
 * A screen with something to write on it. What is written scrolls; the buttons
 * to go on by stand at the foot, over the keyboard while it is out: nobody has
 * to guess that the button is there, under the keys.
 */
export function FormScreen({
  onBack,
  foot,
  question,
  children,
}: {
  onBack: () => void;
  /** One or two buttons side by side; nothing while there is nothing to do yet. */
  foot?: ReactNode;
  /** What the buttons answer, when they answer something: "Delete this text?" */
  question?: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions().height;
  const [height, setHeight] = useState(window);
  const keyboard = useKeyboardTop();
  // Where the system already shrinks the window, the keyboard covers nothing.
  const under = keyboard === null ? insets.bottom : Math.max(0, height - keyboard);

  return (
    <View
      style={[styles.flex, { backgroundColor: colors.background, paddingTop: insets.top }]}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, !foot && { paddingBottom: under + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {foot && (
        <View style={[styles.foot, { paddingBottom: under + spacing.sm }]}>
          {question && (
            <Text
              accessibilityLiveRegion="polite"
              style={[type.body, { color: colors.textPrimary }]}
            >
              {question}
            </Text>
          )}
          <View style={styles.buttons}>{foot}</View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.lg, rowGap: spacing.md },
  foot: { paddingHorizontal: screenPadding, paddingTop: spacing.sm, rowGap: spacing.md },
  buttons: { flexDirection: 'row', columnGap: spacing.sm },
});
