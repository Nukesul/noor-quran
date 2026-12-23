import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Rise, Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import { spacing, type, useTheme } from '../../theme';
import { DailyHadithCard } from './DailyHadithCard';

/**
 * The hadith of the day waits behind the sun — behind the moon at night — so
 * Home stays with the prayer times. The words beside it say what is there: a
 * bare sun would not tell anyone to press it.
 */
export function HadithOfDay({
  onOpen,
  onStudy,
}: {
  onOpen: (collection: 'bukhari', book: number, number: number) => void;
  onStudy: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState(false);
  const close = () => setShown(false);
  return (
    <>
      <Tap
        onPress={() => setShown(true)}
        accessibilityRole="button"
        accessibilityLabel={t('home.hadithOfDay')}
        style={styles.button}
      >
        <Text style={[type.small, styles.word, { color: colors.textPrimary }]}>
          {t('home.hadithOfDay')}
        </Text>
        <SunOrMoon moon={isDark} />
      </Tap>
      <Modal
        visible={shown}
        transparent
        animationType="fade"
        onRequestClose={close}
        statusBarTranslucent
      >
        <Pressable
          style={styles.shade}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={t('hifz.close')}
        />
        <Rise
          distance={-10}
          style={[styles.card, { top: insets.top + 118, backgroundColor: colors.raised }]}
        >
          <View style={styles.head}>
            <Text style={[type.small, { color: colors.textSecondary }]}>
              {t('home.hadithOfDay')}
            </Text>
            <Tap
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel={t('hifz.close')}
              style={styles.close}
            >
              <Feather name="x" size={24} color={colors.textPrimary} />
            </Tap>
          </View>
          <DailyHadithCard
            alone
            onOpen={(collection, book, number) => {
              close();
              onOpen(collection, book, number);
            }}
            onStudy={(id) => {
              close();
              onStudy(id);
            }}
          />
        </Rise>
      </Modal>
    </>
  );
}

/** One still drawing: a disc with its own soft light, off to the side of every word. */
function SunOrMoon({ moon }: { moon: boolean }) {
  return (
    <Svg width={48} height={48} viewBox="0 0 48 48">
      {moon ? (
        <Path d="M36 25.5A12.5 12.5 0 1 1 22.5 12 9.7 9.7 0 0 0 36 25.5z" fill="#F1E3BD" />
      ) : (
        <>
          <Defs>
            <RadialGradient id="sun" cx="50%" cy="50%" r="50%">
              <Stop offset="0.5" stopColor="#F6C94C" stopOpacity={0.5} />
              <Stop offset="1" stopColor="#F6C94C" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={24} cy={24} r={24} fill="url(#sun)" />
          <Circle cx={24} cy={24} r={14} fill="#F3BE3C" />
        </>
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', columnGap: 4, minHeight: 48 },
  word: { fontWeight: '600' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20,17,12,0.5)' },
  card: {
    position: 'absolute',
    left: 14,
    right: 14,
    borderRadius: 24,
    paddingLeft: 22,
    paddingRight: 22,
    paddingBottom: spacing.sm,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  close: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -12,
  },
});
