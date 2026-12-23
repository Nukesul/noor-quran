import Feather from '@expo/vector-icons/Feather';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { Rise } from '../../components/motion';
import { useTranslation } from '../../locales';
import { screenPadding, spacing, type, useColors } from '../../theme';
import { ScanIcon } from './ScanIcon';

/**
 * "Is it halal?" — the section's place, before the checking itself. It gives
 * no verdict of any kind: until the list of rules is approved, it only says
 * what it will do and why it does not do it yet.
 */
export function HalalScreen({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Rise style={styles.block}>
          <View style={[styles.icon, { backgroundColor: colors.surface }]}>
            <ScanIcon size={40} color={colors.accent} />
          </View>
          <Text style={[type.title, { color: colors.textPrimary }]}>{t('halal.title')}</Text>
          <Text style={[type.heading, { color: colors.highlight }]}>{t('halal.soon')}</Text>
          <Text style={[type.body, { color: colors.textPrimary }]}>{t('halal.lead')}</Text>
        </Rise>
        <View style={styles.rules}>
          {(['halal.rule1', 'halal.rule2', 'halal.rule3'] as const).map((rule) => (
            <View key={rule} style={styles.rule}>
              <Feather name="check" size={20} color={colors.accent} style={styles.tick} />
              <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>{t(rule)}</Text>
            </View>
          ))}
        </View>
        <Text style={[type.small, { color: colors.textSecondary }]}>{t('halal.why')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl, rowGap: spacing.xl },
  block: { rowGap: spacing.md },
  icon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  rules: { rowGap: spacing.md },
  rule: { flexDirection: 'row', columnGap: spacing.md },
  tick: { marginTop: 2 },
  flex: { flex: 1 },
});
