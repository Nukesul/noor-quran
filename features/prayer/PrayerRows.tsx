import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import { PRAYERS, type DayTime, type PrayerName } from '../../services/prayer/prayerTimes';
import { prayerColors, tabular, type, useTheme } from '../../theme';
import { clock } from './format';

/**
 * The day's five times, one under another, the sunrise beside Fajr it ends, in the colours of the graph above.
 * One row is lifted off the page: the chosen prayer, by itself the one of now.
 * What has passed is quieter; the ring beside the prayer of now fills as its
 * time goes. A bell on each row; a tap opens what else belongs to the prayer.
 */
export function PrayerRows({
  times,
  now,
  current,
  gone,
  next,
  lit,
  bells,
  onPress,
  onBell,
  under,
}: {
  times: Record<DayTime, Date>;
  /** Null on another day: nothing there has passed. */
  now: Date | null;
  current?: PrayerName;
  /** How much of the current prayer's time has gone, 0–1. */
  gone: number;
  /** The next one, when it is still today. */
  next?: PrayerName;
  lit: PrayerName;
  /** Which prayers are announced; absent where there are no reminders (the web). */
  bells?: Partial<Record<PrayerName, boolean>>;
  onPress: (name: PrayerName) => void;
  onBell: (name: PrayerName) => void;
  /** What stands open under a row. */
  under: (name: PrayerName) => ReactNode;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const tint = prayerColors(isDark);
  // All the times are seen at once, on a small phone too.
  const minHeight = useWindowDimensions().height < 800 ? 42 : 50;
  return (
    <View>
      {PRAYERS.map((name) => {
        const at = clock(times[name]);
        const isNow = name === current;
        const passed = !!now && !isNow && times[name].getTime() <= now.getTime();
        const ink = passed ? colors.textSecondary : colors.textPrimary;
        const tag = isNow
          ? t('prayer.nowShort')
          : name === next
            ? t('prayer.nextWord').toLowerCase()
            : null;
        const open = under(name);
        const belled = !!bells?.[name];
        return (
          <View
            key={name}
            // Always filled: Android loses the round corners of a fill that comes later.
            style={[
              styles.sheet,
              { backgroundColor: name === lit ? colors.raised : colors.background },
            ]}
          >
            <View style={styles.line}>
              <Tap
                onPress={() => onPress(name)}
                haptic="select"
                accessibilityRole="button"
                accessibilityState={{ selected: name === lit, expanded: !!open }}
                accessibilityLabel={`${t(`prayer.${name}`)}, ${at}${tag ? `, ${tag}` : ''}`}
                sink={0.99}
                radius={20}
                style={[styles.row, styles.flex, { minHeight }, !!bells && styles.beside]}
              >
                <View style={styles.mark}>
                  {isNow ? (
                    <Ring color={tint[name]} share={gone} />
                  ) : (
                    <View
                      style={[
                        styles.dot,
                        { borderColor: tint[name] },
                        passed && { backgroundColor: tint[name], opacity: 0.5 },
                      ]}
                    />
                  )}
                </View>
                <View style={[styles.flex, styles.words]}>
                  <Text
                    style={[
                      styles.name,
                      !passed && styles.medium,
                      isNow && styles.nowText,
                      { color: ink },
                    ]}
                  >
                    {t(`prayer.${name}`)}
                  </Text>
                  {tag && (
                    <Text style={[type.small, styles.strong, { color: colors.highlight }]}>
                      {tag}
                    </Text>
                  )}
                  {name === 'fajr' && (
                    <Text style={[type.small, tabular, { color: colors.textSecondary }]}>
                      {`${t('prayer.sunrise').toLowerCase()} ${clock(times.sunrise)}`}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.time,
                    !passed && styles.strong,
                    isNow && styles.nowText,
                    tabular,
                    { color: ink },
                  ]}
                  maxFontSizeMultiplier={1.4}
                >
                  {at}
                </Text>
              </Tap>
              {bells && (
                <Tap
                  onPress={() => onBell(name)}
                  haptic={false}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: belled }}
                  accessibilityLabel={t('prayer.bellA11y', { name: t(`prayer.${name}`) })}
                  sink={0.85}
                  radius={24}
                  style={styles.bell}
                >
                  <Feather
                    name={belled ? 'bell' : 'bell-off'}
                    size={20}
                    color={belled ? colors.accent : colors.textSecondary}
                  />
                </Tap>
              )}
            </View>
            {open}
          </View>
        );
      })}
    </View>
  );
}

/** A small clock of this prayer's own time. */
function Ring({ color, share }: { color: string; share: number }) {
  const length = 2 * Math.PI * 7;
  return (
    <Svg width={20} height={20}>
      <Circle
        cx={10}
        cy={10}
        r={7}
        fill="none"
        stroke={color}
        strokeOpacity={0.3}
        strokeWidth={5}
      />
      <Circle
        cx={10}
        cy={10}
        r={7}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeDasharray={[length * share, length]}
        transform="rotate(-90 10 10)"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  sheet: { borderRadius: 20 },
  line: { flexDirection: 'row', alignItems: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 14,
    paddingHorizontal: 14,
  },
  beside: { paddingRight: 0 },
  mark: { width: 14, alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3 },
  flex: { flex: 1 },
  words: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 10 },
  name: { fontSize: 18, lineHeight: 26 },
  medium: { fontWeight: '500' },
  nowText: { fontWeight: '700' },
  time: { fontSize: 18, lineHeight: 26 },
  strong: { fontWeight: '600' },
  bell: { width: 48, height: 42, marginRight: 6, alignItems: 'center', justifyContent: 'center' },
});
