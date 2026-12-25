import Feather from '@expo/vector-icons/Feather';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useState, type ComponentProps } from 'react';
import { Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Tap } from '../../../components/motion';
import { Sheet } from '../../../components/Sheet';
import { SURAH_INDEX } from '../../../constants/surahIndex';
import { useBookmarks } from '../../../hooks/BookmarksProvider';
import { useTranslation } from '../../../locales';
import { spacing, useColors } from '../../../theme';
import type { Verse } from '../../../types/quran';
import { verseShareText } from './verseText';
import { haptic } from './VerseToolbar';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

/** How long "Copied" is seen before the card goes away. */
const COPIED_MS = 700;

interface VerseMenuProps {
  verse: Verse;
  onPlay: (ayah: number) => void;
  onRepeat: (ayah: number) => void;
  onMemorize: (ayah: number) => void;
  onClose: () => void;
}

/** Everything that can be done with one ayah, on a card at the foot of the screen. */
export function VerseMenu({ verse, onPlay, onRepeat, onMemorize, onClose }: VerseMenuProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const { width, height } = useWindowDimensions();
  const { isBookmarked, toggle } = useBookmarks();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(onClose, COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied, onClose]);

  // Sideways the screen is low: two columns, and nothing has to be scrolled.
  const isWide = width > height;
  const ayah = verse.numberInSurah;
  const saved = isBookmarked(verse.surahNumber, ayah);
  const surah = SURAH_INDEX[verse.surahNumber - 1];

  const items: { key: string; icon: FeatherIconName; label: string; run: () => void }[] = [
    { key: 'play', icon: 'play', label: t('reader.toolbar.play'), run: () => onPlay(ayah) },
    { key: 'repeat', icon: 'repeat', label: t('reader.menu.repeat'), run: () => onRepeat(ayah) },
    {
      key: 'memorize',
      icon: 'target',
      label: t('reader.toolbar.memorize'),
      run: () => onMemorize(ayah),
    },
    {
      key: 'bookmark',
      icon: 'bookmark',
      label: saved ? t('reader.menu.unsave') : t('reader.menu.save'),
      run: () => toggle(verse.surahNumber, ayah),
    },
    {
      key: 'copy',
      icon: copied ? 'check' : 'copy',
      label: copied ? t('reader.copied') : t('reader.toolbar.copy'),
      run: () => {
        void Clipboard.setStringAsync(verseShareText(verse, surahName))
          .then(() => setCopied(true))
          .catch(() => undefined);
      },
    },
    {
      key: 'share',
      icon: 'share-2',
      label: t('reader.toolbar.share'),
      run: () => {
        void Share.share({ message: verseShareText(verse, surahName) }).catch(() => undefined);
      },
    },
  ];

  return (
    <Sheet
      shown
      title={`${surah ? `${surahName(surah)} · ` : ''}${verse.surahNumber}:${ayah}`}
      onClose={onClose}
    >
      <View style={isWide && styles.wide}>
        {items.map((item) => (
          <Tap
            key={item.key}
            onPress={() => {
              haptic();
              item.run();
              // Copying closes by itself, once "Copied" has been seen.
              if (item.key !== 'copy') onClose();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.item,
              isWide && styles.half,
              pressed && { backgroundColor: colors.verseSelected },
            ]}
          >
            <Feather
              name={item.icon}
              size={22}
              color={item.key === 'bookmark' && saved ? colors.accent : colors.textPrimary}
            />
            <Text style={[styles.label, { color: colors.textPrimary }]}>{item.label}</Text>
          </Tap>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wide: { flexDirection: 'row', flexWrap: 'wrap' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 56,
    borderRadius: 14,
  },
  half: { width: '50%' },
  label: { flex: 1, fontSize: 18, lineHeight: 25 },
});
