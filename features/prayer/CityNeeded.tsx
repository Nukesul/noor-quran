import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { useRescheduleReminders } from '../../hooks/useReminders';
import { useTranslation } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState } from '../../services/prayer/prayerStore';
import { spacing, type, useColors } from '../../theme';

/** Without a city: one tap to find it, or choose it by hand. */
export function CityNeeded({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const reschedule = useRescheduleReminders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const find = async () => {
    setBusy(true);
    setError(null);
    const result = await locate();
    setBusy(false);
    if ('place' in result) {
      updatePrayerState((value) => ({ ...value, place: result.place }));
      reschedule();
    } else setError(result.error === 'denied' ? t('prayer.denied') : t('prayer.unavailable'));
  };

  return (
    <View style={styles.city}>
      <Text style={[type.title, { color: colors.textPrimary }]}>{t('prayer.title')}</Text>
      <Text style={[type.body, { color: colors.textSecondary }]}>
        {error ?? t('prayer.needCity')}
      </Text>
      <View style={styles.findRow}>
        <Tap
          onPress={find}
          accessibilityRole="button"
          radius={26}
          style={[styles.find, { backgroundColor: colors.accent }]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <>
              <Feather name="map-pin" size={18} color={colors.onAccent} />
              <Text style={[type.body, styles.strong, { color: colors.onAccent }]}>
                {t('prayer.locate')}
              </Text>
            </>
          )}
        </Tap>
        <Tap onPress={onOpen} accessibilityRole="button" radius={20} hitSlop={12}>
          <Text style={[type.body, styles.strong, { color: colors.accent }]}>
            {t('prayer.chooseCity')}
          </Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: '600' },
  city: { rowGap: spacing.md, marginTop: spacing.lg },
  findRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.lg },
  find: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: 26,
  },
});
