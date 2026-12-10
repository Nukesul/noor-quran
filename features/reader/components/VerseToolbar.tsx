import Feather from '@expo/vector-icons/Feather';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { memo, useEffect, useRef, useState, type ComponentProps } from 'react';
import { Animated, Easing, Pressable, Share, StyleSheet, Text } from 'react-native';

import { SURAH_INDEX } from '../../../constants/surahIndex';
import { useTranslation } from '../../../locales';
import { iconSize, pressedOpacity, spacing, touchTarget, useColors } from '../../../theme';
import type { Verse } from '../../../types/quran';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

export interface VerseActions {
  /** Recite from this ayah onwards. */
  onPlay: (ayah: number) => void;
  /** Open memorization at this ayah. */
  onMemorize: (ayah: number) => void;
}

interface VerseToolbarProps extends VerseActions {
  verse: Verse;
}

/**
 * What can be done with one ayah. Every button here does something: a button
 * that looks live and does nothing teaches people not to trust the rest.
 */
function VerseToolbarComponent({ verse, onPlay, onMemorize }: VerseToolbarProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const [copied, setCopied] = useState(false);

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [progress]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(timer);
  }, [copied]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [4, 0] });

  // Arabic and translation exactly as shown, with the reference people expect.
  const shareText = () => {
    const surah = SURAH_INDEX[verse.surahNumber - 1];
    const name = surah ? surahName(surah) : '';
    return `${verse.arabic}\n\n${verse.translation}\n\n— ${name} ${verse.surahNumber}:${verse.numberInSurah}`;
  };

  const actions: { key: string; icon: FeatherIconName; label: string; onPress: () => void }[] = [
    {
      key: 'play',
      icon: 'play',
      label: t('reader.toolbar.play'),
      onPress: () => onPlay(verse.numberInSurah),
    },
    {
      key: 'memorize',
      icon: 'target',
      label: t('reader.toolbar.memorize'),
      onPress: () => onMemorize(verse.numberInSurah),
    },
    {
      key: 'copy',
      icon: copied ? 'check' : 'copy',
      label: t('reader.toolbar.copy'),
      onPress: () => {
        void Clipboard.setStringAsync(shareText())
          .then(() => setCopied(true))
          .catch(() => undefined);
      },
    },
    {
      key: 'share',
      icon: 'share-2',
      label: t('reader.toolbar.share'),
      onPress: () => {
        void Share.share({ message: shareText() }).catch(() => undefined);
      },
    },
  ];

  return (
    <Animated.View style={[styles.container, { opacity: progress, transform: [{ translateY }] }]}>
      {actions.map((action) => (
        <Pressable
          key={action.key}
          onPress={() => {
            void Haptics.selectionAsync().catch(() => undefined);
            action.onPress();
          }}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
        >
          <Feather
            name={action.icon}
            size={iconSize.action}
            color={action.key === 'copy' && copied ? colors.accent : colors.textSecondary}
          />
        </Pressable>
      ))}

      {copied && (
        <Text style={[styles.copied, { color: colors.accent }]}>{t('reader.copied')}</Text>
      )}
    </Animated.View>
  );
}

export const VerseToolbar = memo(VerseToolbarComponent);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    gap: spacing.xs,
    // Pull the row back so the icons optically align with the translation text
    // instead of the touch targets doing so.
    marginLeft: -(touchTarget - iconSize.action) / 2,
  },
  action: {
    width: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: {
    opacity: pressedOpacity,
  },
  copied: {
    fontSize: 14,
    marginLeft: spacing.xs,
  },
});
