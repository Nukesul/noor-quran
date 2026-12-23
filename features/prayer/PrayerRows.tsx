import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import {
  DAY_TIMES,
  type DayMoment,
  type DayTime,
  type PrayerName,
} from '../../services/prayer/prayerTimes';
import { prayerColors, tabular, type, useTheme } from '../../theme';
import { clock } from './format';

/**
 * The day's six times, one under another. Exactly one row is lifted off the
 * page: the prayer whose time it is (or, on the prayer screen, the one that was
 * tapped). The one of now is bold and says so in a word; the one
 * after it says "next". What has passed is quieter. The same rows on Today
 * and on the prayer screen, so the two can never disagree.
 */
export function PrayerRows({
  times,
  moment,
  now,
  selected,
  onPress,
  extra,
  under,
}: {
  times: Record<DayTime, Date>;
  /** Null on another day: nothing there is "now" or "next". */
  moment: DayMoment | null;
  now: Date;
  /** The row lifted off the page; by default the prayer of now. */
  selected?: PrayerName;
  onPress?: (name: PrayerName) => void;
  /** Small buttons at the end of a row (alarm, bell). */
  extra?: (name: DayTime) => ReactNode;
  /** What opens under a row. */
  under?: (name: PrayerName) => ReactNode;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const tint = prayerColors(isDark);
  return (
    <View style={styles.rows}>
      {DAY_TIMES.map((name) => {
        const at = times[name];
        if (name === 'sunrise') {
          return (
            <View key={name} style={[styles.row, styles.sunrise]}>
              <View style={styles.mark}>
                <View style={[styles.small, { backgroundColor: tint.sunrise }]} />
              </View>
              <Text style={[type.small, styles.flex, { color: colors.textSecondary }]}>
                {t('prayer.sunrise')}
              </Text>
              <Text style={[type.small, tabular, { color: colors.textSecondary }]}>
                {clock(at)}
              </Text>
              {extra?.(name)}
            </View>
          );
        }
        const current = !!moment?.isNow && moment.prayer === name;
        // After Isha the next prayer is tomorrow's Fajr: today's row must not claim it.
        const next = moment?.next.name === name && moment.next.at.getTime() === at.getTime();
        const passed = !current && at.getTime() <= now.getTime();
        const lifted = selected ? selected === name : current;
        const ink = passed ? colors.textSecondary : colors.textPrimary;
        const tag = current ? t('prayer.nowShort') : next ? t('prayer.nextTag') : null;
        return (
          <View
            key={name}
            style={[
              styles.sheet,
              lifted && { backgroundColor: colors.raised },
              lifted && !isDark && styles.lifted,
            ]}
          >
            <Tap
              onPress={onPress ? () => onPress(name) : undefined}
              disabled={!onPress}
              haptic="select"
              accessibilityRole={onPress ? 'button' : undefined}
              accessibilityLabel={`${t(`prayer.${name}`)}, ${clock(at)}${tag ? `, ${tag}` : ''}`}
              sink={0.99}
              radius={18}
              accessibilityState={selected ? { selected: lifted } : undefined}
              style={[styles.row, current && styles.current]}
            >
              <View style={styles.mark}>
                <View
                  style={[
                    styles.dot,
                    { borderColor: tint[name] },
                    (current || passed) && { backgroundColor: tint[name] },
                    passed && styles.passed,
                  ]}
                />
              </View>
              <View style={[styles.flex, styles.words]}>
                <Text style={[current ? styles.nameNow : styles.name, { color: ink }]}>
                  {t(`prayer.${name}`)}
                </Text>
                {tag && (
                  <Text style={[type.small, styles.tag, { color: colors.highlight }]}>{tag}</Text>
                )}
              </View>
              <Text
                style={[
                  current ? styles.nameNow : styles.name,
                  !passed && !current && styles.medium,
                  tabular,
                  { color: ink },
                ]}
                maxFontSizeMultiplier={1.4}
              >
                {clock(at)}
              </Text>
              {extra?.(name)}
            </Tap>
            {under?.(name)}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { marginHorizontal: -14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 14,
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  sheet: { borderRadius: 18 },
  sunrise: { minHeight: 42 },
  current: { minHeight: 64 },
  lifted: {
    elevation: 2,
    shadowColor: '#8A5A20',
    shadowOpacity: 0.09,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  mark: { width: 12, alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2.5 },
  small: { width: 6, height: 6, borderRadius: 3 },
  passed: { opacity: 0.45 },
  flex: { flex: 1 },
  words: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 10 },
  name: { fontSize: 18, lineHeight: 26 },
  nameNow: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  medium: { fontWeight: '500' },
  tag: { fontWeight: '600' },
});
