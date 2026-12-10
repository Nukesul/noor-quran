import { StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '../../locales';
import {
  isDue,
  LADDER_DAYS,
  MASTERED_STAGE,
  type AyahProgress,
} from '../../services/hifz/schedule';
import { useColors } from '../../theme';

/** Where one item stands: new, due today, on a step, or learned. */
export function ItemStatus({ progress, today }: { progress?: AyahProgress; today: number }) {
  const { t } = useTranslation();
  const colors = useColors();

  let label = t('memo.status.new');
  let tint = colors.textSecondary;
  if (progress) {
    if (isDue(progress, today)) {
      label = t('memo.status.due');
      tint = colors.accent;
    } else if (progress.stage >= MASTERED_STAGE) {
      label = t('memo.status.learned');
      tint = colors.accent;
    } else {
      label = t('hifz.stage', { n: progress.stage + 1, total: LADDER_DAYS.length });
    }
  }

  return (
    <View style={styles.row}>
      {progress && (
        <View style={styles.rungs}>
          {LADDER_DAYS.map((_, index) => (
            <View
              key={index}
              style={[
                styles.rung,
                { backgroundColor: index <= progress.stage ? colors.accent : colors.divider },
              ]}
            />
          ))}
        </View>
      )}
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', columnGap: 6 },
  rungs: { flexDirection: 'row', columnGap: 3 },
  rung: { width: 6, height: 6, borderRadius: 3 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
});
