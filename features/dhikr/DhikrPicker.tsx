import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';
import { Sheet } from '../../components/Sheet';
import { meaningOf, readingOf } from '../../constants/spokenWords';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { ARABIC_FONT, spacing, type, useColors } from '../../theme';
import { ALL_DHIKR, prophetName, type DhikrEntry } from './dhikrList';

const PHRASES = ALL_DHIKR.filter((entry) => entry.kind === 'tasbih');
const PROPHETS = ALL_DHIKR.filter((entry) => entry.kind === 'prophet');

/** What can be counted: the known phrases with their meaning, then the prophets' supplications. */
export function DhikrPicker({
  shown,
  selected,
  onSelect,
  onClose,
}: {
  shown: boolean;
  selected: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const row = (entry: DhikrEntry) => (
    <Row key={entry.key} entry={entry} active={entry.key === selected} onPress={onSelect} />
  );
  return (
    <Sheet shown={shown} title={t('dhikr.choose')} onClose={onClose}>
      {PHRASES.map(row)}
      <Text style={[type.small, styles.section, { color: colors.textSecondary }]}>
        {t('dhikr.prophets')}
      </Text>
      {PROPHETS.map(row)}
    </Sheet>
  );
}

function Row({
  entry,
  active,
  onPress,
}: {
  entry: DhikrEntry;
  active: boolean;
  onPress: (key: string) => void;
}) {
  const { language, surahName } = useTranslation();
  const colors = useColors();
  const phrase = entry.kind === 'tasbih' ? entry.dhikr : null;
  const [title, sub] =
    entry.kind === 'tasbih'
      ? [readingOf(entry.dhikr, language), meaningOf(entry.dhikr, language)]
      : [
          prophetName(entry, language),
          `${surahName(SURAH_INDEX[entry.dua.surah - 1])}, ${entry.dua.surah}:${entry.dua.from}`,
        ];

  return (
    <Tap
      onPress={() => onPress(entry.key)}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      radius={18}
      sink={0.985}
      style={[styles.row, active && { backgroundColor: colors.accentSoft }]}
    >
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={[type.small, { color: colors.textSecondary }]} numberOfLines={2}>
          {phrase?.target ? `${phrase.target}×  ` : ''}
          {sub}
        </Text>
      </View>
      {phrase && phrase.arabic.length <= 40 && (
        <ArabicText inline style={[styles.arabic, { color: colors.textPrimary }]}>
          {phrase.arabic}
        </ArabicText>
      )}
      {active && <Feather name="check" size={22} color={colors.accent} />}
    </Tap>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: spacing.lg, marginBottom: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 68,
    borderRadius: 18,
    paddingVertical: spacing.sm,
    marginHorizontal: -12,
    paddingHorizontal: 12,
  },
  text: { flex: 1, rowGap: 2 },
  title: { fontSize: 18, lineHeight: 25, fontWeight: '500' },
  arabic: { fontFamily: ARABIC_FONT, fontSize: 21, lineHeight: 42 },
});
