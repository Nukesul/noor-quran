import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import { graphOf, partAt } from '../../services/prayer/dayGraph';
import { foreignClock } from '../../services/prayer/foreignClock';
import type { PrayerState } from '../../services/prayer/prayerStore';
import { remindersSupported } from '../../services/reminders/notifications';
import {
  dayMoment,
  dayTimes,
  forbiddenWindows,
  PRAYERS,
  prayerWindows,
  type Place,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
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
import { DaySheet } from './DaySheet';
import { ForbiddenSheet } from './ForbiddenSheet';
import { clock, countdown, dayLabel, duration, upper } from './format';
import { PrayerRows } from './PrayerRows';
import { PrayerSheet } from './PrayerSheet';

/** How long before a time not to pray it is spoken of while a prayer still lasts. */
const SOON = 30 * 60_000;

/**
 * Prayer on Today says one thing first, large: which prayer, and how long.
 * Under it one quiet line: what comes after, or when one does not pray. Then the
 * day as a picture, with the sun on it, and the day as a timetable, in large
 * figures. What belongs to one prayer — a reminder, an alarm, how to pray it —
 * is in its own sheet, behind a tap on its row; other days are in another.
 */
export function TodayPrayer({
  place,
  state,
  now,
  sky,
  top,
  onOpenGuide,
  onOpenForbiddenHadith,
}: {
  place: Place;
  state: PrayerState;
  now: Date;
  sky: SkyColors;
  /** What stands over the words on the same sky: the city, the qibla. */
  top: ReactNode;
  onOpenGuide: () => void;
  onOpenForbiddenHadith: () => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const width = Math.min(useWindowDimensions().width, 480);
  const { settings } = state;

  const [open, setOpen] = useState<PrayerName | null>(null);
  const [days, setDays] = useState(false);
  const [why, setWhy] = useState(false);
  const [probe, setProbe] = useState<number | null>(null);

  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const { times, forbidden, graph } = useMemo(() => {
    const before = new Date(now);
    before.setDate(before.getDate() - 1);
    const own = dayTimes(place, now, settings);
    const { isha } = prayerWindows(place, now, settings);
    const red = forbiddenWindows(place, now, settings);
    return {
      times: own,
      forbidden: red,
      graph: graphOf(
        width,
        own,
        red,
        own.fajr.getTime() - dayTimes(place, before, settings).isha.getTime(),
        isha.end.getTime() - isha.start.getTime(),
      ),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, settings, dayKey, width]);

  const moment = dayMoment(place, now, settings);
  const part = probe === null ? null : partAt(times, probe);
  const lit = part === null ? moment.prayer : part === 'sunrise' ? undefined : part;

  /** The large words: this moment, or the one under the finger. */
  const said = () => {
    if (probe !== null) {
      const at = new Date(probe);
      const red = forbidden.some(
        (span) => probe >= span.start.getTime() && probe < span.end.getTime(),
      );
      return {
        label: red ? upper(t('prayer.legend')) : t(`prayer.${partAt(times, probe)}`),
        title: clock(at),
        line: probe > now.getTime() ? countdown(now, at, t) : '',
      };
    }
    return {
      label: moment.isNow ? t('day.now') : t('prayer.next'),
      title: t(`prayer.${moment.prayer}`),
      line: moment.isNow
        ? t('prayer.left', { time: duration(now, moment.to, t) })
        : countdown(now, moment.next.at, t),
    };
  };
  const words = said();

  /** The one quiet line under them. */
  const note = (): { text: string; red: boolean } | null => {
    if (probe !== null) return null;
    // The nearest time not to pray before the next prayer: the one that matters now.
    const red = forbidden.find(
      (span) =>
        span.end.getTime() > now.getTime() && span.end.getTime() <= moment.next.at.getTime(),
    );
    if (red && red.start.getTime() <= now.getTime()) {
      // As the sun sets, Asr itself can still be saved: that comes before the ban.
      const key = red.kind === 'sunset' ? 'prayer.asrStill' : 'prayer.noPrayerUntil';
      return { text: upper(t(key, { time: clock(red.end) })), red: true };
    }
    if (red && (!moment.isNow || red.start.getTime() - now.getTime() <= SOON)) {
      const text = t('prayer.noPrayerSpan', { from: clock(red.start), to: clock(red.end) });
      return { text, red: true };
    }
    if (!moment.isNow) return null;
    // Fajr ends with the sunrise, long before the next prayer.
    return moment.to.getTime() === moment.next.at.getTime()
      ? {
          text: `${t('prayer.nextWord')}: ${t(`prayer.${moment.next.name}`)}, ${clock(moment.next.at)}`,
          red: false,
        }
      : { text: `${t('prayer.ends')}: ${clock(moment.to)}`, red: false };
  };
  const quiet = note();
  const nameSize = Math.min(50, width * 0.13);

  return (
    <View style={styles.wide}>
      <SkyHead sky={sky}>
        {top}
        <View style={styles.hero}>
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
              { fontSize: nameSize, lineHeight: nameSize * 1.18, color: colors.textPrimary },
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
          <View style={styles.note}>
            {quiet && (
              <Tap
                onPress={() => (quiet.red ? setWhy(true) : setOpen(moment.next.name))}
                accessibilityRole="button"
                radius={16}
                hitSlop={8}
                style={styles.noteRow}
              >
                {quiet.red && <Feather name="slash" size={15} color={colors.danger} />}
                <Text
                  style={[styles.noteText, tabular, { color: sky.quiet }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={1.2}
                >
                  {quiet.text}
                </Text>
              </Tap>
            )}
          </View>
        </View>

        <View style={[styles.column, { width }]}>
          <DayGraph
            graph={graph}
            forbidden={forbidden}
            now={now}
            lit={lit}
            lasts={moment.isNow ? moment.prayer : undefined}
            sky={sky}
            onPick={setOpen}
            onProbe={setProbe}
            probe={probe}
          />
        </View>
      </SkyHead>

      <View style={styles.page}>
        <View style={styles.between}>
          <Tap
            onPress={() => setDays(true)}
            accessibilityRole="button"
            accessibilityLabel={`${t('home.today')}, ${dayLabel(now, language)}. ${t('prayer.otherDays')}`}
            radius={22}
            style={styles.day}
          >
            <Text
              style={[styles.dayText, { color: colors.textPrimary }]}
              maxFontSizeMultiplier={1.25}
            >
              {dayLabel(now, language)}
            </Text>
            <Feather name="chevron-down" size={20} color={colors.textSecondary} />
          </Tap>
          {/* What the red on the graph is, in words; a tap tells more. */}
          <Tap
            onPress={() => setWhy(true)}
            accessibilityRole="button"
            radius={22}
            style={styles.day}
          >
            <View style={[styles.swatch, { backgroundColor: colors.danger }]} />
            <Text
              style={[styles.dayText, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={1.25}
            >
              {t('prayer.legendFull')}
            </Text>
          </Tap>
        </View>
        <PrayerRows
          times={times}
          now={now}
          lit={lit}
          tag={
            probe !== null
              ? undefined
              : t(moment.isNow ? 'prayer.nowShort' : 'prayer.nextWord').toLowerCase()
          }
          bells={remindersSupported ? state.notify : undefined}
          onPress={setOpen}
        />
        {/* Until the first reminder is on: where it is turned on. */}
        {remindersSupported && !PRAYERS.some((name) => state.notify[name]) && (
          <View style={styles.hint}>
            <Feather name="bell" size={18} color={colors.accent} />
            <Text style={[type.small, styles.flex, { color: colors.textSecondary }]}>
              {t('prayer.remindHint')}
            </Text>
          </View>
        )}
        {foreignClock(times.dhuhr) && (
          <Text style={[type.small, styles.foreign, { color: colors.textSecondary }]}>
            {t('prayer.foreignClock')}
          </Text>
        )}
      </View>

      <PrayerSheet
        name={open}
        place={place}
        state={state}
        now={now}
        onClose={() => setOpen(null)}
        onOpenGuide={() => {
          setOpen(null);
          onOpenGuide();
        }}
      />
      <DaySheet shown={days} place={place} state={state} now={now} onClose={() => setDays(false)} />
      <ForbiddenSheet
        shown={why}
        spans={forbidden}
        onClose={() => setWhy(false)}
        onOpenHadith={onOpenForbiddenHadith}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wide: { marginHorizontal: -screenPadding },
  column: { alignSelf: 'center' },
  hero: { alignItems: 'center', paddingHorizontal: screenPadding, marginTop: spacing.xs },
  label: { fontSize: 17, lineHeight: 23 },
  name: { fontFamily: SERIF_FONT, textAlign: 'center' },
  left: { fontSize: 21, lineHeight: 28, fontWeight: '600' },
  // Always there, so nothing moves when it has nothing to say.
  note: { minHeight: 30, marginTop: 2, justifyContent: 'center' },
  noteRow: { flexDirection: 'row', alignItems: 'center', columnGap: 7, minHeight: 30 },
  noteText: { fontSize: 16, lineHeight: 22, flexShrink: 1 },
  // The rows reach a little further out than the words in them: names stand in line with the rest.
  page: { paddingHorizontal: screenPadding - 14 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 7,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  dayText: { fontSize: 16, lineHeight: 22 },
  swatch: { width: 18, height: 5, borderRadius: 2.5 },
  flex: { flex: 1 },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 10,
    marginHorizontal: 14,
    marginTop: spacing.sm,
  },
  foreign: { marginHorizontal: 14, marginTop: spacing.sm },
});
