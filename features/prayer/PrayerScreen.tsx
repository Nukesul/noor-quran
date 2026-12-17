import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { PoseFigure } from '../prayerGuide/PoseFigure';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { citySearchSupported, findCity, locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import {
  DAY_TIMES,
  dayTimes,
  FORBIDDEN_MINUTES,
  forbiddenWindows,
  METHODS,
  momentStatus,
  nextPrayer,
  prayerWindows,
  type DayTime,
  type MethodId,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
import { remindersSupported } from '../../services/reminders/notifications';
import { SERIF_FONT, screenPadding, spacing, useColors } from '../../theme';
import { clock, countdown, duration } from './format';
import { DayDial } from './DayDial';

/**
 * The day's prayers: the next one large, the six times in a list with a bell
 * each, then the city and how the times are counted. Clean on top, the
 * settings below, out of the way.
 */
export function PrayerScreen({
  onBack,
  onOpenHadith,
  onOpenGuide,
}: {
  onBack: () => void;
  /** How to pray: the prayer guide. */
  onOpenGuide: () => void;
  /** The hadith on the forbidden times (Sahih Muslim 1929). */
  onOpenHadith: (collection: 'muslim', book: number, number: number) => void;
}) {
  const { width } = useWindowDimensions();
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

  const togglePinned = async () => {
    if (!state) return;
    const on = !state.pinned;
    if (on && !(await askNotificationPermission(t('reminders.title')))) {
      setMessage(t('prayer.notifyDenied'));
      return;
    }
    updatePrayerState((value) => ({ ...value, pinned: on }));
    reschedule();
  };

  /** Opens the phone's Clock with the time filled in: its alarm rings even on silent. */
  const setAlarm = async (name: PrayerName, at: Date) => {
    try {
      await Linking.sendIntent('android.intent.action.SET_ALARM', [
        { key: 'android.intent.extra.alarm.HOUR', value: at.getHours() },
        { key: 'android.intent.extra.alarm.MINUTES', value: at.getMinutes() },
        { key: 'android.intent.extra.alarm.MESSAGE', value: t(`prayer.${name}`) },
        { key: 'android.intent.extra.alarm.SKIP_UI', value: false },
      ]);
      setMessage(t('prayer.alarmHint'));
    } catch {
      setMessage(t('prayer.alarmFailed', { time: clock(at) }));
    }
  };

  const place = state?.place ?? null;
  const times = place && state ? dayTimes(place, now, state.settings) : null;
  const next = place && state ? nextPrayer(place, now, state.settings) : null;
  const windows = place && state ? prayerWindows(place, now, state.settings) : null;
  const forbidden = place && state ? forbiddenWindows(place, now, state.settings) : [];
  const status = place && state ? momentStatus(place, now, state.settings) : null;
  const center =
    next && status
      ? {
          label:
            status.kind === 'forbidden'
              ? `${t(`sky.forbidden.${status.window}`)} · ${countdown(now, status.endsAt, t)}`
              : status.kind === 'prayer'
                ? t('sky.timeOf', { name: t(`prayer.${status.prayer}`), end: clock(status.endsAt) })
                : t('prayer.next'),
          title: `${t(`prayer.${next.name}`)} ${clock(next.at)}`,
          line: countdown(now, next.at, t),
          alert: status.kind === 'forbidden',
        }
      : null;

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

        {times && next && center && (
          <DayDial
            size={Math.min(width - 32, 360)}
            times={times}
            forbidden={forbidden}
            now={now}
            next={next.name}
            center={center}
            current={status?.kind === 'prayer' ? status.prayer : undefined}
          />
        )}

        {times && (
          <View style={[styles.list, { backgroundColor: colors.surface }]}>
            {DAY_TIMES.map((name: DayTime) => {
              const isPrayer = name !== 'sunrise';
              const isNow = status?.kind === 'prayer' && status.prayer === name;
              const active = isNow || (name === next?.name && status?.kind !== 'prayer');
              const span = isNow && windows ? windows[name as PrayerName] : null;
              const share = span
                ? Math.min(
                    1,
                    Math.max(
                      0,
                      (now.getTime() - span.start.getTime()) /
                        (span.end.getTime() - span.start.getTime()),
                    ),
                  )
                : 0;
              const caption =
                isNow && span
                  ? t('dial.left', { time: duration(now, span.end, t) })
                  : name === next?.name
                    ? countdown(now, next.at, t)
                    : null;
              return (
                <View
                  key={name}
                  style={[
                    styles.timeRow,
                    { borderColor: colors.divider },
                    active && { backgroundColor: colors.background },
                  ]}
                >
                  <View style={styles.timeNameBox}>
                    <Text
                      style={[
                        styles.timeName,
                        { color: isPrayer ? colors.textPrimary : colors.textSecondary },
                        active && { color: colors.accent, fontWeight: '700' },
                      ]}
                    >
                      {t(`prayer.${name}`)}
                    </Text>
                    {caption && (
                      <Text style={[styles.timeCaption, { color: colors.textSecondary }]}>
                        {caption}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.timeValue,
                      { color: isPrayer ? colors.textPrimary : colors.textSecondary },
                      active && { color: colors.accent, fontWeight: '700' },
                    ]}
                  >
                    {isPrayer && windows
                      ? `${clock(times[name])} – ${clock(windows[name as PrayerName].end)}`
                      : clock(times[name])}
                  </Text>
                  {Platform.OS === 'android' && isPrayer && (
                    <Pressable
                      onPress={() => void setAlarm(name as PrayerName, times[name])}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('prayer.alarm')}: ${t(`prayer.${name}`)}`}
                      hitSlop={8}
                      style={styles.bell}
                    >
                      <Feather name="clock" size={18} color={colors.textSecondary} />
                    </Pressable>
                  )}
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
                  {isNow && (
                    <View style={[styles.rowTrack, { backgroundColor: colors.divider }]}>
                      <View
                        style={[
                          styles.rowFill,
                          { backgroundColor: colors.accent, width: `${share * 100}%` },
                        ]}
                      />
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {remindersSupported && place && (
          <Pressable
            onPress={() => void togglePinned()}
            accessibilityRole="switch"
            accessibilityState={{ checked: !!state?.pinned }}
            style={({ pressed }) => [
              styles.pinned,
              { backgroundColor: colors.surface },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.guideText}>
              <Text style={[styles.pinnedTitle, { color: colors.textPrimary }]}>
                {t('prayer.pinned')}
              </Text>
              <Text style={[styles.note, { color: colors.textSecondary, marginTop: 0 }]}>
                {t('prayer.pinnedHint')}
              </Text>
            </View>
            <Switch
              value={!!state?.pinned}
              onValueChange={() => void togglePinned()}
              trackColor={{ true: colors.accent, false: colors.divider }}
            />
          </Pressable>
        )}

        <Pressable
          onPress={onOpenGuide}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.guide,
            { backgroundColor: colors.surface },
            pressed && styles.pressed,
          ]}
        >
          <PoseFigure pose="ruku" height={56} />
          <View style={styles.guideText}>
            <Text style={[styles.guideTitle, { color: colors.textPrimary }]}>
              {t('guide.title')}
            </Text>
            <Text style={[styles.note, { color: colors.textSecondary, marginTop: 0 }]}>
              {t('guide.entryHint')}
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.textSecondary} />
        </Pressable>

        {forbidden.length > 0 && (
          <>
            <Text style={[styles.section, { color: colors.textSecondary }]}>
              {t('sky.forbiddenTitle')}
            </Text>
            <View style={[styles.list, { backgroundColor: colors.surface }]}>
              {forbidden.map((span) => (
                <View key={span.kind} style={[styles.timeRow, { borderColor: colors.divider }]}>
                  <Text style={[styles.timeName, { color: colors.textPrimary }]}>
                    {t(`sky.forbidden.${span.kind}`)}
                  </Text>
                  <Text style={[styles.timeValue, { color: '#C0504D' }]}>
                    {clock(span.start)} – {clock(span.end)}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              {t('sky.forbiddenNote', {
                sunrise: FORBIDDEN_MINUTES.sunrise,
                zenith: FORBIDDEN_MINUTES.zenith,
                sunset: FORBIDDEN_MINUTES.sunset,
              })}
            </Text>
            <Pressable
              onPress={() => onOpenHadith('muslim', 6, 1929)}
              accessibilityRole="link"
              hitSlop={8}
            >
              <Text style={[styles.source, { color: colors.accent }]}>
                {t('sky.forbiddenSource')}
              </Text>
            </Pressable>
          </>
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
  timeNameBox: { flex: 1, rowGap: 1 },
  timeCaption: { fontSize: 12 },
  // How much of the current prayer's time has passed.
  rowTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3 },
  rowFill: { height: 3 },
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
  guide: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    borderRadius: 20,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  guideText: { flex: 1, rowGap: 2 },
  pinned: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    borderRadius: 20,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  pinnedTitle: { fontSize: 16, fontWeight: '600' },
  guideTitle: { fontFamily: SERIF_FONT, fontSize: 19 },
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
  source: { fontSize: 14, fontWeight: '600' },
});
