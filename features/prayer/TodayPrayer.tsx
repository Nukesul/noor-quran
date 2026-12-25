import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState, type ReactNode } from 'react';
import { Linking, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Rise, Tap, tick } from '../../components/motion';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { graphOf, partAt } from '../../services/prayer/dayGraph';
import { foreignClock } from '../../services/prayer/foreignClock';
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
import {
  screenPadding,
  SERIF_FONT,
  spacing,
  tabular,
  type,
  useColors,
  type SkyColors,
} from '../../theme';
import { SkyHead } from '../home/SkyHead';
import { DayGraph } from './DayGraph';
import { ForbiddenSheet } from './ForbiddenSheet';
import { PrayerRows } from './PrayerRows';
import { clock, countdown, dayLabel, duration } from './format';

/** How many days ahead the times can be looked up. */
const AHEAD = 30;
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
 * Prayer on Today, all of it on one screen: the prayer of now and the next one,
 * large; the day's graph; and the list of the times. The graph and the list are one: a
 * tap on a prayer in either lights it in both and opens its row — how long
 * until it, when it ends, an alarm, how to pray, and what there is to do after
 * it. A finger along the graph reads any moment in the large words.
 */
export function TodayPrayer({
  place,
  state,
  now,
  sky,
  top,
  onOpenGuide,
  onOpenForbiddenHadith,
  tasks,
}: {
  place: Place;
  state: PrayerState;
  now: Date;
  sky: SkyColors;
  /** What stands over the words on the same sky: the city, the qibla. */
  top: ReactNode;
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
  const part = probe === null ? null : partAt(times, probe);
  const lit: PrayerName = part ? (part === 'sunrise' ? 'dhuhr' : part) : (picked ?? home);
  const current = moment?.isNow ? moment.prayer : undefined;
  const nextToday =
    moment && moment.next.at.getTime() === times[moment.next.name].getTime()
      ? moment.next.name
      : undefined;

  const choose = (name: PrayerName) => {
    setMessage(null);
    if (name === lit && open) {
      setPicked(null);
      setOpen(false);
    } else {
      setPicked(name === home ? null : name);
      setOpen(true);
    }
  };
  const step = (by: number) => {
    setAhead((value) => Math.min(AHEAD, Math.max(0, value + by)));
    setPicked(null);
    setOpen(false);
    setMessage(null);
  };

  /** The large words: now and next, or the moment under the finger. */
  const said = (): Said => {
    if (probe !== null) {
      const at = new Date(probe);
      const red = forbidden.find(
        (span) => probe >= span.start.getTime() && probe < span.end.getTime(),
      );
      return {
        label: red ? t(`sky.forbidden.${red.kind}`) : t(`prayer.${partAt(times, probe)}`),
        title: clock(at),
        line: live && probe > now.getTime() ? countdown(now, at, t) : dayLabel(day, language),
      };
    }
    if (!moment) {
      // Another day: the chosen prayer and its time.
      const own = prayerWindows(place, day, settings)[lit];
      return {
        label: dayLabel(day, language),
        title: t(`prayer.${lit}`),
        line: clock(own.start),
        right: { label: t('prayer.ends'), time: clock(own.end) },
      };
    }
    const title = t(`prayer.${moment.prayer}`);
    const nextAt = clock(moment.next.at);
    if (!moment.isNow) {
      return {
        label: t('prayer.next'),
        title,
        line: countdown(now, moment.next.at, t),
        right: { label: t('prayer.begins'), time: nextAt },
      };
    }
    return {
      label: t('day.now'),
      title,
      line: t('prayer.left', { time: duration(now, moment.to, t) }),
      // Fajr ends with the sunrise, long before the next prayer.
      right:
        moment.to.getTime() === moment.next.at.getTime()
          ? { label: t('prayer.nextWord'), name: t(`prayer.${moment.next.name}`), time: nextAt }
          : { label: t('prayer.ends'), time: clock(moment.to) },
    };
  };
  const words = said();

  /** What stands under an open row: when, and until when. */
  const facts = (name: PrayerName) => {
    if (moment?.isNow && moment.prayer === name) {
      return {
        when: t('prayer.left', { time: duration(now, moment.to, t) }),
        ends: moment.to,
      };
    }
    // After Isha the row of Fajr speaks of tomorrow's.
    const base = moment && name === moment.next.name ? moment.next.at : day;
    const own = prayerWindows(place, base, settings)[name];
    const when = !live
      ? `${clock(own.start)} – ${clock(own.end)}`
      : own.start.getTime() <= now.getTime()
        ? t('prayer.over')
        : countdown(now, own.start, t);
    return { when, ends: own.end };
  };

  // A time not to pray, right now: said under the large words, whatever is open.
  const active = live
    ? forbidden.find(
        (span) => span.start.getTime() <= now.getTime() && span.end.getTime() > now.getTime(),
      )
    : undefined;

  const bell = async (name: PrayerName) => {
    const on = !state.notify[name];
    if (on && !(await askNotificationPermission(t('reminders.title')))) {
      setMessage(t('prayer.notifyDenied'));
      return;
    }
    tick(on ? 'confirm' : 'select');
    updatePrayerState((value) => ({ ...value, notify: { ...value.notify, [name]: on } }));
    reschedule();
  };
  /** Opens the phone's Clock with the time filled in: its alarm rings even on silent. */
  const alarm = async (name: PrayerName) => {
    const at = times[name];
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

  const under = (name: PrayerName) => {
    if (!open || name !== lit || probe !== null) return null;
    const { when, ends } = facts(name);
    const red = forbidden.find((span) => span.kind === FORBIDDEN_BY[name]);
    return (
      <Rise distance={6} style={styles.under}>
        <View style={styles.facts}>
          <Text style={[styles.fact, styles.strong, tabular, { color: colors.textPrimary }]}>
            {when}
          </Text>
          {live && (
            <Text style={[styles.fact, tabular, { color: colors.textSecondary }]}>
              {`${t('prayer.ends')} ${clock(ends)}`}
            </Text>
          )}
        </View>
        {red && (
          <RedLine
            text={t('prayer.notThen', {
              span: `${clock(red.start)}–${clock(red.end)}`,
              name: t(`prayer.forbiddenName.${red.kind}`),
            })}
            onPress={() => setWhy(true)}
          />
        )}
        <View style={styles.actions}>
          {Platform.OS === 'android' && live && (
            <Action
              icon="clock"
              title={t('prayer.alarm')}
              label={`${t('prayer.alarm')}: ${t(`prayer.${name}`)}`}
              onPress={() => void alarm(name)}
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
        {live && tasks(name)}
      </Rise>
    );
  };

  return (
    <View style={styles.wide}>
      <SkyHead sky={sky}>
        {top}
        <View style={[styles.column, { width }]}>
          <View style={styles.hero}>
            <View style={styles.words}>
              <View style={styles.flex}>
                <Text
                  style={[styles.label, tabular, { color: sky.quiet }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                >
                  {words.label}
                </Text>
                <Text
                  style={[
                    styles.name,
                    tabular,
                    { fontSize: Math.min(46, width * 0.115), color: colors.textPrimary },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                  maxFontSizeMultiplier={1.1}
                >
                  {words.title}
                </Text>
                <Text
                  style={[styles.left, tabular, { color: colors.textPrimary }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={1.2}
                >
                  {words.line}
                </Text>
              </View>
              {words.right && (
                <View style={styles.right}>
                  <Text style={[styles.label, { color: sky.quiet }]} maxFontSizeMultiplier={1.2}>
                    {words.right.label}
                  </Text>
                  <Text
                    style={[styles.time, tabular, { color: colors.textPrimary }]}
                    maxFontSizeMultiplier={1.1}
                  >
                    {words.right.time}
                  </Text>
                  <Text
                    style={[styles.left, { color: colors.textPrimary }]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {words.right.name ?? ' '}
                  </Text>
                </View>
              )}
            </View>

            {active && probe === null && (
              <RedLine
                text={`${t(`sky.forbidden.${active.kind}`)}, ${clock(active.start)}–${clock(active.end)}`}
                onPress={() => setWhy(true)}
              />
            )}
          </View>

          <DayGraph
            graph={graph}
            forbidden={forbidden}
            now={live ? now : null}
            lit={lit}
            onPick={choose}
            onProbe={setProbe}
            probe={probe}
            halo={sky.low}
          />
        </View>
      </SkyHead>

      <View style={[styles.column, { width }]}>
        <View style={styles.day}>
          {arrow(-1)}
          <Text
            style={[
              styles.date,
              { fontSize: width < 390 ? 14.5 : 16, color: colors.textSecondary },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            maxFontSizeMultiplier={1.2}
          >
            {ahead < 2 && (
              <Text style={[styles.strong, { color: colors.textPrimary }]}>
                {`${live ? t('home.today') : t('prayer.tomorrow')}, `}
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

        <View style={styles.rows}>
          <PrayerRows
            times={times}
            now={live ? now : null}
            current={current}
            gone={
              moment
                ? (now.getTime() - moment.from.getTime()) /
                  (moment.to.getTime() - moment.from.getTime())
                : 0
            }
            next={nextToday}
            lit={lit}
            bells={remindersSupported ? state.notify : undefined}
            onPress={choose}
            onBell={(name) => void bell(name)}
            under={under}
          />
          {foreignClock(times.dhuhr) && (
            <Text style={[type.small, styles.message, { color: colors.textSecondary }]}>
              {t('prayer.foreignClock')}
            </Text>
          )}
          {message && !open && (
            <Text style={[type.small, styles.message, { color: colors.textSecondary }]}>
              {message}
            </Text>
          )}
        </View>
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

/** A red dash and why: the same red as on the graph. Opens the three times and their hadith. */
function RedLine({ text, onPress }: { text: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Tap onPress={onPress} accessibilityRole="button" sink={0.99} radius={12} style={styles.red}>
      <View style={[styles.dash, { backgroundColor: colors.danger }]} />
      <Text style={[type.small, tabular, styles.flex, { color: colors.textPrimary }]}>{text}</Text>
    </Tap>
  );
}

function Action({
  icon,
  title,
  label,
  onPress,
}: {
  icon: 'clock' | 'compass';
  title: string;
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      radius={24}
      style={[styles.action, { backgroundColor: colors.background }]}
    >
      <Feather name={icon} size={19} color={colors.accent} />
      <Text
        style={[styles.actionText, { color: colors.textPrimary }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.15}
      >
        {title}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -screenPadding },
  column: { alignSelf: 'center' },
  day: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, marginTop: 4 },
  step: { width: 44, height: 38, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  date: { lineHeight: 22, flexShrink: 1 },
  strong: { fontWeight: '600' },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 7,
    minHeight: 38,
    marginLeft: 'auto',
    paddingHorizontal: screenPadding - 8,
  },
  legendText: { fontSize: 14, lineHeight: 20 },
  dash: { width: 16, height: 5, borderRadius: 3 },
  hero: { paddingHorizontal: screenPadding, marginTop: 4, marginBottom: 14 },
  rows: { marginHorizontal: 8 },
  flex: { flex: 1 },
  words: { flexDirection: 'row', columnGap: 12 },
  label: { fontSize: 16, lineHeight: 22 },
  name: { fontFamily: SERIF_FONT, lineHeight: 54 },
  left: { fontSize: 17, lineHeight: 24, fontWeight: '500' },
  // Both columns stand on the same three lines.
  time: { fontSize: 26, lineHeight: 54, fontWeight: '600' },
  right: { alignItems: 'flex-end' },
  red: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 9,
    minHeight: 44,
    marginTop: 4,
  },
  under: { paddingHorizontal: 14, paddingBottom: 12 },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 10,
    paddingLeft: 28,
    paddingBottom: 8,
  },
  fact: { fontSize: 16, lineHeight: 22 },
  actions: { flexDirection: 'row', columnGap: 8, marginTop: 2 },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: 10,
  },
  actionText: { fontSize: 15, lineHeight: 20, fontWeight: '600', flexShrink: 1 },
  // The rows stand 8 from the edge: this puts words in line with the page.
  message: { marginTop: spacing.sm, marginHorizontal: screenPadding - 8 },
});
