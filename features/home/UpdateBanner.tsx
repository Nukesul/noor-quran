import AsyncStorage from '@react-native-async-storage/async-storage';
import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

import { useTranslation } from '../../locales';
import { APK_URL, newerBuild, ownBuild, VERSION_URL } from '../../services/update/update';
import { SERIF_SEMI, spacing, useColors } from '../../theme';

/** The build the person said «later» to: not offered again, the next one is. */
const DISMISSED_KEY = 'noorquran.updateDismissed.v1';
const OWN = ownBuild(process.env.EXPO_PUBLIC_BUILD_NUMBER);

/**
 * On the Android app only: when a newer APK is out, one quiet card with a
 * download button. The web version is always the latest already.
 */
export function UpdateBanner() {
  const { t } = useTranslation();
  const colors = useColors();
  const [available, setAvailable] = useState<number | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android' || OWN === null) return;
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch(VERSION_URL, { signal: controller.signal });
        if (!response.ok) return;
        const build = newerBuild(OWN, await response.json());
        if (build === null) return;
        const dismissed = await AsyncStorage.getItem(DISMISSED_KEY);
        if (dismissed !== String(build)) setAvailable(build);
      } catch {
        // No internet or no release right now: try again next launch.
      }
    })();
    return () => controller.abort();
  }, []);

  if (available === null) return null;

  const later = () => {
    void AsyncStorage.setItem(DISMISSED_KEY, String(available)).catch(() => undefined);
    setAvailable(null);
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.accent }]}>
      <View style={styles.head}>
        <Feather name="download" size={18} color={colors.accent} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('update.title')}</Text>
      </View>
      <Text style={[styles.text, { color: colors.textSecondary }]}>{t('update.text')}</Text>
      <View style={styles.row}>
        <Tap
          onPress={() => void Linking.openURL(APK_URL)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: colors.accent },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.buttonText, { color: colors.onAccent }]}>
            {t('update.download')}
          </Text>
        </Tap>
        <Tap onPress={later} accessibilityRole="button" hitSlop={8} style={styles.later}>
          <Text style={[styles.laterText, { color: colors.textSecondary }]}>
            {t('update.later')}
          </Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: spacing.md,
    rowGap: spacing.xs,
    marginBottom: spacing.md,
  },
  head: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.xs },
  title: { fontFamily: SERIF_SEMI, fontSize: 17 },
  text: { fontSize: 15, lineHeight: 21 },
  row: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md, marginTop: 4 },
  button: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: 22,
    justifyContent: 'center',
  },
  buttonText: { fontSize: 15, fontWeight: '600' },
  later: { minHeight: 44, justifyContent: 'center' },
  laterText: { fontSize: 15 },
  pressed: { opacity: 0.7 },
});
