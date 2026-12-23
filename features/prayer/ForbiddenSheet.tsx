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
import { clock } from './format';

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The three times not to pray, their hours, and the hadith they come from. */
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
      <View style={styles.body}>
        {spans.map((span) => (
          <View key={span.kind} style={styles.row}>
            <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
              {upper(t(`prayer.forbiddenName.${span.kind}`))}
            </Text>
            <Text style={[type.body, styles.strong, tabular, { color: colors.textPrimary }]}>
              {`${clock(span.start)} – ${clock(span.end)}`}
            </Text>
          </View>
        ))}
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
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { rowGap: spacing.sm },
  row: { flexDirection: 'row', columnGap: spacing.md },
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  source: { minHeight: 44, justifyContent: 'center' },
});
