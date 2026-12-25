import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '../locales';
import { screenPadding, spacing, type, useColors } from '../theme';
import { Rise, Tap } from './motion';

/**
 * A card at the foot of the screen, by the thumb, for one thing. Its name is
 * large; the cross, back or a tap above it puts it away. What does not fit scrolls.
 */
export function Sheet({
  shown,
  title,
  onClose,
  children,
}: {
  shown: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // Turned sideways, the camera cutout lies at one of the sides.
  const side = Math.max(insets.left, insets.right);
  return (
    <Modal
      visible={shown}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Pressable
        style={styles.shade}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('hifz.close')}
      />
      <Rise
        distance={24}
        style={[
          styles.card,
          {
            backgroundColor: colors.background,
            paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm,
            maxHeight: height - insets.top - 24,
          },
        ]}
      >
        <Text
          style={[type.title, styles.title, { color: colors.textPrimary, marginHorizontal: side }]}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.2}
        >
          {title}
        </Text>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.body, { marginHorizontal: side }]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
        <Tap
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('hifz.close')}
          radius={28}
          style={[styles.close, { backgroundColor: colors.surface, right: 16 + side }]}
        >
          <Feather name="x" size={24} color={colors.textPrimary} />
        </Tap>
      </Rise>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,17,12,0.5)' },
  card: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 24,
  },
  title: { paddingLeft: screenPadding, paddingRight: 80 },
  close: {
    position: 'absolute',
    top: 16,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Only as tall as what is in it.
  scroll: { flexGrow: 0 },
  body: { paddingHorizontal: screenPadding, paddingTop: spacing.sm },
});
