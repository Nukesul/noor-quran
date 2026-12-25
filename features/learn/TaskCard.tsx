import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { useTranslation, type TranslationKey } from '../../locales';
import { SERIF_FONT, spacing, type, useColors } from '../../theme';

export type HowLine = { icon: ComponentProps<typeof Feather>['name']; text: TranslationKey };

/**
 * The one thing to do on a screen of learning: what it is, and a button that
 * begins it. `how` is shown before the first time only — a few lines that say
 * what is going to happen; after that the steps speak for themselves.
 */
export function TaskCard({
  kicker,
  title,
  sub,
  how,
  button,
  quiet,
  onPress,
}: {
  kicker: string;
  title: ReactNode;
  sub: string;
  how?: readonly HowLine[];
  /** None when there is nothing to begin. */
  button?: string | null;
  /** The day's work is done: the button offers more, it does not call. */
  quiet?: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Text style={[type.small, { color: colors.textSecondary }]}>{kicker}</Text>
      {typeof title === 'string' ? (
        <Text style={[styles.title, { color: colors.textPrimary }]} maxFontSizeMultiplier={1.3}>
          {title}
        </Text>
      ) : (
        title
      )}
      <Text style={[type.body, { color: colors.textSecondary }]}>{sub}</Text>
      {how && (
        <View style={styles.how}>
          {how.map(({ icon, text }) => (
            <View key={text} style={styles.howRow}>
              <Feather name={icon} size={20} color={colors.accent} />
              <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>{t(text)}</Text>
            </View>
          ))}
        </View>
      )}
      {button && (
        <Tap
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={
            typeof title === 'string' ? `${button}: ${title}, ${sub}` : `${button}: ${sub}`
          }
          radius={22}
          style={[styles.button, { backgroundColor: quiet ? colors.accentSoft : colors.accent }]}
        >
          <Text style={[styles.buttonText, { color: quiet ? colors.accent : colors.onAccent }]}>
            {button}
          </Text>
        </Tap>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: 26, padding: spacing.lg, marginBottom: spacing.md },
  title: { fontFamily: SERIF_FONT, fontSize: 28, lineHeight: 36, marginTop: 2 },
  how: { marginTop: spacing.md, rowGap: spacing.sm },
  howRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md },
  button: {
    minHeight: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  buttonText: { fontSize: 19, lineHeight: 26, fontWeight: '600', textAlign: 'center' },
});
