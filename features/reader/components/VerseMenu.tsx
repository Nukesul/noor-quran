import Feather from '@expo/vector-icons/Feather';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Animated, Easing, Modal, Share, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../../components/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SURAH_INDEX } from '../../../constants/surahIndex';
import { useBookmarks } from '../../../hooks/BookmarksProvider';
import { useTranslation } from '../../../locales';
import { screenPadding, spacing, useColors } from '../../../theme';
import type { Verse } from '../../../types/quran';
import { verseShareText } from './verseText';
import { haptic } from './VerseToolbar';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

interface VerseMenuProps {
  verse: Verse;
  onPlay: (ayah: number) => void;
  onRepeat: (ayah: number) => void;
  onMemorize: (ayah: number) => void;
  onClose: () => void;
}

/** Every action for one ayah, as a sheet from the bottom of the screen. */
export function VerseMenu({ verse, onPlay, onRepeat, onMemorize, onClose }: VerseMenuProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isBookmarked, toggle } = useBookmarks();
  const [copied, setCopied] = useState(false);

  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(slide, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [slide]);

  const close = () => {
    Animated.timing(slide, {
      toValue: 0,
      duration: 160,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(onClose);
  };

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
    <Modal transparent visible animationType="none" onRequestClose={close} statusBarTranslucent>
      <Animated.View style={[styles.scrim, { opacity: slide }]}>
        <Tap
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel={t('reader.close')}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.background,
            paddingBottom: insets.bottom + spacing.md,
            transform: [
              { translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [360, 0] }) },
            ],
          },
        ]}
      >
        <View style={[styles.grabber, { backgroundColor: colors.divider }]} />
        <Text style={[styles.title, { color: colors.textSecondary }]}>
          {surah ? surahName(surah) : ''} · {t('reader.audio.ayahShort', { ayah })}
        </Text>

        {items.map((item) => (
          <Tap
            key={item.key}
            onPress={() => {
              haptic();
              item.run();
              // Copy stays open a moment so "Copied" is seen; the rest close.
              if (item.key === 'copy') setTimeout(close, 600);
              else close();
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.item,
              pressed && { backgroundColor: colors.verseSelected },
            ]}
          >
            <Feather
              name={item.icon}
              size={20}
              color={item.key === 'bookmark' && saved ? colors.accent : colors.textPrimary}
            />
            <Text style={[styles.itemText, { color: colors.textPrimary }]}>{item.label}</Text>
          </Tap>
        ))}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: screenPadding - spacing.sm,
    paddingTop: spacing.sm,
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 15,
    lineHeight: 21,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.xs,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 52,
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
  },
  itemText: {
    fontSize: 17,
    lineHeight: 22,
  },
});
