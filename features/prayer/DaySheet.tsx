import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { Sheet } from '../../components/Sheet';
import { useTranslation } from '../../locales';
import { hijriOf } from '../../services/prayer/hijri';
import type { PrayerState } from '../../services/prayer/prayerStore';
import { dayTimes, type Place } from '../../services/prayer/prayerTimes';
import { spacing, type, useColors } from '../../theme';
import { dayLabel, hijriLabel, weekday } from './format';
import { PrayerRows } from './PrayerRows';

/** How many days ahead the times can be looked up. */
const AHEAD = 60;

/** The same day of the clock some days ahead, at noon: safely inside that day. */
function noonAfter(now: Date, days: number): Date {
  const day = new Date(now);
  day.setHours(12, 0, 0, 0);
  day.setDate(day.getDate() + days);
  return day;
}

/** The timetable of another day: one day at a time, two arrows, and nothing else. */
export function DaySheet({
  shown,
  place,
  state,
  now,
  onClose,
}: {
  shown: boolean;
  place: Place;
  state: PrayerState;
  now: Date;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet shown={shown} title={t('prayer.otherDays')} onClose={onClose}>
      {shown && <Day place={place} state={state} now={now} />}
    </Sheet>
  );
}

/** Lives only while the sheet is open, so it always begins with tomorrow. */
function Day({ place, state, now }: { place: Place; state: PrayerState; now: Date }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const [ahead, setAhead] = useState(1);
  const day = noonAfter(now, ahead);
  const hijri = hijriOf(day);

  const arrow = (by: -1 | 1) => {
    const off = by < 0 ? ahead === 0 : ahead === AHEAD;
    return (
      <Tap
        onPress={() => setAhead((value) => value + by)}
        disabled={off}
        haptic="select"
        accessibilityRole="button"
        accessibilityLabel={t(by < 0 ? 'prayer.dayBefore' : 'prayer.dayAfter')}
        accessibilityState={{ disabled: off }}
        radius={28}
        style={[styles.arrow, { backgroundColor: colors.surface }, off && styles.off]}
      >
        <Feather
          name={by < 0 ? 'chevron-left' : 'chevron-right'}
          size={28}
          color={colors.textPrimary}
        />
      </Tap>
    );
  };

  return (
    <>
      <View style={styles.head}>
        {arrow(-1)}
        <View style={styles.date} accessible accessibilityLiveRegion="polite">
          <Text
            style={[type.heading, styles.center, { color: colors.textPrimary }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.3}
          >
            {dayLabel(day, language)}
          </Text>
          <Text
            style={[type.body, styles.center, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={1.3}
          >
            {ahead === 0
              ? t('home.today')
              : ahead === 1
                ? t('prayer.tomorrow')
                : weekday(day, language)}
          </Text>
        </View>
        {arrow(1)}
      </View>
      <View style={styles.rows}>
        <PrayerRows times={dayTimes(place, day, state.settings)} now={ahead === 0 ? now : null} />
      </View>
      {hijri && (
        <Text style={[type.small, styles.hijri, { color: colors.textSecondary }]}>
          {t('prayer.hijri', { date: `${hijriLabel(hijri, language)} ${hijri.year}` })}
        </Text>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  arrow: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: 0.35 },
  date: { flex: 1, paddingHorizontal: spacing.sm },
  center: { textAlign: 'center' },
  // The rows carry their own margin: names stand in line with the title.
  rows: { marginHorizontal: -14 },
  hijri: { marginTop: spacing.sm },
});
