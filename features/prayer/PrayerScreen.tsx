import Feather from '@expo/vector-icons/Feather';
import { useRef, useState } from 'react';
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
  prayerWindows,
  METHODS,
  type MethodId,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
import { remindersSupported } from '../../services/reminders/notifications';
import { screenPadding, spacing, tabular, type, useColors } from '../../theme';
import { clock, countdown, dayLabel, duration } from './format';
import { ForbiddenSoon } from './ForbiddenSoon';
import { DayDial } from './DayDial';
import { PrayerRows } from './PrayerRows';

/** How many days ahead the times can be looked up. */
const AHEAD = 30;

/**
 * The day's prayers. The ring and the list are one instrument: a tap on a
 * prayer, in either, lights its arc and puts its time in the middle. Until
 * then both show the prayer of now. Under the ring, what one needs right
 * before praying: the qibla and how to pray. One bell on a row; the alarm
 * opens with the row. How the times are counted waits at the bottom.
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
  const { t, language } = useTranslation();
  const scroll = useRef<ScrollView>(null);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  /** 0 is today, 1 tomorrow… */
  const [ahead, setAhead] = useState(0);
  /** The prayer tapped, if any; its row stands open. */
  const [picked, setPicked] = useState<PrayerName | null>(null);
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
  const live = ahead === 0;
  const day = live ? now : noonAfter(now, ahead);
  const times = place && state ? dayTimes(place, day, state.settings) : null;
  const moment = place && state && live ? dayMoment(place, now, state.settings) : null;
  const forbidden = place && state ? forbiddenWindows(place, day, state.settings) : [];
  // The nearest one is named; all three open with a tap.
  const nearest = forbidden.find((span) => span.end.getTime() > now.getTime()) ?? forbidden[0];
  const lit: PrayerName = picked ?? moment?.prayer ?? 'fajr';

  /** What the middle of the ring says of the lit prayer. */
  const middle = () => {
    if (!place || !state) return null;
    const { settings } = state;
    const title = t(`prayer.${lit}`);
    const span = (from: Date, to: Date) => `${clock(from)} – ${clock(to)}`;
    if (!moment) {
      const own = prayerWindows(place, day, settings)[lit];
      return { label: dayLabel(day, language), title, time: span(own.start, own.end), line: '' };
    }
    if (moment.isNow && lit === moment.prayer) {
      return {
        label: t('day.now'),
        title,
        time: span(moment.from, moment.to),
        line: t('prayer.left', { time: duration(now, moment.to, t) }),
      };
    }
    if (lit === moment.next.name) {
      // After Isha this is tomorrow's Fajr.
      const own = prayerWindows(place, moment.next.at, settings)[lit];
      return {
        label: t('prayer.next'),
        title,
        time: span(own.start, own.end),
        line: countdown(now, own.start, t),
      };
    }
    const own = prayerWindows(place, now, settings)[lit];
    const over = own.start.getTime() <= now.getTime();
    return {
      label: t('home.today'),
      title,
      time: span(own.start, own.end),
      line: over ? t('prayer.over') : countdown(now, own.start, t),
    };
  };
  const center = middle();

  const step = (by: number) => {
    setAhead((value) => Math.min(AHEAD, Math.max(0, value + by)));
    setPicked(null);
    setMessage(null);
  };
  const changeCity = () => {
    setCalc(true);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 120);
  };

  return (
    <SafeAreaView
      edges={['bottom']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        ref={scroll}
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
          <Text
            style={[type.heading, styles.flex, { color: colors.textPrimary }]}
            accessibilityRole="header"
          >
            {t('prayer.title')}
          </Text>
          <Tap onPress={changeCity} accessibilityRole="button" radius={20} style={styles.place}>
            <Feather name="map-pin" size={15} color={colors.textSecondary} />
            <Text
              style={[type.small, styles.shrink, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {place?.name ?? t('prayer.noCity')}
            </Text>
          </Tap>
        </View>

        {times && center && (
          <DayDial
            size={Math.min(width - 8, 420)}
            times={times}
            forbidden={forbidden}
            now={now}
            live={live}
            current={moment?.isNow ? moment.prayer : undefined}
            lit={lit}
            center={center}
            onPick={(name) => setPicked(name === moment?.prayer ? null : name)}
            scrub={{
              name: (part) => t(`prayer.${part}`),
              until: (at) => countdown(now, at, t),
            }}
          />
        )}

        <View style={styles.page}>
          {place && state && live && (
            <ForbiddenSoon place={place} settings={state.settings} now={now} centered />
          )}

          <View style={styles.quick}>
            {(
              [
                ['navigation', t('qibla.title'), onOpenQibla],
                ['compass', t('prayer.how'), onOpenGuide],
              ] as const
            ).map(([icon, title, open]) => (
              <Tap
                key={icon}
                onPress={open}
                accessibilityRole="button"
                radius={27}
                style={[styles.quickButton, { backgroundColor: colors.raised }]}
              >
                <Feather name={icon} size={19} color={colors.accent} />
                <Text
                  style={[styles.quickText, { color: colors.textPrimary }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.2}
                >
                  {title}
                </Text>
              </Tap>
            ))}
          </View>

          {times && (
            <View style={styles.day}>
              <Text style={[type.body, styles.flex, { color: colors.textSecondary }]}>
                {ahead < 2 && (
                  <Text style={[styles.strong, { color: colors.textPrimary }]}>
                    {live ? t('home.today') : t('prayer.tomorrow')}
                    {' · '}
                  </Text>
                )}
                {dayLabel(day, language)}
              </Text>
              {([-1, 1] as const).map((by) => {
                const off = by < 0 ? ahead === 0 : ahead === AHEAD;
                return (
                  <Tap
                    key={by}
                    onPress={() => step(by)}
                    disabled={off}
                    haptic="select"
                    accessibilityRole="button"
                    accessibilityLabel={t(by < 0 ? 'prayer.dayBefore' : 'prayer.dayAfter')}
                    accessibilityState={{ disabled: off }}
                    radius={24}
                    style={[styles.bell, off && styles.off]}
                  >
                    <Feather
                      name={by < 0 ? 'chevron-left' : 'chevron-right'}
                      size={24}
                      color={colors.textPrimary}
                    />
                  </Tap>
                );
              })}
            </View>
          )}

          {times && (
            <View>
              <PrayerRows
                times={times}
                moment={moment}
                now={live ? now : new Date(0)}
                selected={lit}
                onPress={(name) => setPicked((value) => (value === name ? null : name))}
                under={(name) =>
                  Platform.OS === 'android' && live && picked === name ? (
                    <View style={styles.under}>
                      <Tap
                        onPress={() => void setAlarm(name, times[name])}
                        accessibilityRole="button"
                        radius={24}
                        style={[styles.alarm, { backgroundColor: colors.accentSoft }]}
                      >
                        <Feather name="clock" size={19} color={colors.textPrimary} />
                        <Text style={[type.small, styles.strong, { color: colors.textPrimary }]}>
                          {t('prayer.setAlarm')}
                        </Text>
                      </Tap>
                    </View>
                  ) : null
                }
                extra={(name) => {
                  const isPrayer = name !== 'sunrise';
                  const on = isPrayer && !!state?.notify[name as PrayerName];
                  return (
                    <View style={styles.bells}>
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
                        remindersSupported && <View style={styles.bell} />
                      )}
                    </View>
                  );
                }}
              />
              {message && (
                <Text style={[type.small, styles.message, { color: colors.textSecondary }]}>
                  {message}
                </Text>
              )}
            </View>
          )}

          <Rise index={6}>
            {nearest && (
              <Tap
                onPress={() => setWhy((value) => !value)}
                accessibilityRole="button"
                accessibilityState={{ expanded: why }}
                sink={0.985}
                radius={14}
                style={styles.forbid}
              >
                <View style={styles.dashBox}>
                  <View style={[styles.dash, { backgroundColor: colors.danger }]} />
                </View>
                <View style={styles.flex}>
                  <Text style={[type.body, { color: colors.textPrimary }]}>
                    {t('sky.forbiddenTitle')}
                  </Text>
                  <Text style={[type.small, tabular, { color: colors.textSecondary }]}>
                    {`${clock(nearest.start)}–${clock(nearest.end)}, ${t(`prayer.forbiddenName.${nearest.kind}`)}`}
                  </Text>
                </View>
                <Feather
                  name={why ? 'chevron-up' : 'chevron-down'}
                  size={22}
                  color={colors.textSecondary}
                />
              </Tap>
            )}
            {why && (
              <Rise distance={8} style={styles.why}>
                {forbidden.map((span) => (
                  <View key={span.kind} style={styles.whyRow}>
                    <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
                      {upper(t(`prayer.forbiddenName.${span.kind}`))}
                    </Text>
                    <Text
                      style={[type.body, styles.strong, tabular, { color: colors.textPrimary }]}
                    >
                      {`${clock(span.start)} – ${clock(span.end)}`}
                    </Text>
                  </View>
                ))}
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

          {!times && message && (
            <Text style={[type.small, { color: colors.textSecondary }]}>{message}</Text>
          )}

          {(calc || !place) && state && (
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

/** Noon, some days ahead: safely inside that day whatever the clock does. */
function noonAfter(now: Date, days: number): Date {
  const day = new Date(now);
  day.setHours(12, 0, 0, 0);
  day.setDate(day.getDate() + days);
  return day;
}

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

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
  shrink: { flexShrink: 1 },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 48,
    maxWidth: '45%',
    paddingHorizontal: 10,
  },
  quick: { flexDirection: 'row', columnGap: 10 },
  quickButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 9,
    minHeight: 54,
    paddingHorizontal: 12,
    borderRadius: 27,
  },
  quickText: { fontSize: 16, lineHeight: 22, fontWeight: '600', flexShrink: 1 },
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: -12,
    marginBottom: -spacing.md,
  },
  off: { opacity: 0.3 },
  under: { paddingHorizontal: 14, paddingBottom: 14 },
  alarm: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.sm,
    minHeight: 48,
    borderRadius: 24,
  },
  message: { marginTop: spacing.sm },
  forbid: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md, minHeight: 64 },
  dashBox: { width: 24, alignItems: 'center' },
  dash: { width: 18, height: 5, borderRadius: 3 },
  page: { paddingHorizontal: screenPadding, rowGap: spacing.lg },
  why: { rowGap: spacing.sm, paddingLeft: 24 + spacing.md, paddingBottom: spacing.md },
  whyRow: { flexDirection: 'row', columnGap: spacing.md },
  bells: { flexDirection: 'row', marginRight: -8 },
  bell: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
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
