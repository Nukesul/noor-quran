import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { Sheet } from '../../components/Sheet';
import { useTranslation } from '../../locales';
import {
  FORBIDDEN_MINUTES,
  type ForbiddenKind,
  type Span,
} from '../../services/prayer/prayerTimes';
import { spacing, tabular, type, useColors } from '../../theme';
import { clock, upper } from './format';

/** The three times not to pray, with their hours; why, and what of an Asr not yet prayed. */
export function ForbiddenSheet({
  shown,
  spans,
  onClose,
  onOpenHadith,
}: {
  shown: boolean;
  spans: (Span & { kind: ForbiddenKind })[];
  onClose: () => void;
  /** Sahih Muslim 1929. */
  onOpenHadith: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <Sheet shown={shown} title={t('sky.forbiddenTitle')} onClose={onClose}>
      {spans.map((span) => (
        <View key={span.kind} style={styles.row} accessible>
          <Text style={[styles.name, styles.flex, { color: colors.textPrimary }]}>
            {upper(t(`prayer.forbiddenName.${span.kind}`))}
          </Text>
          <Text style={[styles.hours, tabular, { color: colors.danger }]}>
            {`${clock(span.start)} – ${clock(span.end)}`}
          </Text>
        </View>
      ))}
      <Text style={[type.body, styles.asr, { color: colors.textPrimary }]}>
        {t('sky.forbiddenAsr')}
      </Text>
      <Text style={[type.small, { color: colors.textSecondary }]}>
        {t('sky.forbiddenNote', {
          sunrise: FORBIDDEN_MINUTES.sunrise,
          zenith: FORBIDDEN_MINUTES.zenith,
          sunset: FORBIDDEN_MINUTES.sunset,
        })}
      </Text>
      <Tap
        onPress={() => {
          onClose();
          onOpenHadith();
        }}
        accessibilityRole="link"
        radius={10}
        style={styles.source}
      >
        <Text style={[type.small, styles.strong, { color: colors.accent }]}>
          {t('sky.forbiddenSource')}
        </Text>
      </Tap>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md, minHeight: 48 },
  name: { fontSize: 19, lineHeight: 26 },
  hours: { fontSize: 20, lineHeight: 27, fontWeight: '600' },
  asr: { marginTop: spacing.sm, marginBottom: spacing.md },
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  source: { minHeight: 48, justifyContent: 'center' },
});
