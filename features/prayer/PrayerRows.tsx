import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import { PRAYERS, type DayTime, type PrayerName } from '../../services/prayer/prayerTimes';
import { tabular, type, useColors } from '../../theme';
import { clock } from './format';

/**
 * The day's five prayers as a timetable: the name on the left, the hour on the
 * right, both large, one under another, so a time is found by running a finger
 * down the column. One row is lifted: the prayer of now, or the next one. What
 * has passed is quieter. A bell stands only by those that are announced: five
 * crossed-out ones said nothing and drew the eye. Sunrise is between them,
 * small: there Fajr ends.
 */
export function PrayerRows({
  times,
  now,
  lit,
  tag,
  bells,
  onPress,
}: {
  times: Record<DayTime, Date>;
  /** Null on another day: nothing there has passed. */
  now: Date | null;
  lit?: PrayerName;
  /** The word beside the lit one: "now" or "next". */
  tag?: string;
  /** Which prayers are announced. */
  bells?: Partial<Record<PrayerName, boolean>>;
  /** Opens the one prayer; absent where there is nothing more to it. */
  onPress?: (name: PrayerName) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  // All five are seen at once on a small phone too.
  const { height } = useWindowDimensions();
  const minHeight = height < 700 ? 46 : height < 800 ? 50 : 54;

  const row = (name: PrayerName) => {
    const at = clock(times[name]);
    const on = name === lit;
    const passed = !!now && !on && times[name].getTime() <= now.getTime();
    const color = passed ? colors.textSecondary : colors.textPrimary;
    const belled = !!bells?.[name];
    const words = [t(`prayer.${name}`), at, on && tag, belled && t('prayer.remind')];
    const inside = (
      <>
        <Text
          style={[styles.name, { color }, !passed && styles.medium, on && styles.strong]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          maxFontSizeMultiplier={1.5}
        >
          {t(`prayer.${name}`)}
        </Text>
        {on && tag && (
          <Text
            style={[type.small, styles.strong, { color: colors.accent }]}
            maxFontSizeMultiplier={1.4}
          >
            {tag}
          </Text>
        )}
        {belled && <Feather name="bell" size={18} color={colors.accent} />}
        <View style={styles.flex} />
        <Text
          style={[styles.time, tabular, { color }, on && styles.strong]}
          maxFontSizeMultiplier={1.5}
        >
          {at}
        </Text>
        {onPress && (
          <Feather
            name="chevron-right"
            size={22}
            color={colors.textSecondary}
            style={styles.arrow}
          />
        )}
      </>
    );
    // Always filled: Android loses the round corners of a fill that comes later.
    const look = [
      styles.row,
      { minHeight, backgroundColor: on ? colors.accentSoft : colors.background },
    ];
    return onPress ? (
      <Tap
        key={name}
        onPress={() => onPress(name)}
        haptic="select"
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={words.filter(Boolean).join(', ')}
        glow={colors.accentSoft}
        sink={0.985}
        radius={18}
        style={look}
      >
        {inside}
      </Tap>
    ) : (
      <View key={name} style={look} accessible>
        {inside}
      </View>
    );
  };

  return (
    <View>
      {row(PRAYERS[0])}
      <View style={styles.sun} accessible>
        <Text style={[styles.sunText, { color: colors.textSecondary }]} maxFontSizeMultiplier={1.4}>
          {t('prayer.sunrise')}
        </Text>
        <Feather name="sunrise" size={17} color={colors.textSecondary} />
        <View style={styles.flex} />
        <Text
          style={[styles.sunText, tabular, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={1.4}
        >
          {clock(times.sunrise)}
        </Text>
        {onPress && <View style={styles.noArrow} />}
      </View>
      {PRAYERS.slice(1).map(row)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  flex: { flex: 1 },
  name: { fontSize: 21, lineHeight: 28, flexShrink: 1 },
  time: { fontSize: 24, lineHeight: 30, fontWeight: '500' },
  medium: { fontWeight: '500' },
  strong: { fontWeight: '700' },
  // The arrow stands at the very edge, so the hours keep their place in the column.
  arrow: { marginLeft: -4, marginRight: -6, opacity: 0.7 },
  sun: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
    minHeight: 30,
    paddingHorizontal: 14,
  },
  sunText: { fontSize: 16, lineHeight: 22 },
  noArrow: { width: 16 },
});
