import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { citySearchSupported, findCity, locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import {
  currentPrayer,
  DAY_TIMES,
  dayTimes,
  METHODS,
  nextPrayer,
  type DayTime,
  type MethodId,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
import { remindersSupported } from '../../services/reminders/notifications';
import { screenPadding, spacing, useColors } from '../../theme';
import { clock, countdown } from './format';

/**
 * The day's prayers: the next one large, the six times in a list with a bell
 * each, then the city and how the times are counted. Clean on top, the
 * settings below, out of the way.
 */
export function PrayerScreen({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const state = usePrayerState();
  const now = useNow();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const relocate = async () => {
    setBusy(true);
    setMessage(null);
    const result = await locate();
    setBusy(false);
    if ('place' in result) {
      updatePrayerState((value) => ({ ...value, place: result.place }));
      reschedule();
    } else setMessage(result.error === 'denied' ? t('prayer.denied') : t('prayer.unavailable'));
  };

  const search = async () => {
    setBusy(true);
    setMessage(null);
    const place = await findCity(query);
    setBusy(false);
    if (place) {
      updatePrayerState((value) => ({ ...value, place }));
      setQuery('');
      reschedule();
    } else setMessage(t('prayer.notFound'));
  };

  const toggleBell = async (name: PrayerName) => {
    if (!state) return;
    const on = !state.notify[name];
    if (on && !(await askNotificationPermission(t('reminders.title')))) {
      setMessage(t('prayer.notifyDenied'));
      return;
    }
    updatePrayerState((value) => ({ ...value, notify: { ...value.notify, [name]: on } }));
    reschedule();
  };

  const place = state?.place ?? null;
  const times = place && state ? dayTimes(place, now, state.settings) : null;
  const next = place && state ? nextPrayer(place, now, state.settings) : null;
  const current = place && state ? currentPrayer(place, now, state.settings) : null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <BackButton onPress={onBack} accessibilityLabel={t('course.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.cityRow}>
          <Feather name="map-pin" size={15} color={colors.textSecondary} />
          <Text style={[styles.city, { color: colors.textSecondary }]}>
            {place?.name ?? t('prayer.noCity')}
          </Text>
        </View>

        {next && (
          <View style={styles.hero}>
            <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>
              {t('prayer.next')}
            </Text>
            <Text style={[styles.heroName, { color: colors.textPrimary }]}>
              {t(`prayer.${next.name}`)} · {clock(next.at)}
            </Text>
            <Text style={[styles.heroCountdown, { color: colors.accent }]}>
              {countdown(now, next.at, t)}
            </Text>
          </View>
        )}

        {times && (
          <View style={[styles.list, { backgroundColor: colors.surface }]}>
            {DAY_TIMES.map((name: DayTime) => {
              const isPrayer = name !== 'sunrise';
              const active = name === current;
              return (
                <View
                  key={name}
                  style={[
                    styles.timeRow,
                    { borderColor: colors.divider },
                    active && { backgroundColor: colors.background },
                  ]}
                >
                  <Text
                    style={[
                      styles.timeName,
                      { color: isPrayer ? colors.textPrimary : colors.textSecondary },
                      active && { color: colors.accent, fontWeight: '700' },
                    ]}
                  >
                    {t(`prayer.${name}`)}
                  </Text>
                  <Text
                    style={[
                      styles.timeValue,
                      { color: isPrayer ? colors.textPrimary : colors.textSecondary },
                      active && { color: colors.accent, fontWeight: '700' },
                    ]}
                  >
                    {clock(times[name])}
                  </Text>
                  {remindersSupported && isPrayer ? (
                    <Pressable
                      onPress={() => toggleBell(name as PrayerName)}
                      accessibilityRole="switch"
                      accessibilityState={{ checked: state!.notify[name as PrayerName] }}
                      accessibilityLabel={t('prayer.bellA11y', { name: t(`prayer.${name}`) })}
                      hitSlop={10}
                      style={styles.bell}
                    >
                      <Feather
                        name={state!.notify[name as PrayerName] ? 'bell' : 'bell-off'}
                        size={18}
                        color={
                          state!.notify[name as PrayerName] ? colors.accent : colors.textSecondary
                        }
                      />
                    </Pressable>
                  ) : (
                    <View style={styles.bell} />
                  )}
                </View>
              );
            })}
          </View>
        )}

        {message && (
          <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
        )}

        <Text style={[styles.section, { color: colors.textSecondary }]}>{t('prayer.city')}</Text>
        <Pressable
          onPress={relocate}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: colors.surface },
            pressed && styles.pressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.textSecondary} />
          ) : (
            <>
              <Feather name="navigation" size={16} color={colors.accent} />
              <Text style={[styles.actionText, { color: colors.textPrimary }]}>
                {t('prayer.locateAgain')}
              </Text>
            </>
          )}
        </Pressable>
        {citySearchSupported && (
          <View style={[styles.searchRow, { backgroundColor: colors.surface }]}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={search}
              placeholder={t('prayer.cityPlaceholder')}
              placeholderTextColor={colors.textSecondary}
              returnKeyType="search"
              style={[styles.input, { color: colors.textPrimary }]}
            />
            <Pressable
              onPress={search}
              accessibilityRole="button"
              accessibilityLabel={t('prayer.find')}
              hitSlop={8}
            >
              <Feather name="search" size={18} color={colors.accent} />
            </Pressable>
          </View>
        )}

        {state && (
          <>
            <Text style={[styles.section, { color: colors.textSecondary }]}>
              {t('prayer.asrTitle')}
            </Text>
            <View style={styles.segment}>
              {(['hanafi', 'standard'] as const).map((asr) => {
                const active = state.settings.asr === asr;
                return (
                  <Pressable
                    key={asr}
                    onPress={() => {
                      updatePrayerState((value) => ({
                        ...value,
                        settings: { ...value.settings, asr },
                      }));
                      reschedule();
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.segmentItem,
                      { backgroundColor: active ? colors.textPrimary : colors.surface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? colors.background : colors.textPrimary },
                      ]}
                    >
                      {t(asr === 'hanafi' ? 'prayer.asrHanafi' : 'prayer.asrStandard')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.section, { color: colors.textSecondary }]}>
              {t('prayer.method')}
            </Text>
            <View style={[styles.list, { backgroundColor: colors.surface }]}>
              {METHODS.map((method: MethodId) => {
                const active = state.settings.method === method;
                return (
                  <Pressable
                    key={method}
                    onPress={() => {
                      updatePrayerState((value) => ({
                        ...value,
                        settings: { ...value.settings, method },
                      }));
                      reschedule();
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    style={[styles.methodRow, { borderColor: colors.divider }]}
                  >
                    <Text style={[styles.methodText, { color: colors.textPrimary }]}>
                      {t(`prayer.m.${method}`)}
                    </Text>
                    {active && <Feather name="check" size={18} color={colors.accent} />}
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.note, { color: colors.textSecondary }]}>{t('prayer.note')}</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl * 2, rowGap: spacing.sm },
  pressed: { opacity: 0.7 },
  cityRow: { flexDirection: 'row', alignItems: 'center', columnGap: 6, marginTop: spacing.sm },
  city: { fontSize: 15 },
  hero: { paddingVertical: spacing.md, rowGap: 2 },
  heroLabel: { fontSize: 14 },
  heroName: { fontSize: 34, fontWeight: '700' },
  heroCountdown: { fontSize: 18, fontWeight: '600' },
  list: { borderRadius: 20, overflow: 'hidden' },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  timeName: { flex: 1, fontSize: 17 },
  timeValue: { fontSize: 19, fontVariant: ['tabular-nums'], marginRight: spacing.md },
  bell: { width: 28, alignItems: 'center' },
  message: { fontSize: 14, lineHeight: 20 },
  section: { fontSize: 14, fontWeight: '600', marginTop: spacing.lg },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
  },
  actionText: { fontSize: 16 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: spacing.sm },
  segment: { flexDirection: 'row', columnGap: spacing.sm },
  segmentItem: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: { fontSize: 15, fontWeight: '600' },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  methodText: { flex: 1, fontSize: 16 },
  note: { fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
});
