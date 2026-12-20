import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { memo, useEffect, useRef, type ComponentProps } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';

import { Tap } from '../../../components/motion';

import { useBookmarks } from '../../../hooks/BookmarksProvider';
import { useTranslation } from '../../../locales';
import { spacing, useColors } from '../../../theme';
import type { Verse } from '../../../types/quran';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

export interface VerseActions {
  /** Recite from this ayah onwards. */
  onPlay: (ayah: number) => void;
  /** Open memorization at this ayah. */
  onMemorize: (ayah: number) => void;
  /** Every action for this ayah, in a sheet. Also opened by a long press. */
  onOpenMenu: (verse: Verse) => void;
}

interface VerseToolbarProps extends VerseActions {
  verse: Verse;
}

export function haptic() {
  void Haptics.selectionAsync().catch(() => undefined);
}

/**
 * The four things done most often with an ayah, each with a word under it: an
 * icon alone left people guessing. Everything else is one tap further, under
 * "More", or a long press on the ayah.
 */
function VerseToolbarComponent({ verse, onPlay, onMemorize, onOpenMenu }: VerseToolbarProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const { isBookmarked, toggle } = useBookmarks();
  const saved = isBookmarked(verse.surahNumber, verse.numberInSurah);

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [progress]);

  const actions: {
    key: string;
    icon: FeatherIconName;
    label: string;
    active?: boolean;
    onPress: () => void;
  }[] = [
    {
      key: 'play',
      icon: 'play',
      label: t('reader.action.listen'),
      onPress: () => onPlay(verse.numberInSurah),
    },
    {
      key: 'memorize',
      icon: 'target',
      label: t('reader.action.memorize'),
      onPress: () => onMemorize(verse.numberInSurah),
    },
    {
      key: 'bookmark',
      icon: 'bookmark',
      label: saved ? t('reader.action.saved') : t('reader.action.save'),
      active: saved,
      onPress: () => toggle(verse.surahNumber, verse.numberInSurah),
    },
    {
      key: 'more',
      icon: 'more-horizontal',
      label: t('reader.action.more'),
      onPress: () => onOpenMenu(verse),
    },
  ];

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) },
          ],
        },
      ]}
    >
      {actions.map((action) => {
        const tint = action.active ? colors.accent : colors.textSecondary;
        return (
          <Tap
            key={action.key}
            onPress={() => {
              haptic();
              action.onPress();
            }}
            accessibilityRole="button"
            accessibilityState={
              action.active === undefined ? undefined : { selected: action.active }
            }
            accessibilityLabel={action.label}
            style={({ pressed }) => [
              styles.action,
              pressed && { backgroundColor: colors.verseSelected },
            ]}
          >
            <Feather name={action.icon} size={19} color={tint} />
            <Text numberOfLines={1} style={[styles.label, { color: tint }]}>
              {action.label}
            </Text>
          </Tap>
        );
      })}
    </Animated.View>
  );
}

export const VerseToolbar = memo(VerseToolbarComponent);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    marginHorizontal: -spacing.xs,
  },
  action: {
    flex: 1,
    minHeight: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: 3,
  },
  label: {
    fontSize: 13,
    lineHeight: 16,
  },
});
