import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ADHKAR_CATEGORIES } from '../../constants/adhkar';
import { usePrayerState } from '../../services/prayer/prayerStore';
import { adhkarNow } from '../prayer/adhkarNow';
import { useTranslation, type TranslationKey } from '../../locales';
import { countKey, loadAdhkarDay } from '../../services/adhkar/adhkarProgress';
import { dayNumber } from '../../services/hifz/schedule';
import { iconSize, pressedOpacity, spacing, typography, useColors, SERIF_SEMI } from '../../theme';

const CATEGORY_LABEL: Record<string, TranslationKey> = {
  morning: 'adhkar.cat.morning',
  evening: 'adhkar.cat.evening',
  sleep: 'adhkar.cat.sleep',
  day: 'adhkar.cat.day',
};

/** One quiet line: today's adhkar for this hour, and how many are done. */
export function TodayLine({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const today = dayNumber(new Date());
  const prayer = usePrayerState();
  const categoryId = adhkarNow(prayer, new Date());
  const category = ADHKAR_CATEGORIES.find((item) => item.id === categoryId) ?? ADHKAR_CATEGORIES[0];
  const [done, setDone] = useState(0);

  useEffect(() => {
    let alive = true;
    void loadAdhkarDay(today).then((day) => {
      if (!alive) return;
      setDone(
        category.items.filter(
          (item) => (day.counts[countKey(category.id, item.id)] ?? 0) >= item.count,
        ).length,
      );
    });
    return () => {
      alive = false;
    };
  }, [today, category]);

  const total = category.items.length;
  const complete = done === total;

  return (
    <Pressable
      onPress={onOpen}
      android_ripple={null}
      accessibilityRole="button"
      accessibilityLabel={`${t('home.today')}: ${t(CATEGORY_LABEL[category.id] ?? 'adhkar.cat.day')}`}
      style={({ pressed }) => [styles.today, pressed && styles.pressed]}
    >
      <View style={[styles.icon, { backgroundColor: colors.surface }]}>
        <Feather name={complete ? 'check' : category.icon} size={18} color={colors.accent} />
      </View>
      <Text style={[styles.todayText, { color: colors.textSecondary }]} numberOfLines={2}>
        <Text style={{ color: colors.textPrimary }}>{t('home.today')}</Text>
        {'  ·  '}
        {t('home.adhkarMeta', {
          category: t(CATEGORY_LABEL[category.id] ?? 'adhkar.cat.day'),
          done,
          total,
        })}
      </Text>
      <Feather name="chevron-right" size={iconSize.navigation} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: spacing.lg, marginBottom: spacing.md },
  today: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.sm,
  },
  todayText: { flex: 1, fontSize: 16, lineHeight: 22 },
  pressed: { opacity: pressedOpacity + 0.4 },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { fontFamily: SERIF_SEMI, fontSize: 20, lineHeight: 26 },
  meta: { fontSize: 15, lineHeight: 21 },
  emphasis: { fontWeight: '600' },
  label: { ...typography.surahLabel, marginBottom: spacing.sm },
  hadith: { fontSize: 17, lineHeight: 26 },
  source: { fontSize: 13, lineHeight: 18, marginTop: spacing.sm },
});
