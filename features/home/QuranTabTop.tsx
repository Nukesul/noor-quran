import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { ReadingPosition } from '../../services/quran/readingProgress';
import { SERIF_FONT, spacing, type, useColors } from '../../theme';

/**
 * The head of the Quran tab. One thing stands out: where reading stopped, which
 * is what most people open this tab for. The bookmarks wait beside the title.
 */
export function QuranTabTop({
  position,
  onContinue,
  onOpenBookmarks,
}: {
  position: ReadingPosition;
  onContinue: () => void;
  onOpenBookmarks: () => void;
}) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const surah = SURAH_INDEX[position.surahNumber - 1] ?? SURAH_INDEX[0];
  const begun = position.surahNumber > 1 || position.ayahNumber > 1;

  return (
    <View style={styles.top}>
      <View style={styles.head}>
        <Text
          style={[styles.title, { color: colors.textPrimary }]}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
        >
          {t('tabs.quran')}
        </Text>
        <Tap onPress={onOpenBookmarks} accessibilityRole="button" radius={24} style={styles.marks}>
          <Feather name="bookmark" size={20} color={colors.accent} />
          <Text style={[type.body, styles.strong, { color: colors.accent }]}>
            {t('bookmarks.title')}
          </Text>
        </Tap>
      </View>
      <Tap
        onPress={onContinue}
        accessibilityRole="button"
        radius={24}
        sink={0.985}
        style={[styles.card, { backgroundColor: colors.accentSoft }]}
      >
        <View style={styles.words}>
          <Text style={[type.small, { color: colors.textSecondary }]}>
            {t(begun ? 'quran.continue' : 'quran.begin')}
          </Text>
          <Text style={[styles.surah, { color: colors.textPrimary }]} numberOfLines={1}>
            {surahName(surah)}
          </Text>
          <Text style={[type.body, { color: colors.textPrimary }]}>
            {t('home.positionMeta', { surah: surah.number, ayah: position.ayahNumber })}
          </Text>
        </View>
        <View style={[styles.go, { backgroundColor: colors.accent }]}>
          <Feather name="arrow-right" size={24} color={colors.onAccent} />
        </View>
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { rowGap: spacing.md, marginBottom: spacing.lg },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: 12 },
  title: { flex: 1, fontFamily: SERIF_FONT, fontSize: 32, lineHeight: 42 },
  marks: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
    minHeight: 48,
    paddingLeft: 12,
  },
  strong: { fontWeight: '600' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 14,
    borderRadius: 24,
    paddingVertical: 18,
    paddingLeft: 20,
    paddingRight: 16,
  },
  words: { flex: 1, rowGap: 2 },
  surah: { fontFamily: SERIF_FONT, fontSize: 25, lineHeight: 33 },
  go: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
