import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState, type ReactNode } from 'react';
import { Linking, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Rise, Tap, tick } from '../../components/motion';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { graphOf, partAt } from '../../services/prayer/dayGraph';
import { updatePrayerState, type PrayerState } from '../../services/prayer/prayerStore';
import {
  dayMoment,
  dayTimes,
  forbiddenWindows,
  prayerWindows,
  type ForbiddenKind,
  type Place,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
import { remindersSupported } from '../../services/reminders/notifications';
import { screenPadding, SERIF_FONT, spacing, tabular, type, useColors } from '../../theme';
import { DayGraph } from './DayGraph';
import { ForbiddenSheet } from './ForbiddenSheet';
import { clock, countdown, dayLabel, duration } from './format';

/** How many days ahead the times can be looked up. */
const AHEAD = 30;
/** A time not to pray is named beside the prayer of now only when it is this close. */
const SOON_MS = 60 * 60_000;
/** Which prayer stands next to each of the three. */
const FORBIDDEN_BY: Partial<Record<PrayerName, ForbiddenKind>> = {
  fajr: 'sunrise',
  dhuhr: 'zenith',
  asr: 'sunset',
};

/** The same clock time some days ahead, at noon: safely inside that day. */
function noonAfter(now: Date, days: number): Date {
  const day = new Date(now);
  day.setHours(12, 0, 0, 0);
  day.setDate(day.getDate() + days);
  return day;
}

interface Said {
  label: string;
  title: string;
  line: string;
  right?: { label: string; name?: string; time: string };
}

/**
 * Prayer on Today, all of it: the day's graph with the times under it, and the
 * panel that opens from the chosen time — by itself, the prayer of now. The
 * panel says how much is left and what comes next, and holds what belongs to
 * a prayer: its reminder, an alarm, how to pray. A second tap (or choosing
 * another prayer) opens what there is to do after it.
 */
export function TodayPrayer({
  place,
  state,
  now,
  onHadith,
  onOpenGuide,
  onOpenForbiddenHadith,
  tasks,
}: {
  place: Place;
  state: PrayerState;
  now: Date;
  onHadith: () => void;
  onOpenGuide: () => void;
  onOpenForbiddenHadith: () => void;
  /** What there is to do after a prayer; null when nothing. */
  tasks: (name: PrayerName) => ReactNode;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const reschedule = useRescheduleReminders();
  const width = Math.min(useWindowDimensions().width, 480);
  const { settings } = state;

  /** 0 is today, 1 tomorrow… */
  const [ahead, setAhead] = useState(0);
  const [picked, setPicked] = useState<PrayerName | null>(null);
  const [open, setOpen] = useState(false);
  const [probe, setProbe] = useState<number | null>(null);
  const [why, setWhy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const live = ahead === 0;
  const day = live ? now : noonAfter(now, ahead);
  const dayKey = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
  const { times, forbidden, graph } = useMemo(() => {
    const before = new Date(day);
    before.setDate(before.getDate() - 1);
    const own = dayTimes(place, day, settings);
    const windows = prayerWindows(place, day, settings);
    const nightBefore = own.fajr.getTime() - dayTimes(place, before, settings).isha.getTime();
    const nightAfter = windows.isha.end.getTime() - windows.isha.start.getTime();
    return {
      times: own,
      forbidden: forbiddenWindows(place, day, settings),
      graph: graphOf(width, own, nightBefore, nightAfter),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, settings, dayKey, width]);

  const moment = live ? dayMoment(place, now, settings) : null;
  const home: PrayerName = moment?.prayer ?? 'fajr';
  const under = probe === null ? null : partAt(times, probe);
  const lit: PrayerName = under ? (under === 'sunrise' ? 'dhuhr' : under) : (picked ?? home);
  const current = moment?.isNow ? moment.prayer : undefined;
  const nextToday =
    moment && moment.next.at.getTime() === times[moment.next.name].getTime()
      ? moment.next.name
      : undefined;

  const choose = (name: PrayerName) => {
    setMessage(null);
    if (name === lit) {
      // Once more on the same prayer: its tasks open and close; another one gives way to now.
      if (name === home) setOpen((value) => !value);
      else {
        setPicked(null);
        setOpen(false);
      }
      return;
    }
    setPicked(name === home ? null : name);
    setOpen(name !== home);
  };
  const step = (by: number) => {
    setAhead((value) => Math.min(AHEAD, Math.max(0, value + by)));
    setPicked(null);
    setOpen(false);
    setMessage(null);
  };

  const said = (): Said => {
    if (probe !== null) {
      const at = new Date(probe);
      const red = forbidden.find(
        (span) => probe >= span.start.getTime() && probe < span.end.getTime(),
      );
      const waits = probe > now.getTime();
      return {
        label: red ? t(`sky.forbidden.${red.kind}`) : t(`prayer.${under === null ? lit : under}`),
        title: clock(at),
        line: live && waits ? countdown(now, at, t) : dayLabel(day, language),
      };
    }
    const title = t(`prayer.${lit}`);
    const ends = (at: Date) => ({
      label: t('prayer.ends'),
      name: undefined,
      time: clock(at),
    });
    if (!moment) {
      const own = prayerWindows(place, day, settings)[lit];
      return {
        label: dayLabel(day, language),
        title,
        line: clock(own.start),
        right: ends(own.end),
      };
    }
    if (current === lit) {
      const left = t('prayer.left', { time: duration(now, moment.to, t) });
      // Fajr ends with the sunrise, long before the next prayer.
      const right =
        moment.to.getTime() === moment.next.at.getTime()
          ? {
              label: t('prayer.nextWord'),
              name: t(`prayer.${moment.next.name}`),
              time: clock(moment.next.at),
            }
          : ends(moment.to);
      return { label: t('day.now'), title, line: left, right };
    }
    if (lit === moment.next.name) {
      // After Isha this is tomorrow's Fajr.
      const own = prayerWindows(place, moment.next.at, settings)[lit];
      return {
        label: t('prayer.next'),
        title,
        line: countdown(now, own.start, t),
        right: ends(own.end),
      };
    }
    const own = prayerWindows(place, now, settings)[lit];
    return {
      label: t('home.today'),
      title,
      line: own.start.getTime() <= now.getTime() ? t('prayer.over') : countdown(now, own.start, t),
      right: ends(own.end),
    };
  };
  const words = said();

  // The red line of the panel: what is forbidden right now, or what stands beside this prayer.
  const active = live
    ? forbidden.find(
        (span) => span.start.getTime() <= now.getTime() && span.end.getTime() > now.getTime(),
      )
    : undefined;
  const beside = forbidden.find((span) => span.kind === FORBIDDEN_BY[lit]);
  const wait = beside ? beside.start.getTime() - now.getTime() : 0;
  const red =
    active && lit === home
      ? active
      : beside && (lit !== current || (wait > 0 && wait <= SOON_MS))
        ? beside
        : null;

  const bell = async () => {
    const on = !state.notify[lit];
    if (on && !(await askNotificationPermission(t('reminders.title')))) {
      setMessage(t('prayer.notifyDenied'));
      return;
    }
    tick(on ? 'confirm' : 'select');
    updatePrayerState((value) => ({ ...value, notify: { ...value.notify, [lit]: on } }));
    reschedule();
  };
  /** Opens the phone's Clock with the time filled in: its alarm rings even on silent. */
  const alarm = async () => {
    const at = times[lit];
    try {
      await Linking.sendIntent('android.intent.action.SET_ALARM', [
        { key: 'android.intent.extra.alarm.HOUR', value: at.getHours() },
        { key: 'android.intent.extra.alarm.MINUTES', value: at.getMinutes() },
        { key: 'android.intent.extra.alarm.MESSAGE', value: t(`prayer.${lit}`) },
        { key: 'android.intent.extra.alarm.SKIP_UI', value: false },
      ]);
      setMessage(t('prayer.alarmHint'));
    } catch {
      setMessage(t('prayer.alarmFailed', { time: clock(at) }));
    }
  };

  const arrow = (by: -1 | 1) => {
    const off = by < 0 ? ahead === 0 : ahead === AHEAD;
    return (
      <Tap
        onPress={() => step(by)}
        disabled={off}
        haptic="select"
        accessibilityRole="button"
        accessibilityLabel={t(by < 0 ? 'prayer.dayBefore' : 'prayer.dayAfter')}
        accessibilityState={{ disabled: off }}
        radius={22}
        style={[styles.step, off && styles.off]}
      >
        <Feather
          name={by < 0 ? 'chevron-left' : 'chevron-right'}
          size={22}
          color={colors.textPrimary}
        />
      </Tap>
    );
  };

  const belled = !!state.notify[lit];
  const after = open && live && probe === null ? tasks(lit) : null;

  return (
    <View style={[styles.wide, { width }]}>
      <View style={styles.day}>
        {arrow(-1)}
        <Text
          style={[styles.date, { fontSize: width < 390 ? 14.5 : 16, color: colors.textSecondary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          maxFontSizeMultiplier={1.2}
        >
          {ahead < 2 && (
            <Text style={[styles.strong, { color: colors.textPrimary }]}>
              {live ? t('home.today') : t('prayer.tomorrow')}
              {' · '}
            </Text>
          )}
          {dayLabel(day, language)}
        </Text>
        {arrow(1)}
        <Tap
          onPress={() => setWhy(true)}
          accessibilityRole="button"
          accessibilityLabel={t('sky.forbiddenTitle')}
          radius={12}
          style={styles.legend}
        >
          <View style={[styles.dash, { backgroundColor: colors.danger }]} />
          <Text
            style={[styles.legendText, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={1.15}
          >
            {t('prayer.legend')}
          </Text>
        </Tap>
      </View>

      <DayGraph
        graph={graph}
        times={times}
        forbidden={forbidden}
        now={live ? now : null}
        current={current}
        next={nextToday}
        lit={lit}
        probing={probe !== null}
        onPick={choose}
        onProbe={setProbe}
        onHadith={onHadith}
      />

      <View style={[styles.panel, { backgroundColor: colors.raised }]}>
        <View style={styles.words}>
          <View style={styles.flex}>
            <Text style={[styles.label, { color: colors.highlight }]} numberOfLines={1}>
              {words.label}
            </Text>
            <Text
              style={[
                styles.name,
                tabular,
                {
                  fontSize: Math.min(46, width * (words.title.length > 7 ? 0.097 : 0.112)),
                  color: colors.textPrimary,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
              maxFontSizeMultiplier={1.1}
            >
              {words.title}
            </Text>
            <Text style={[styles.line, tabular, { color: colors.textPrimary }]}>{words.line}</Text>
          </View>
          {words.right && (
            <View style={styles.right}>
              <Text style={[type.small, { color: colors.textSecondary }]}>{words.right.label}</Text>
              {words.right.name && (
                <Text
                  style={[styles.nextName, { color: colors.textPrimary }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.1}
                >
                  {words.right.name}
                </Text>
              )}
              <Text style={[styles.line, styles.bold, tabular, { color: colors.textPrimary }]}>
                {words.right.time}
              </Text>
            </View>
          )}
        </View>

        {red && probe === null && (
          <Tap
            onPress={() => setWhy(true)}
            accessibilityRole="button"
            sink={0.99}
            radius={12}
            style={styles.red}
          >
            <View style={[styles.dash, { backgroundColor: colors.danger }]} />
            <Text style={[type.small, tabular, styles.flex, { color: colors.textPrimary }]}>
              {red === active
                ? `${t(`sky.forbidden.${red.kind}`)} · ${clock(red.start)}–${clock(red.end)}`
                : t('prayer.notThen', {
                    span: `${clock(red.start)}–${clock(red.end)}`,
                    name: t(`prayer.forbiddenName.${red.kind}`),
                  })}
            </Text>
          </Tap>
        )}

        <View style={styles.actions}>
          {remindersSupported && (
            <Action
              icon={belled ? 'bell' : 'bell-off'}
              title={t('prayer.notifyLegend')}
              on={belled}
              label={t('prayer.bellA11y', { name: t(`prayer.${lit}`) })}
              onPress={() => void bell()}
            />
          )}
          {Platform.OS === 'android' && live && (
            <Action
              icon="clock"
              title={t('prayer.alarm')}
              label={`${t('prayer.alarm')}: ${t(`prayer.${lit}`)}`}
              onPress={() => void alarm()}
            />
          )}
          <Action
            icon="compass"
            title={t('prayer.how')}
            label={t('guide.title')}
            onPress={onOpenGuide}
          />
        </View>
        {message && (
          <Text style={[type.small, styles.message, { color: colors.textSecondary }]}>
            {message}
          </Text>
        )}
        {after && (
          <Rise key={lit} distance={6} style={styles.tasks}>
            {after}
          </Rise>
        )}
      </View>

      <ForbiddenSheet
        shown={why}
        spans={forbidden}
        onClose={() => setWhy(false)}
        onOpenHadith={onOpenForbiddenHadith}
      />
    </View>
  );
}

/** One of the panel's three: a picture and its word, wide enough for any thumb. */
function Action({
  icon,
  title,
  label,
  on,
  onPress,
}: {
  icon: 'bell' | 'bell-off' | 'clock' | 'compass';
  title: string;
  label: string;
  /** A switch, and whether it is on; a plain button when absent. */
  on?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      haptic={on === undefined ? 'tap' : false}
      accessibilityRole={on === undefined ? 'button' : 'switch'}
      accessibilityState={on === undefined ? undefined : { checked: on }}
      accessibilityLabel={label}
      radius={18}
      style={[styles.action, { backgroundColor: on ? colors.accent : colors.background }]}
    >
      <Feather name={icon} size={21} color={on ? colors.onAccent : colors.accent} />
      <Text
        style={[styles.actionText, { color: on ? colors.onAccent : colors.textPrimary }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.1}
      >
        {title}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -screenPadding, alignSelf: 'center' },
  day: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginBottom: 10 },
  step: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  date: { lineHeight: 22, flexShrink: 1 },
  strong: { fontWeight: '600' },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 7,
    minHeight: 44,
    marginLeft: 'auto',
    paddingHorizontal: screenPadding - 8,
  },
  legendText: { fontSize: 14, lineHeight: 20 },
  dash: { width: 16, height: 5, borderRadius: 3 },
  panel: { marginHorizontal: 8, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 14 },
  flex: { flex: 1 },
  words: { flexDirection: 'row', alignItems: 'flex-end', columnGap: 10 },
  label: { fontSize: 15, lineHeight: 22, fontWeight: '600' },
  name: { fontFamily: SERIF_FONT, lineHeight: 56 },
  line: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  bold: { fontWeight: '700' },
  right: { alignItems: 'flex-end' },
  nextName: { fontFamily: SERIF_FONT, fontSize: 24, lineHeight: 34 },
  red: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 9,
    minHeight: 44,
    marginTop: 4,
  },
  actions: { flexDirection: 'row', columnGap: 8, marginTop: 12 },
  action: {
    flex: 1,
    minHeight: 62,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: 5,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  actionText: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  message: { marginTop: spacing.sm },
  tasks: { marginTop: spacing.sm },
});
