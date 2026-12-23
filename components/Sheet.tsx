import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTranslation } from '../locales';
import { spacing, type, useColors } from '../theme';
import { Rise, Tap } from './motion';

/** A card over the page for one short thing; the cross, back or a tap beside it puts it away. */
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
  return (
    <Modal
      visible={shown}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        style={styles.shade}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('hifz.close')}
      />
      <Rise
        distance={-10}
        style={[styles.card, { top: insets.top + 118, backgroundColor: colors.raised }]}
      >
        <View style={styles.head}>
          <Text
            style={[type.body, styles.title, { color: colors.textPrimary }]}
            accessibilityRole="header"
          >
            {title}
          </Text>
          <Tap
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('hifz.close')}
            radius={24}
            style={styles.close}
          >
            <Feather name="x" size={24} color={colors.textPrimary} />
          </Tap>
        </View>
        {children}
      </Rise>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,17,12,0.5)' },
  card: {
    position: 'absolute',
    left: 14,
    right: 14,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingBottom: spacing.md,
  },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: 12, minHeight: 56 },
  title: { flex: 1, fontWeight: '600' },
  close: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -12,
  },
});
