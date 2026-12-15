import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { currentPrayer, dayTimes, nextPrayer, PRAYERS } from '../../services/prayer/prayerTimes';
import { spacing, useColors } from '../../theme';
import { clock, countdown } from './format';

/**
 * The next prayer at a glance, on Home: its name, how long until it, and the
 * five times of the day underneath. One tap opens the full day.
 */
export function PrayerCard({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const state = usePrayerState();
  const now = useNow();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'denied' | 'unavailable' | null>(null);

  if (!state) return null;

  if (!state.place) {
    const find = async () => {
      setBusy(true);
      setError(null);
      const result = await locate();
      setBusy(false);
      if ('place' in result) {
        updatePrayerState((value) => ({ ...value, place: result.place }));
        reschedule();
      } else setError(result.error);
    };
    return (
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{t('prayer.title')}</Text>
        <Text style={[styles.empty, { color: colors.textPrimary }]}>{t('prayer.needCity')}</Text>
        {error && (
          <Text style={[styles.error, { color: colors.textSecondary }]}>
            {error === 'denied' ? t('prayer.denied') : t('prayer.unavailable')}
          </Text>
        )}
        <View style={styles.row}>
          <Pressable
            onPress={find}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.locate,
              { backgroundColor: colors.accent },
              pressed && styles.pressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator color={colors.onAccent} />
            ) : (
              <>
                <Feather name="map-pin" size={16} color={colors.onAccent} />
                <Text style={[styles.locateText, { color: colors.onAccent }]}>
                  {t('prayer.locate')}
                </Text>
              </>
            )}
          </Pressable>
          <Pressable onPress={onOpen} accessibilityRole="button" hitSlop={8}>
            <Text style={[styles.manual, { color: colors.textSecondary }]}>
              {t('prayer.chooseCity')}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const next = nextPrayer(state.place, now, state.settings);
  const times = dayTimes(state.place, now, state.settings);
  const current = currentPrayer(state.place, now, state.settings);

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${t(`prayer.${next.name}`)} ${clock(next.at)}, ${countdown(now, next.at, t)}`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.head}>
        <Feather name="map-pin" size={13} color={colors.textSecondary} />
        <Text style={[styles.city, { color: colors.textSecondary }]} numberOfLines={1}>
          {state.place.name}
        </Text>
      </View>
      <View style={styles.nextRow}>
        <Text style={[styles.nextName, { color: colors.textPrimary }]}>
          {t(`prayer.${next.name}`)}
        </Text>
        <Text style={[styles.nextTime, { color: colors.textPrimary }]}>{clock(next.at)}</Text>
      </View>
      <Text style={[styles.countdown, { color: colors.accent }]}>{countdown(now, next.at, t)}</Text>
      <View style={styles.strip}>
        {PRAYERS.map((name) => {
          const active = name === current;
          return (
            <View key={name} style={styles.stripItem}>
              <Text
                style={[styles.stripName, { color: active ? colors.accent : colors.textSecondary }]}
              >
                {t(`prayer.short.${name}`)}
              </Text>
              <Text
                style={[
                  styles.stripTime,
                  { color: active ? colors.accent : colors.textPrimary },
                  active && styles.stripActive,
                ]}
              >
                {clock(times[name])}
              </Text>
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: spacing.lg, rowGap: 2 },
  pressed: { opacity: 0.8 },
  label: { fontSize: 14 },
  empty: { fontSize: 18, fontWeight: '600', marginTop: 4 },
  error: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md, marginTop: spacing.md },
  locate: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 44,
    minWidth: 150,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 22,
  },
  locateText: { fontSize: 15, fontWeight: '600' },
  manual: { fontSize: 15, textDecorationLine: 'underline' },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: 4 },
  city: { fontSize: 13, flex: 1 },
  nextRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  nextName: { fontSize: 30, fontWeight: '700' },
  nextTime: { fontSize: 30, fontWeight: '300', fontVariant: ['tabular-nums'] },
  countdown: { fontSize: 16, fontWeight: '600' },
  strip: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md },
  stripItem: { alignItems: 'center', rowGap: 2 },
  stripName: { fontSize: 12 },
  stripTime: { fontSize: 14, fontVariant: ['tabular-nums'] },
  stripActive: { fontWeight: '700' },
});
