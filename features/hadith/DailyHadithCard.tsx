import { useEffect, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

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
    <Tap
      onPress={() => onOpen('bukhari', ref.book, ref.number)}
      android_ripple={null}
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>{t('home.hadithOfDay')}</Text>
      <AnnotatedText style={[styles.hadith, { color: colors.textPrimary }]}>{text}</AnnotatedText>
      {/* There is no Kyrgyz translation of the collections yet: say so, not leave a guess. */}
      {language === 'ky' && (
        <Text style={[styles.note, { color: colors.textSecondary }]}>{t('adhkar.inRussian')}</Text>
      )}
      <View style={styles.foot}>
        <Text style={[styles.source, { color: colors.textSecondary }]}>{source}</Text>
        {short && onStudy && (
          <Tap
            onPress={() => onStudy(hadithStudyId('bukhari', ref.book, ref.number))}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [styles.learn, pressed && { opacity: 0.5 }]}
          >
            <Feather name="target" size={14} color={colors.accent} />
            <Text style={[styles.learnText, { color: colors.accent }]}>{t('study.learn')}</Text>
          </Tap>
        )}
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.md, marginBottom: spacing.lg },
  pressed: { opacity: pressedOpacity + 0.4 },
  label: { fontSize: 15, letterSpacing: 0.3, marginBottom: spacing.sm },
  hadith: { fontSize: 17, lineHeight: 26 },
  source: { fontSize: 15, lineHeight: 20, flex: 1 },
  note: { fontSize: 15, lineHeight: 20, marginTop: spacing.xs },
  foot: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  learn: { flexDirection: 'row', alignItems: 'center', columnGap: 5, minHeight: 32 },
  learnText: { fontSize: 15, fontWeight: '600' },
});
