import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation, type TranslationKey } from '../../locales';
import { DAY_PRAYERS, MOVABLE } from '../../services/day/dayPlan';
import { setAssignment, useAssignment } from '../../services/day/planStore';
import { spacing, useColors } from '../../theme';

/** For each learning task, the prayer it follows. Adhkar are not here: they keep their Sunnah times. */
export function DayPlanSettings() {
  const { t } = useTranslation();
  const colors = useColors();
  const assignment = useAssignment();
  // Prayer notifications say what follows each prayer: they change with the plan.
  const reschedule = useRescheduleReminders();

  return (
    <View style={styles.wrap}>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('day.settingsHint')}</Text>
      {MOVABLE.map((task) => (
        <View key={task} style={styles.row}>
          <Text style={[styles.task, { color: colors.textPrimary }]}>
            {t(`day.task.${task}` as TranslationKey)}
          </Text>
          <View style={styles.chips}>
            {DAY_PRAYERS.map((prayer) => {
              const active = assignment[task] === prayer;
              return (
                <Tap
                  key={prayer}
                  onPress={() => {
                    setAssignment({ ...assignment, [task]: prayer });
                    reschedule();
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${t(`day.task.${task}` as TranslationKey)}: ${t(`prayer.${prayer}`)}`}
                  style={[
                    styles.chip,
                    { backgroundColor: active ? colors.accent : colors.surface },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? colors.onAccent : colors.textPrimary },
                    ]}
                  >
                    {t(`prayer.${prayer}`)}
                  </Text>
                </Tap>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { rowGap: spacing.md },
  hint: { fontSize: 15, lineHeight: 21 },
  row: { rowGap: spacing.xs },
  task: { fontSize: 17, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 18, justifyContent: 'center' },
  chipText: { fontSize: 15 },
});
