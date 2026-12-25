import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

import { Toggle } from '../../components/Toggle';
import type { UseRemindersResult } from '../../hooks/useReminders';
import { useTranslation, type TranslationKey } from '../../locales';
import {
  formatTime,
  REMINDER_IDS,
  type ReminderId,
} from '../../services/reminders/reminderSettings';
import { spacing, typography, useColors } from '../../theme';

const LABEL: Record<ReminderId, TranslationKey> = {
  morning: 'reminders.morning',
  evening: 'reminders.evening',
  hadith: 'reminders.hadith',
  hifz: 'reminders.hifz',
};

const STEP = 30;

/** One switch per reminder, and its time right under it once it is on. */
export function ReminderSection({ supported, settings, denied, setReminder }: UseRemindersResult) {
  const { t } = useTranslation();
  const colors = useColors();

  if (!supported) {
    return <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('reminders.web')}</Text>;
  }

  return (
    <View>
      {REMINDER_IDS.map((id) => {
        const reminder = settings[id];
        return (
          <View key={id} style={styles.item}>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>{t(LABEL[id])}</Text>
              <Toggle
                value={reminder.enabled}
                onValueChange={(enabled) => setReminder(id, { enabled })}
                accessibilityLabel={t(LABEL[id])}
              />
            </View>
            {reminder.enabled && (
              <View style={styles.timeRow}>
                <StepButton
                  icon="minus"
                  label={t('reminders.earlier')}
                  onPress={() => setReminder(id, { minutes: reminder.minutes - STEP })}
                />
                <Text style={[styles.time, { color: colors.accent }]}>
                  {formatTime(reminder.minutes)}
                </Text>
                <StepButton
                  icon="plus"
                  label={t('reminders.later')}
                  onPress={() => setReminder(id, { minutes: reminder.minutes + STEP })}
                />
              </View>
            )}
          </View>
        );
      })}
      {denied && (
        <Text style={[styles.warning, { color: colors.textPrimary }]}>{t('reminders.denied')}</Text>
      )}
      <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('reminders.hint')}</Text>
    </View>
  );
}

function StepButton({
  icon,
  label,
  onPress,
}: {
  icon: 'minus' | 'plus';
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [
        styles.step,
        { backgroundColor: colors.accentSoft },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Feather name={icon} size={22} color={colors.accent} />
    </Tap>
  );
}

const styles = StyleSheet.create({
  item: { paddingVertical: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  label: { ...typography.translation, flex: 1 },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    paddingBottom: spacing.xs,
  },
  step: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { fontSize: 24, fontWeight: '600', minWidth: 84, textAlign: 'center' },
  warning: { fontSize: 15, lineHeight: 21, marginTop: spacing.sm },
  hint: { fontSize: 15, lineHeight: 21, marginTop: spacing.sm },
});
