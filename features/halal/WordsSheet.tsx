import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { Sheet } from '../../components/Sheet';
import { useTranslation, type TranslationKey } from '../../locales';
import { RULES, type Status } from '../../services/halal/check';
import { spacing, type, useColors } from '../../theme';

const GROUPS: readonly { status: Status; title: TranslationKey }[] = [
  { status: 'forbidden', title: 'halal.words.forbidden' },
  { status: 'doubtful', title: 'halal.words.doubtful' },
  { status: 'minor', title: 'halal.words.minor' },
];

/**
 * What to look for on a package with one's own eyes: every thing on the list as
 * it is written there. In a shop abroad the signs can be compared by their shape.
 */
export function WordsSheet({ shown, onClose }: { shown: boolean; onClose: () => void }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  return (
    <Sheet shown={shown} title={t('halal.words.title')} onClose={onClose}>
      {GROUPS.map(({ status, title }) => {
        const ink =
          status === 'forbidden'
            ? colors.danger
            : status === 'doubtful'
              ? colors.highlight
              : colors.textSecondary;
        return (
          <View key={status} style={styles.group}>
            <View style={styles.head}>
              <Feather
                name={
                  status === 'forbidden' ? 'x' : status === 'doubtful' ? 'help-circle' : 'minus'
                }
                size={22}
                color={ink}
              />
              <Text accessibilityRole="header" style={[type.heading, styles.flex, { color: ink }]}>
                {t(title)}
              </Text>
            </View>
            {RULES.filter((rule) => rule.status === status).map((rule) => {
              const [ru, en, ja] = rule.look;
              return (
                <View key={rule.id} style={styles.rule}>
                  <Text style={[type.body, styles.name, { color: colors.textPrimary }]}>
                    {rule.title[language]}
                  </Text>
                  <Text style={[type.body, { color: colors.textPrimary }]}>{ja}</Text>
                  <Text style={[type.small, { color: colors.textSecondary }]}>{ru}</Text>
                  <Text style={[type.small, { color: colors.textSecondary }]}>{en}</Text>
                </View>
              );
            })}
          </View>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { rowGap: spacing.md, paddingBottom: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm },
  rule: { rowGap: 1 },
  name: { fontWeight: '600' },
});
