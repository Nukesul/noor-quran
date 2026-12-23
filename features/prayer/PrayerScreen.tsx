import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
// Gesture Handler's scroll view: it yields to a finger running round the ring.
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Rise, Tap, tick } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { citySearchSupported, findCity, locate } from '../../services/prayer/location';
import { updatePrayerState, useNow, usePrayerState } from '../../services/prayer/prayerStore';
import {
  dayMoment,
  dayTimes,
  FORBIDDEN_MINUTES,
  forbiddenWindows,
  METHODS,
  type MethodId,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
import { remindersSupported } from '../../services/reminders/notifications';
import { screenPadding, spacing, tabular, type, useColors } from '../../theme';
import { clock, countdown, duration } from './format';
import { DayDial } from './DayDial';
import { PrayerRows } from './PrayerRows';

/**
 * The day's prayers: the ring of the day with the prayer of now in its middle,
 * one line for the times not to pray, then the six times with an alarm and a
 * bell each. How the times are counted waits behind one row, out of the way.
 */
export function PrayerScreen({
  onBack,
  onOpenHadith,
  onOpenGuide,
  onOpenQibla,
}: {
  onBack: () => void;
  /** How to pray: the prayer guide. */
  onOpenGuide: () => void;
  onOpenQibla: () => void;
  /** The hadith on the forbidden times (Sahih Muslim 1929). */
  onOpenHadith: (collection: 'muslim', book: number, number: number) => void;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const [why, setWhy] = useState(false);
  const [calc, setCalc] = useState(false);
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
    tick(on ? 'confirm' : 'select');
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
  const moment = place && state ? dayMoment(place, now, state.settings) : null;
  const forbidden = place && state ? forbiddenWindows(place, now, state.settings) : [];
  // One line, the nearest window only: three bare time ranges read as a puzzle.
  const nextForbidden = forbidden.find((span) => span.end.getTime() > now.getTime()) ?? null;

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.top}>
          <Tap
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t('course.back')}
            radius={22}
            style={styles.back}
          >
            <Feather name="chevron-left" size={28} color={colors.textPrimary} />
          </Tap>
          <Feather name="map-pin" size={15} color={colors.textSecondary} />
          <Text
            style={[type.small, styles.flex, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {place?.name ?? t('prayer.noCity')}
          </Text>
        </View>

        {times && moment && (
          <DayDial
            size={Math.min(width - 8, 420)}
            times={times}
            forbidden={forbidden}
            now={now}
            current={moment.isNow ? moment.prayer : undefined}
            center={{
              // The same prayer that is lit in the list and stands large on Today.
              label: moment.isNow ? t('day.now') : t('prayer.next'),
              title: t(`prayer.${moment.prayer}`),
              time: moment.isNow
                ? `${clock(moment.from)}–${clock(moment.to)}`
                : clock(moment.next.at),
              line: moment.isNow
                ? t('prayer.left', { time: duration(now, moment.to, t) })
                : countdown(now, moment.to, t),
            }}
            scrub={{
              name: (part) => t(`prayer.${part}`),
              until: (at) => countdown(now, at, t),
            }}
          />
        )}

        <View style={styles.page}>
          {nextForbidden && (
            <Tap
              onPress={() => setWhy((value) => !value)}
              accessibilityRole="button"
              accessibilityState={{ expanded: why }}
              sink={0.99}
              radius={14}
              style={styles.forbidLine}
            >
              <View style={[styles.dash, { backgroundColor: colors.danger }]} />
              <Text style={[type.small, tabular, styles.flex, { color: colors.textPrimary }]}>
                {t('prayer.forbiddenNext', {
                  span: `${clock(nextForbidden.start)}–${clock(nextForbidden.end)}`,
                  name: t(`prayer.forbiddenName.${nextForbidden.kind}`),
                })}
              </Text>
              <Feather
                name={why ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textSecondary}
              />
            </Tap>
          )}
          {why && (
            <Rise distance={8} style={styles.why}>
              <Text style={[type.small, { color: colors.textSecondary }]}>
                {t('sky.forbiddenNote', {
                  sunrise: FORBIDDEN_MINUTES.sunrise,
                  zenith: FORBIDDEN_MINUTES.zenith,
                  sunset: FORBIDDEN_MINUTES.sunset,
                })}
              </Text>
              <Tap
                onPress={() => onOpenHadith('muslim', 6, 1929)}
                accessibilityRole="link"
                glow={colors.accentSoft}
                radius={10}
                hitSlop={8}
              >
                <Text style={[type.small, styles.strong, { color: colors.accent }]}>
                  {t('sky.forbiddenSource')}
                </Text>
              </Tap>
            </Rise>
          )}

          {times && moment && (
            <View>
              <PrayerRows
                times={times}
                moment={moment}
                now={now}
                extra={(name) => {
                  const isPrayer = name !== 'sunrise';
                  const on = isPrayer && !!state?.notify[name as PrayerName];
                  return (
                    <View style={styles.buttons}>
                      {Platform.OS === 'android' &&
                        (isPrayer ? (
                          <Tap
                            onPress={() => void setAlarm(name as PrayerName, times[name])}
                            accessibilityRole="button"
                            accessibilityLabel={`${t('prayer.alarm')}: ${t(`prayer.${name}`)}`}
                            glow={colors.accentSoft}
                            sink={0.85}
                            radius={22}
                            style={styles.bell}
                          >
                            <Feather name="clock" size={20} color={colors.textSecondary} />
                          </Tap>
                        ) : (
                          <View style={styles.bell} />
                        ))}
                      {remindersSupported && isPrayer ? (
                        <Tap
                          onPress={() => void toggleBell(name as PrayerName)}
                          haptic={false}
                          accessibilityRole="switch"
                          accessibilityState={{ checked: on }}
                          accessibilityLabel={t('prayer.bellA11y', { name: t(`prayer.${name}`) })}
                          glow={colors.accentSoft}
                          sink={0.85}
                          radius={22}
                          style={styles.bell}
                        >
                          <Feather
                            name={on ? 'bell' : 'bell-off'}
                            size={20}
                            color={on ? colors.accent : colors.textSecondary}
                          />
                        </Tap>
                      ) : (
                        <View style={styles.bell} />
                      )}
                    </View>
                  );
                }}
              />
              {/* What the two small buttons on each row do, said once in words. */}
              {Platform.OS === 'android' && (
                <View style={styles.legend}>
                  <Feather name="clock" size={16} color={colors.textSecondary} />
                  <Text style={[type.small, { color: colors.textSecondary }]}>
                    {t('prayer.alarm')}
                  </Text>
                  {remindersSupported && (
                    <>
                      <Feather
                        name="bell"
                        size={16}
                        color={colors.textSecondary}
                        style={styles.legendGap}
                      />
                      <Text style={[type.small, { color: colors.textSecondary }]}>
                        {t('prayer.notifyLegend')}
                      </Text>
                    </>
                  )}
                </View>
              )}
            </View>
          )}

          <Rise index={6}>
            {remindersSupported && place && (
              <NavRow
                icon="smartphone"
                title={t('prayer.pinned')}
                onPress={() => void togglePinned()}
                right={
                  <Switch
                    value={!!state?.pinned}
                    onValueChange={() => void togglePinned()}
                    trackColor={{ true: colors.accent, false: colors.surface }}
                  />
                }
              />
            )}
            <NavRow icon="navigation" title={t('qibla.title')} onPress={onOpenQibla} />
            <NavRow icon="compass" title={t('guide.title')} onPress={onOpenGuide} />
            <NavRow
              icon="sliders"
              title={t('prayer.calc')}
              sub={state ? t(`prayer.m.${state.settings.method}`) : undefined}
              onPress={() => setCalc((value) => !value)}
              right={
                <Feather
                  name={calc ? 'chevron-up' : 'chevron-down'}
                  size={22}
                  color={colors.textSecondary}
                />
              }
            />
          </Rise>

          {message && <Text style={[type.small, { color: colors.textSecondary }]}>{message}</Text>}

          {calc && state && (
            <Rise distance={8} style={styles.calc}>
              <Text style={[type.small, styles.strong, { color: colors.textSecondary }]}>
                {t('prayer.city')}
              </Text>
              <Tap
                onPress={relocate}
                accessibilityRole="button"
                glow={colors.accentSoft}
                radius={16}
                style={[styles.field, { backgroundColor: colors.surface }]}
              >
                {busy ? (
                  <ActivityIndicator color={colors.textSecondary} />
                ) : (
                  <>
                    <Feather name="navigation" size={18} color={colors.accent} />
                    <Text style={[type.body, { color: colors.textPrimary }]}>
                      {t('prayer.locateAgain')}
                    </Text>
                  </>
                )}
              </Tap>
              {citySearchSupported && (
                <View style={[styles.field, { backgroundColor: colors.surface }]}>
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    onSubmitEditing={search}
                    placeholder={t('prayer.cityPlaceholder')}
                    placeholderTextColor={colors.textSecondary}
                    returnKeyType="search"
                    style={[type.body, styles.flex, styles.input, { color: colors.textPrimary }]}
                  />
                  <Tap
                    onPress={search}
                    accessibilityRole="button"
                    accessibilityLabel={t('prayer.find')}
                    glow={colors.accentSoft}
                    radius={18}
                    hitSlop={8}
                  >
                    <Feather name="search" size={20} color={colors.accent} />
                  </Tap>
                </View>
              )}

              <Text
                style={[type.small, styles.strong, styles.gap, { color: colors.textSecondary }]}
              >
                {t('prayer.asrTitle')}
              </Text>
              <View style={styles.choices}>
                {(['hanafi', 'standard'] as const).map((asr) => {
                  const active = state.settings.asr === asr;
                  return (
                    <Tap
                      key={asr}
                      onPress={() => {
                        updatePrayerState((value) => ({
                          ...value,
                          settings: { ...value.settings, asr },
                        }));
                        reschedule();
                      }}
                      haptic="select"
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      glow={active ? 'rgba(255,255,255,0.4)' : colors.accentSoft}
                      radius={22}
                      style={[
                        styles.choice,
                        { backgroundColor: active ? colors.accent : colors.surface },
                      ]}
                    >
                      <Text
                        style={[
                          type.body,
                          styles.strong,
                          { color: active ? colors.onAccent : colors.textPrimary },
                        ]}
                      >
                        {t(asr === 'hanafi' ? 'prayer.asrHanafi' : 'prayer.asrStandard')}
                      </Text>
                    </Tap>
                  );
                })}
              </View>

              <Text
                style={[type.small, styles.strong, styles.gap, { color: colors.textSecondary }]}
              >
                {t('prayer.method')}
              </Text>
              {METHODS.map((method: MethodId) => {
                const active = state.settings.method === method;
                return (
                  <Tap
                    key={method}
                    onPress={() => {
                      updatePrayerState((value) => ({
                        ...value,
                        settings: { ...value.settings, method },
                      }));
                      reschedule();
                    }}
                    haptic="select"
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    glow={colors.accentSoft}
                    sink={0.99}
                    radius={12}
                    style={styles.method}
                  >
                    <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
                      {t(`prayer.m.${method}`)}
                    </Text>
                    {active && <Feather name="check" size={20} color={colors.accent} />}
                  </Tap>
                );
              })}
              <Text style={[type.small, { color: colors.textSecondary }]}>{t('prayer.note')}</Text>
            </Rise>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: spacing.xxl },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 56,
    paddingHorizontal: screenPadding - 10,
  },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  forbidLine: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 10,
    minHeight: 48,
  },
  dash: { width: 14, height: 4, borderRadius: 2 },
  page: { paddingHorizontal: screenPadding, rowGap: spacing.lg },
  why: { rowGap: spacing.sm },
  buttons: { flexDirection: 'row', marginRight: -12 },
  bell: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: 6,
    marginTop: spacing.xs,
  },
  legendGap: { marginLeft: spacing.md },
  calc: { rowGap: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
  },
  input: { paddingVertical: spacing.sm },
  gap: { marginTop: spacing.md },
  choices: { flexDirection: 'row', columnGap: spacing.sm },
  choice: {
    flex: 1,
    minHeight: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  method: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
});
