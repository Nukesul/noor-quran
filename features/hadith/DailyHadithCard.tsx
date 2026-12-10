import { useEffect, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AnnotatedText } from '../../components/AnnotatedText';
import { dailyHadithFor } from '../../constants/dailyHadiths';
import { HADITH_COLLECTIONS } from '../../constants/hadithCollections';
import { useTranslation } from '../../locales';
import { loadHadith } from '../../services/hadith/hadithService';
import { dayNumber } from '../../services/hifz/schedule';
import { hadithStudyId } from '../../services/study/queue';
import { isShortHadith } from '../../services/study/shortHadith';
import { splitNarration } from '../../services/text/presentation';
import { pressedOpacity, spacing, useColors } from '../../theme';

/**
 * One short saying from Sahih al-Bukhari a day, the same one the reminder sends.
 * Hidden until it loads, and hidden if it cannot: Home never shows a broken card.
 */
export function DailyHadithCard({
  onOpen,
  onStudy,
}: {
  onOpen: (collection: 'bukhari', book: number, number: number) => void;
  /** Learn it, when it is short enough. */
  onStudy?: (id: string) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const ref = dailyHadithFor(dayNumber(new Date()));
  const [text, setText] = useState<string | null>(null);
  const [short, setShort] = useState(false);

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
          setShort(isShortHadith(hadith.arabic));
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
        { backgroundColor: colors.surface },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>{t('home.hadithOfDay')}</Text>
      <AnnotatedText style={[styles.hadith, { color: colors.textPrimary }]}>{text}</AnnotatedText>
      <View style={styles.foot}>
        <Text style={[styles.source, { color: colors.textSecondary }]}>{source}</Text>
        {short && onStudy && (
          <Pressable
            onPress={() => onStudy(hadithStudyId('bukhari', ref.book, ref.number))}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [styles.learn, pressed && { opacity: 0.5 }]}
          >
            <Feather name="target" size={14} color={colors.accent} />
            <Text style={[styles.learnText, { color: colors.accent }]}>{t('study.learn')}</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: spacing.lg, marginTop: spacing.md, marginBottom: spacing.md },
  pressed: { opacity: pressedOpacity + 0.4 },
  label: { fontSize: 13, letterSpacing: 0.3, marginBottom: spacing.sm },
  hadith: { fontSize: 18, lineHeight: 28 },
  source: { fontSize: 13, lineHeight: 18, flex: 1 },
  foot: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  learn: { flexDirection: 'row', alignItems: 'center', columnGap: 5, minHeight: 32 },
  learnText: { fontSize: 14, fontWeight: '600' },
});
