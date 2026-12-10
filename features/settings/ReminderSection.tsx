import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { useReminders } from '../../hooks/useReminders';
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
export function ReminderSection() {
  const { t } = useTranslation();
  const colors = useColors();
  const { supported, settings, denied, setReminder } = useReminders();

  if (!supported) {
    return <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('reminders.web')}</Text>;
  }

  return (
    <View>
      {REMINDER_IDS.map((id) => {
        const reminder = settings[id];
        return (
          <View key={id} style={[styles.item, { borderColor: colors.divider }]}>
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.textPrimary }]}>{t(LABEL[id])}</Text>
              <Switch
                value={reminder.enabled}
                onValueChange={(enabled) => setReminder(id, { enabled })}
                trackColor={{ false: colors.divider, true: colors.accent }}
                thumbColor={colors.background}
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
    <Pressable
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
      <Feather name={icon} size={18} color={colors.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  label: { ...typography.translation, flex: 1 },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    paddingBottom: spacing.xs,
  },
  step: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: { fontSize: 22, fontWeight: '600', minWidth: 72, textAlign: 'center' },
  warning: { fontSize: 14, lineHeight: 20, marginTop: spacing.sm },
  hint: { fontSize: 14, lineHeight: 20, marginTop: spacing.sm },
});
