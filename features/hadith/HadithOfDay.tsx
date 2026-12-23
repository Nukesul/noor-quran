import Feather from '@expo/vector-icons/Feather';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Rise, Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import { spacing, type, useColors, useTheme } from '../../theme';
import { DailyHadithCard } from './DailyHadithCard';

interface HadithLinks {
  onOpen: (collection: 'bukhari', book: number, number: number) => void;
  onStudy: (id: string) => void;
}

/** The hadith of the day on a card over Home; a tap beside it puts it away. */
export function HadithSheet({
  shown,
  onClose,
  onOpen,
  onStudy,
}: HadithLinks & { shown: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={shown}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        style={styles.shade}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('hifz.close')}
      />
      <Rise
        distance={-10}
        style={[styles.card, { top: insets.top + 118, backgroundColor: colors.raised }]}
      >
        <View style={styles.head}>
          <Text style={[type.small, { color: colors.textSecondary }]}>{t('home.hadithOfDay')}</Text>
          <Tap
            onPress={onClose}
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
            onClose();
            onOpen(collection, book, number);
          }}
          onStudy={(id) => {
            onClose();
            onStudy(id);
          }}
        />
      </Rise>
    </Modal>
  );
}

/** The sun (at night the moon) with its words, on its own: for Home without a city, where there is no arch for it to walk. */
export function HadithButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('home.hadithOfDay')}
      style={styles.button}
    >
      <Text style={[type.small, styles.word, { color: colors.textPrimary }]}>
        {t('home.hadithOfDay')}
      </Text>
      <SunOrMoon moon={isDark} />
    </Tap>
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
