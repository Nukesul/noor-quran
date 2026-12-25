import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';

import { SURAH_INDEX } from '../../constants/surahIndex';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import {
  countDownloaded,
  deleteDownloaded,
  downloadAyahs,
  offlineSupported,
} from '../../services/offline/offlineAudio';
import { OFFLINE_SIZE_MB, OFFLINE_SURAHS, packAyahs } from '../../services/offline/packs';
import { quranService } from '../../services/quran/quranService';
import { loadTransliteration } from '../../services/quran/transliteration';
import { loadWordTiming } from '../../services/quran/wordTiming';
import { spacing, useColors } from '../../theme';

/**
 * Learning without internet: the Fatiha and An-Naba…An-Nas — recitation,
 * text with the chosen translation, transliteration and word timings — kept
 * on the phone. The players use the files by themselves once they are there.
 */
export function OfflineSection() {
  const { t, language } = useTranslation();
  const colors = useColors();
  const { editions } = useQuranTranslation();
  const list = useMemo(
    () => packAyahs(OFFLINE_SURAHS, (surah) => SURAH_INDEX[surah - 1].versesCount),
    [],
  );
  const [have, setHave] = useState(0);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(0);
  const stop = useRef(false);

  useEffect(() => {
    setHave(countDownloaded(list));
    return () => {
      stop.current = true;
    };
  }, [list]);

  if (!offlineSupported) {
    return <Text style={[styles.hint, { color: colors.textSecondary }]}>{t('offline.web')}</Text>;
  }

  const start = async () => {
    stop.current = false;
    setRunning(true);
    setFailed(0);
    // Texts first: small, and the Quran tab needs them even when sound is not wanted.
    for (const surah of OFFLINE_SURAHS) {
      if (stop.current) break;
      await Promise.allSettled([
        quranService.getSurah(surah, { editions }),
        // Everyone else reads the letters of their own alphabet, made on the phone.
        language === 'en' ? loadTransliteration(surah) : null,
        loadWordTiming(surah),
      ]);
    }
    const result = await downloadAyahs(
      list,
      () => setHave(countDownloaded(list)),
      () => stop.current,
    );
    setHave(countDownloaded(list));
    setFailed(result.failed);
    setRunning(false);
  };

  const remove = () => {
    deleteDownloaded();
    setHave(0);
  };

  const complete = have === list.length;
  const share = list.length ? have / list.length : 0;

  return (
    <View style={styles.wrap}>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {t('offline.hint', { mb: OFFLINE_SIZE_MB })}
      </Text>
      <View style={[styles.track, { backgroundColor: colors.divider }]}>
        <View style={[styles.fill, { backgroundColor: colors.accent, width: `${share * 100}%` }]} />
      </View>
      <Text style={[styles.status, { color: complete ? colors.accent : colors.textPrimary }]}>
        {complete ? t('offline.ready') : t('offline.count', { done: have, total: list.length })}
      </Text>
      {failed > 0 && !running && (
        <Text style={[styles.hint, { color: colors.danger }]}>
          {t('offline.failed', { n: failed })}
        </Text>
      )}
      <View style={styles.row}>
        {!complete && (
          <Tap
            onPress={() => (running ? (stop.current = true) : void start())}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: running ? colors.surface : colors.accent },
              pressed && styles.pressed,
            ]}
          >
            <Feather
              name={running ? 'pause' : 'download'}
              size={17}
              color={running ? colors.textPrimary : colors.onAccent}
            />
            <Text
              style={[styles.buttonText, { color: running ? colors.textPrimary : colors.onAccent }]}
            >
              {running
                ? t('offline.pause')
                : have > 0
                  ? t('offline.resume')
                  : t('offline.download')}
            </Text>
          </Tap>
        )}
        {have > 0 && !running && (
          <Tap onPress={remove} accessibilityRole="button" hitSlop={8} style={styles.remove}>
            <Text style={[styles.removeText, { color: colors.textSecondary }]}>
              {t('offline.remove')}
            </Text>
          </Tap>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { rowGap: spacing.sm },
  hint: { fontSize: 15, lineHeight: 21 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  status: { fontSize: 15, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
  },
  buttonText: { fontSize: 15, fontWeight: '600' },
  remove: { minHeight: 48, justifyContent: 'center' },
  removeText: { fontSize: 15, textDecorationLine: 'underline' },
  pressed: { opacity: 0.7 },
});
