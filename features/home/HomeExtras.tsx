import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AnnotatedText } from '../../components/AnnotatedText';
import { ADHKAR_CATEGORIES, categoryForHour } from '../../constants/adhkar';
import { dailyHadithFor } from '../../constants/dailyHadiths';
import { HADITH_COLLECTIONS } from '../../constants/hadithCollections';
import { useTranslation, type TranslationKey } from '../../locales';
import { countKey, loadAdhkarDay } from '../../services/adhkar/adhkarProgress';
import { loadHadith } from '../../services/hadith/hadithService';
import { dayNumber } from '../../services/hifz/schedule';
import { splitNarration } from '../../services/text/presentation';
import { iconSize, pressedOpacity, spacing, typography, useColors } from '../../theme';

const CATEGORY_LABEL: Record<string, TranslationKey> = {
  morning: 'adhkar.cat.morning',
  evening: 'adhkar.cat.evening',
  sleep: 'adhkar.cat.sleep',
  day: 'adhkar.cat.day',
};

/** The adhkar for this hour of the day, and how many are done today. */
export function AdhkarCard({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const today = dayNumber(new Date());
  const categoryId = categoryForHour(new Date().getHours());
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
      accessibilityLabel={t('home.adhkar')}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.verseSelected },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
          <Feather name={complete ? 'check' : category.icon} size={20} color={colors.accent} />
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t('home.adhkar')}</Text>
          <Text
            style={[
              styles.meta,
              { color: complete ? colors.accent : colors.textSecondary },
              complete && styles.emphasis,
            ]}
          >
            {t('home.adhkarMeta', {
              category: t(CATEGORY_LABEL[category.id] ?? 'adhkar.cat.day'),
              done,
              total,
            })}
          </Text>
        </View>
        <Feather name="chevron-right" size={iconSize.navigation} color={colors.textSecondary} />
      </View>
    </Pressable>
  );
}

/**
 * One short saying from Sahih al-Bukhari a day, the same one the reminder sends.
 * Hidden until it loads, and hidden if it cannot: Home never shows a broken card.
 */
export function DailyHadithCard({
  onOpen,
}: {
  onOpen: (collection: 'bukhari', book: number, number: number) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const ref = dailyHadithFor(dayNumber(new Date()));
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    loadHadith(
      'bukhari',
      ref.book,
      ref.number,
      language === 'en' ? 'eng' : 'rus',
      controller.signal,
    )
      .then((hadith) => {
        if (!controller.signal.aborted && hadith) {
          setText(splitNarration(hadith.translation).body);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [ref.book, ref.number, language]);

  if (!text) return null;
  const collection = HADITH_COLLECTIONS.find((item) => item.id === 'bukhari');
  const source = `${language === 'en' ? collection?.nameEn : collection?.nameRu}, № ${ref.number}`;

  return (
    <Pressable
      onPress={() => onOpen('bukhari', ref.book, ref.number)}
      android_ripple={null}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        { borderColor: colors.divider, borderWidth: StyleSheet.hairlineWidth },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>{t('home.hadithOfDay')}</Text>
      <AnnotatedText style={[styles.hadith, { color: colors.textPrimary }]}>{text}</AnnotatedText>
      <Text style={[styles.source, { color: colors.textSecondary }]}>{source}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: spacing.lg, marginBottom: spacing.md },
  pressed: { opacity: pressedOpacity + 0.4 },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  meta: { fontSize: 15, lineHeight: 21 },
  emphasis: { fontWeight: '600' },
  label: { ...typography.surahLabel, marginBottom: spacing.sm },
  hadith: { fontSize: 17, lineHeight: 26 },
  source: { fontSize: 13, lineHeight: 18, marginTop: spacing.sm },
});
