import Feather from '@expo/vector-icons/Feather';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { ARABIC_FONT, spacing, useColors } from '../../theme';
import { ALL_DHIKR, type DhikrEntry } from './dhikrList';

/** The list of known dhikr and the prophets' supplications, as a sheet from the bottom. */
export function DhikrPicker({
  visible,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selected: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const phrases = ALL_DHIKR.filter((entry) => entry.kind === 'tasbih');
  const prophets = ALL_DHIKR.filter((entry) => entry.kind === 'prophet');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={t('common.back')} />
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.background, paddingBottom: insets.bottom + spacing.md },
        ]}
      >
        <View style={[styles.grabber, { backgroundColor: colors.divider }]} />
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.section, { color: colors.textSecondary }]}>
            {t('dhikr.listTitle')}
          </Text>
          {phrases.map((entry) => (
            <Row key={entry.key} entry={entry} active={entry.key === selected} onPress={onSelect} />
          ))}
          <Text style={[styles.section, styles.sectionGap, { color: colors.textSecondary }]}>
            {t('dhikr.prophets')}
          </Text>
          {prophets.map((entry) => (
            <Row key={entry.key} entry={entry} active={entry.key === selected} onPress={onSelect} />
          ))}
        </ScrollView>
      </View>
    </Modal>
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

  let title: string;
  let meta: string;
  let arabic = '';
  if (entry.kind === 'tasbih') {
    title = entry.dhikr.translitRu;
    meta = entry.dhikr.target ? `×${entry.dhikr.target}` : '';
    arabic = entry.dhikr.arabic.length <= 60 ? entry.dhikr.arabic : '';
  } else {
    const summary = SURAH_INDEX[entry.dua.surah - 1];
    title = language === 'en' ? entry.dua.prophetEn : entry.dua.prophetRu;
    meta = `${summary ? surahName(summary) : ''} · ${entry.dua.surah}:${entry.dua.from}${
      entry.dua.to > entry.dua.from ? `–${entry.dua.to}` : ''
    }`;
  }

  return (
    <Pressable
      onPress={() => onPress(entry.key)}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.row,
        { borderColor: colors.divider },
        pressed && { backgroundColor: colors.surface },
      ]}
    >
      <View style={styles.rowText}>
        <Text
          style={[styles.title, { color: active ? colors.accent : colors.textPrimary }]}
          numberOfLines={2}
        >
          {title}
        </Text>
        {!!meta && <Text style={[styles.meta, { color: colors.textSecondary }]}>{meta}</Text>}
      </View>
      {!!arabic && (
        <ArabicText inline style={[styles.arabic, { color: colors.textPrimary }]}>
          {arabic}
        </ArabicText>
      )}
      {active && <Feather name="check" size={18} color={colors.accent} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.25)' },
  sheet: {
    maxHeight: '78%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: spacing.sm,
  },
  grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginBottom: spacing.sm },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  section: { fontSize: 15, letterSpacing: 0.3, marginTop: spacing.sm, marginBottom: spacing.xs },
  sectionGap: { marginTop: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, rowGap: 2 },
  title: { fontSize: 17, lineHeight: 23 },
  meta: { fontSize: 15, lineHeight: 20 },
  arabic: { fontFamily: ARABIC_FONT, fontSize: 22, lineHeight: 44 },
});
