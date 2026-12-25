import { StyleSheet, Text } from 'react-native';

import { useTranslation } from '../../locales';
import { isDue, type AyahProgress } from '../../services/hifz/schedule';
import { useColors } from '../../theme';

/** When a begun item comes back. Nothing for one not begun: a list of "new" says nothing. */
export function ItemStatus({ progress, today }: { progress?: AyahProgress; today: number }) {
  const { t } = useTranslation();
  const colors = useColors();
  if (!progress) return null;

  const days = progress.dueDay - today;
  const label = isDue(progress, today)
    ? t('memo.status.due')
    : t('memo.status.back', {
        when: days === 1 ? t('hifz.when.tomorrow') : t('hifz.when.days', { n: days }),
      });
  return <Text style={[styles.label, { color: colors.accent }]}>{label}</Text>;
}

const styles = StyleSheet.create({
  label: { fontSize: 15, lineHeight: 20 },
});
