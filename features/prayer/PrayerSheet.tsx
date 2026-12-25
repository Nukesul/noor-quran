import Feather from '@expo/vector-icons/Feather';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';

import { Tap, tick } from '../../components/motion';
import { Sheet } from '../../components/Sheet';
import { Toggle } from '../../components/Toggle';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { updatePrayerState, type PrayerState } from '../../services/prayer/prayerStore';
import {
  dayMoment,
  FORBIDDEN_MINUTES,
  prayerWindows,
  type Place,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
import { remindersSupported } from '../../services/reminders/notifications';
import { spacing, tabular, type, useColors } from '../../theme';
import { clock, countdown, duration } from './format';

/**
 * One prayer: from when until when, how that stands to now, and the three things
 * one may want with it, each in words — to be reminded, to be woken, to see how
 * it is prayed. Nothing about the other four.
 */
export function PrayerSheet({
  name,
  place,
  state,
  now,
  onClose,
  onOpenGuide,
}: {
  /** Which prayer; none is a closed sheet. */
  name: PrayerName | null;
  place: Place;
  state: PrayerState;
  now: Date;
  onClose: () => void;
  onOpenGuide: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet shown={!!name} title={name ? t(`prayer.${name}`) : ''} onClose={onClose}>
      {name && (
        <OnePrayer
          key={name}
          name={name}
          place={place}
          state={state}
          now={now}
          onOpenGuide={onOpenGuide}
        />
      )}
    </Sheet>
  );
}

function OnePrayer({
  name,
  place,
  state,
  now,
  onOpenGuide,
}: {
  name: PrayerName;
  place: Place;
  state: PrayerState;
  now: Date;
  onOpenGuide: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const reschedule = useRescheduleReminders();
  const [message, setMessage] = useState<string | null>(null);

  const { settings } = state;
  const moment = dayMoment(place, now, settings);
  const lasts = moment.isNow && moment.prayer === name;
  // After Isha, Fajr is tomorrow's: the one that comes, not the one long gone.
  const day = moment.next.name === name ? moment.next.at : now;
  const { start, end } = prayerWindows(place, day, settings)[name];
  const when = lasts
    ? t('prayer.nowLeft', { time: duration(now, moment.to, t) })
    : start.getTime() > now.getTime()
      ? t('prayer.startsIn', { in: countdown(now, start, t) })
      : t('prayer.overFull');
  const late = new Date(end.getTime() - FORBIDDEN_MINUTES.sunset * 60_000);

  const remind = async () => {
    const on = !state.notify[name];
    if (on && !(await askNotificationPermission(t('reminders.title')))) {
      setMessage(t('prayer.notifyDenied'));
      return;
    }
    setMessage(null);
    tick(on ? 'confirm' : 'select');
    updatePrayerState((value) => ({ ...value, notify: { ...value.notify, [name]: on } }));
    reschedule();
  };
  /** Opens the phone's Clock with the time filled in. */
  const alarm = async () => {
    try {
      await Linking.sendIntent('android.intent.action.SET_ALARM', [
        { key: 'android.intent.extra.alarm.HOUR', value: start.getHours() },
        { key: 'android.intent.extra.alarm.MINUTES', value: start.getMinutes() },
        { key: 'android.intent.extra.alarm.MESSAGE', value: t(`prayer.${name}`) },
        { key: 'android.intent.extra.alarm.SKIP_UI', value: false },
      ]);
      setMessage(t('prayer.alarmHint'));
    } catch {
      setMessage(t('prayer.alarmFailed', { time: clock(start) }));
    }
  };

  return (
    <>
      <Text
        style={[styles.span, tabular, { color: colors.textPrimary }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.3}
      >
        {`${clock(start)} – ${clock(end)}`}
      </Text>
      <Text
        style={[
          type.body,
          styles.when,
          { color: lasts ? colors.accent : colors.textSecondary },
          lasts && styles.strong,
        ]}
      >
        {when}
      </Text>
      {name === 'asr' && (
        <View style={styles.late}>
          <Feather name="slash" size={18} color={colors.danger} style={styles.lateIcon} />
          <Text style={[type.body, tabular, styles.flex, { color: colors.textPrimary }]}>
            {t('prayer.asrLate', {
              n: FORBIDDEN_MINUTES.sunset,
              from: clock(late),
              to: clock(end),
            })}
          </Text>
        </View>
      )}

      <View style={styles.actions}>
        {remindersSupported && (
          <Action
            icon="bell"
            title={t('prayer.remind')}
            sub={t('prayer.remindSub')}
            checked={!!state.notify[name]}
            onPress={() => void remind()}
          />
        )}
        {Platform.OS === 'android' && (
          <Action
            icon="clock"
            title={t('prayer.alarmSet')}
            sub={t('prayer.alarmSub')}
            onPress={() => void alarm()}
          />
        )}
        <Action
          icon="compass"
          title={t('prayer.how')}
          sub={t('prayer.howSub')}
          onPress={onOpenGuide}
        />
      </View>
      {message && (
        <Text
          style={[type.small, styles.message, { color: colors.textPrimary }]}
          accessibilityLiveRegion="polite"
        >
          {message}
        </Text>
      )}
    </>
  );
}

function Action({
  icon,
  title,
  sub,
  checked,
  onPress,
}: {
  icon: ComponentProps<typeof Feather>['name'];
  title: string;
  sub: string;
  /** Given: the row is a switch. */
  checked?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const isSwitch = checked !== undefined;
  const right: ReactNode = isSwitch ? (
    <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
      <Toggle value={checked} />
    </View>
  ) : (
    <Feather name="chevron-right" size={24} color={colors.textSecondary} />
  );
  return (
    <Tap
      onPress={onPress}
      haptic={isSwitch ? false : 'tap'}
      accessibilityRole={isSwitch ? 'switch' : 'button'}
      accessibilityState={isSwitch ? { checked } : undefined}
      accessibilityLabel={`${title}. ${sub}`}
      sink={0.985}
      radius={20}
      style={[styles.action, { backgroundColor: colors.surface }]}
    >
      <Feather name={icon} size={24} color={colors.accent} />
      <View style={styles.flex}>
        <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[type.small, { color: colors.textSecondary }]}>{sub}</Text>
      </View>
      {right}
    </Tap>
  );
}

const styles = StyleSheet.create({
  span: { fontSize: 38, lineHeight: 48, fontWeight: '600' },
  when: { marginTop: 2 },
  strong: { fontWeight: '600' },
  flex: { flex: 1 },
  late: { flexDirection: 'row', columnGap: 10, marginTop: spacing.md },
  lateIcon: { marginTop: 3 },
  actions: { rowGap: 10, marginTop: spacing.lg },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 16,
    minHeight: 72,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  actionTitle: { fontSize: 18, lineHeight: 25, fontWeight: '600' },
  message: { marginTop: spacing.md },
});
