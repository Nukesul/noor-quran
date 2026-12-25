import Feather from '@expo/vector-icons/Feather';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { useTranslation } from '../../locales';
import {
  cancelDownload,
  dismissUpdate,
  downloadUpdate,
  installUpdate,
  useUpdate,
} from '../../services/update/updateStore';
import { spacing, type, useColors } from '../../theme';

/**
 * A new version: what is in it, and one button that downloads it here and
 * opens Android's installer. `quiet` — on Home: one line, with a cross that puts
 * it away until the next version. What is new is told in Settings.
 */
export function UpdateCard({ quiet = false }: { quiet?: boolean }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const { phase, release, percent, dismissed } = useUpdate();
  if (!release || (quiet && dismissed && phase !== 'downloading')) return null;

  const notes = quiet ? [] : (release.notes[language] ?? release.notes.ru ?? []);
  const loading = phase === 'downloading';
  const main =
    phase === 'ready'
      ? { label: t('update.install'), icon: 'check' as const, press: installUpdate }
      : phase === 'failed'
        ? { label: t('update.retry'), icon: 'refresh-cw' as const, press: downloadUpdate }
        : { label: t('update.download'), icon: 'download' as const, press: downloadUpdate };

  if (quiet && !loading && phase !== 'failed') {
    return (
      <View style={[styles.slim, { backgroundColor: colors.raised }]}>
        <View style={styles.flex}>
          <Text
            style={[type.small, styles.strong, { color: colors.textPrimary }]}
            accessibilityRole="header"
          >
            {t('update.title')}
          </Text>
          <Text style={[type.small, { color: colors.textSecondary }]}>{release.version}</Text>
        </View>
        <Tap
          onPress={() => void main.press()}
          accessibilityRole="button"
          radius={22}
          style={[styles.pill, { backgroundColor: colors.accentSoft }]}
        >
          <Text style={[type.small, styles.strong, { color: colors.accent }]}>{main.label}</Text>
        </Tap>
        <Tap
          onPress={dismissUpdate}
          accessibilityRole="button"
          accessibilityLabel={t('update.later')}
          radius={22}
          style={styles.cross}
        >
          <Feather name="x" size={20} color={colors.textSecondary} />
        </Tap>
      </View>
    );
  }

  return (
    <View style={[styles.card, quiet && styles.quiet, { backgroundColor: colors.raised }]}>
      <Text style={[type.heading, { color: colors.textPrimary }]} accessibilityRole="header">
        {t('update.title')}
      </Text>
      <Text style={[type.small, { color: colors.textSecondary }]}>
        {release.version}
        {release.size !== null &&
          ` · ${t('update.size', { mb: Math.max(1, Math.round(release.size / 1_000_000)) })}`}
      </Text>

      {notes.length > 0 && !loading && (
        <View style={styles.notes}>
          {notes.map((note) => (
            <View key={note} style={styles.note}>
              <View style={[styles.dot, { backgroundColor: colors.accent }]} />
              <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>{note}</Text>
            </View>
          ))}
        </View>
      )}

      {loading ? (
        <>
          <View
            style={[styles.track, { backgroundColor: colors.divider }]}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: percent }}
          >
            <View style={[styles.fill, { backgroundColor: colors.accent, width: `${percent}%` }]} />
          </View>
          <View style={styles.row}>
            <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
              {t('update.downloading', { percent })}
            </Text>
            <Tap onPress={cancelDownload} accessibilityRole="button" style={styles.plain}>
              <Text style={[type.body, { color: colors.textSecondary }]}>{t('update.cancel')}</Text>
            </Tap>
          </View>
        </>
      ) : (
        <>
          <Text
            style={[
              type.small,
              { color: phase === 'failed' ? colors.danger : colors.textSecondary },
            ]}
          >
            {t(
              phase === 'failed'
                ? 'update.failed'
                : phase === 'ready'
                  ? 'update.readyText'
                  : 'update.text',
            )}
          </Text>
          <View style={styles.row}>
            <Tap
              onPress={() => void main.press()}
              accessibilityRole="button"
              radius={26}
              style={[styles.button, { backgroundColor: colors.accent }]}
            >
              <Feather name={main.icon} size={18} color={colors.onAccent} />
              <Text style={[type.body, styles.strong, { color: colors.onAccent }]}>
                {main.label}
              </Text>
            </Tap>
            {phase === 'failed' && (
              <Tap
                onPress={() => void Linking.openURL(release.url)}
                accessibilityRole="button"
                style={styles.plain}
              >
                <Text style={[type.body, { color: colors.accent }]}>{t('update.browser')}</Text>
              </Tap>
            )}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  card: { borderRadius: 20, padding: spacing.md, rowGap: spacing.sm },
  quiet: { marginBottom: spacing.md },
  slim: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingLeft: 18,
    paddingRight: 4,
    paddingVertical: 8,
    marginBottom: spacing.sm,
  },
  pill: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 22 },
  cross: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  notes: { rowGap: spacing.xs },
  note: { flexDirection: 'row', columnGap: spacing.sm },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 9 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: 26,
  },
  plain: { minHeight: 48, justifyContent: 'center' },
});
