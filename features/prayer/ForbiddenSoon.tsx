import { StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '../../locales';
import {
  forbiddenWindows,
  type Place,
  type PrayerSettings,
} from '../../services/prayer/prayerTimes';
import { tabular, type, useColors } from '../../theme';
import { clock } from './format';

/** A time not to pray is named only when it is here or close. */
const WARN_MS = 60 * 60_000;

/** One line with a red dot: prayer is not allowed now, or soon will not be. */
export function ForbiddenSoon({
  place,
  settings,
  now,
  centered,
}: {
  place: Place;
  settings: PrayerSettings;
  now: Date;
  /** Under the ring, not under a line of text. */
  centered?: boolean;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const span = forbiddenWindows(place, now, settings).find(
    (item) => item.end.getTime() > now.getTime() && item.start.getTime() - now.getTime() <= WARN_MS,
  );
  if (!span) return null;
  const hours = `${clock(span.start)}–${clock(span.end)}`;
  return (
    <View style={[styles.row, centered && styles.centered]}>
      <View style={[styles.dot, { backgroundColor: colors.danger }]} />
      <Text style={[type.small, tabular, styles.text, { color: colors.textPrimary }]}>
        {span.start.getTime() <= now.getTime()
          ? `${t(`sky.forbidden.${span.kind}`)} · ${hours}`
          : t('prayer.forbiddenNext', {
              span: hours,
              name: t(`prayer.forbiddenName.${span.kind}`),
            })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', columnGap: 8, marginTop: 10 },
  centered: { justifyContent: 'center', marginTop: 0 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { flexShrink: 1 },
});
