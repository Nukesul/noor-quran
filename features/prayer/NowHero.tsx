import Feather from '@expo/vector-icons/Feather';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState } from '../../services/prayer/prayerStore';
import {
  forbiddenWindows,
  type DayMoment,
  type Place,
  type PrayerSettings,
} from '../../services/prayer/prayerTimes';
import { prayerColors, spacing, tabular, type, useColors, useTheme } from '../../theme';
import { clock, countdown, duration } from './format';

/** The times not to pray are named on Home only when one is here or close. */
const WARN_MS = 60 * 60_000;

/**
 * The top of Today. The big name is always the prayer of this moment, the
 * same one that is lit in the list below; the bar shows how much of its time
 * has gone; the prayer after it is one line under the bar. When no prayer's
 * time is running, the big name is the one we wait for, and it says so.
 */
export function NowHero({
  place,
  settings,
  moment,
  now,
  side,
  onOpen,
}: {
  place: Place;
  settings: PrayerSettings;
  moment: DayMoment;
  now: Date;
  /** On the right of the first line: the sun with the hadith of the day. */
  side: ReactNode;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const tint = prayerColors(isDark)[moment.prayer];
  const whole = moment.to.getTime() - moment.from.getTime();
  const gone = Math.min(1, Math.max(0, (now.getTime() - moment.from.getTime()) / whole));
  const name = t(`prayer.${moment.prayer}`);
  const nextName = t(`prayer.${moment.next.name}`);
  const nextAt = clock(moment.next.at);
  const left = moment.isNow
    ? t('prayer.left', { time: duration(now, moment.to, t) })
    : countdown(now, moment.to, t);
  const red = forbiddenWindows(place, now, settings).find(
    (span) => span.end.getTime() > now.getTime() && span.start.getTime() - now.getTime() <= WARN_MS,
  );

  return (
    <View>
      <View style={styles.first}>
        <Text style={[styles.label, { color: colors.highlight }]}>
          {moment.isNow ? t('day.now') : t('prayer.next')}
        </Text>
        {side}
      </View>
      <Tap
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={
          moment.isNow
            ? `${t('day.now')}: ${name}, ${left}. ${t('prayer.nextWord')}: ${nextName}, ${nextAt}`
            : `${t('prayer.next')}: ${name}, ${nextAt}, ${left}`
        }
        sink={0.99}
        radius={20}
      >
        <Text
          style={[styles.big, { color: colors.textPrimary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          maxFontSizeMultiplier={1.3}
        >
          {name}
        </Text>
        <View style={[styles.bar, { backgroundColor: colors.divider }]}>
          <View style={[styles.gone, { width: `${gone * 100}%`, backgroundColor: tint }]} />
          <View
            style={[
              styles.knob,
              { left: `${gone * 100}%`, backgroundColor: tint, borderColor: colors.background },
            ]}
          />
        </View>
        <View style={styles.line}>
          <Text style={[type.body, tabular, styles.strong, { color: colors.textPrimary }]}>
            {left}
          </Text>
          <Text style={[type.body, tabular, { color: colors.textSecondary }]}>
            {moment.isNow ? `${t('prayer.nextWord')}: ` : ''}
            <Text style={[styles.strong, { color: colors.textPrimary }]}>
              {moment.isNow ? `${nextName} ${nextAt}` : nextAt}
            </Text>
          </Text>
        </View>
      </Tap>
      {red && (
        <View style={styles.red}>
          <View style={[styles.redDot, { backgroundColor: colors.danger }]} />
          <Text style={[type.small, tabular, styles.flex, { color: colors.textPrimary }]}>
            {red.start.getTime() <= now.getTime()
              ? `${t(`sky.forbidden.${red.kind}`)} · ${clock(red.start)}–${clock(red.end)}`
              : t('prayer.forbiddenNext', {
                  span: `${clock(red.start)}–${clock(red.end)}`,
                  name: t(`prayer.forbiddenName.${red.kind}`),
                })}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Without a city: one tap to find it, or choose it by hand. */
export function CityNeeded({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const find = async () => {
    setBusy(true);
    setError(null);
    const result = await locate();
    setBusy(false);
    if ('place' in result) {
      updatePrayerState((value) => ({ ...value, place: result.place }));
      reschedule();
    } else setError(result.error === 'denied' ? t('prayer.denied') : t('prayer.unavailable'));
  };

  return (
    <View style={styles.city}>
      <Text style={[type.title, { color: colors.textPrimary }]}>{t('prayer.title')}</Text>
      <Text style={[type.body, { color: colors.textSecondary }]}>
        {error ?? t('prayer.needCity')}
      </Text>
      <View style={styles.findRow}>
        <Tap
          onPress={find}
          accessibilityRole="button"
          radius={26}
          style={[styles.find, { backgroundColor: colors.accent }]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <>
              <Feather name="map-pin" size={18} color={colors.onAccent} />
              <Text style={[type.body, styles.strong, { color: colors.onAccent }]}>
                {t('prayer.locate')}
              </Text>
            </>
          )}
        </Tap>
        <Tap onPress={onOpen} accessibilityRole="button" radius={20} hitSlop={12}>
          <Text style={[type.body, styles.strong, { color: colors.accent }]}>
            {t('prayer.chooseCity')}
          </Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  first: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
  },
  label: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  big: { ...type.hero, fontSize: 62, lineHeight: 70, marginTop: -4 },
  bar: { height: 8, borderRadius: 4, marginTop: 12 },
  gone: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4 },
  knob: {
    position: 'absolute',
    top: -5,
    marginLeft: -9,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
  },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 12,
    rowGap: 2,
    marginTop: 12,
  },
  strong: { fontWeight: '600' },
  flex: { flex: 1 },
  red: { flexDirection: 'row', alignItems: 'center', columnGap: 8, marginTop: 10 },
  redDot: { width: 8, height: 8, borderRadius: 4 },
  city: { rowGap: spacing.md, marginTop: spacing.lg },
  findRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.lg },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: 26,
  },
});
