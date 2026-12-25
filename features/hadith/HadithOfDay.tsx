import { StyleSheet, Text, View } from 'react-native';

import { useTranslation } from '../../locales';
import { spacing, type, useColors } from '../../theme';
import { DailyHadithCard } from './DailyHadithCard';

/** The hadith of the day at the foot of Today: its own words, to be read right there. */
export function HadithOfDay({
  onOpen,
  onStudy,
}: {
  onOpen: (collection: 'bukhari', book: number, number: number) => void;
  onStudy: (id: string) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <View>
      <Text style={[type.heading, styles.title, { color: colors.textPrimary }]}>
        {t('home.hadithOfDay')}
      </Text>
      <DailyHadithCard alone onOpen={onOpen} onStudy={onStudy} />
    </View>
  );
}

const styles = StyleSheet.create({ title: { marginBottom: spacing.sm } });
