import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SURAH_INDEX } from '../../constants/surahIndex';
import { BackButton } from '../../components/BackButton';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useSurah } from '../../hooks/useSurah';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import {
  buildQueue,
  DEFAULT_NEW_PER_SESSION,
  dueIds,
  NEW_PER_SESSION_OPTIONS,
  newIds,
} from '../../services/hifz/queue';
import { dayNumber, type Rating } from '../../services/hifz/schedule';
import { screenPadding, spacing, typography, useColors } from '../../theme';
import { ActionButton } from './ActionButton';
import { HifzSessionScreen } from './HifzSessionScreen';

interface HifzScreenProps {
  /** Surahs that can be chosen, in the order shown. */
  surahNumbers: readonly number[];
  progress: HifzProgressMap;
  onRate: (verseId: string, rating: Rating) => void;
  onBack: () => void;
}

/**
 * Memorization: today's numbers, then the card session.
 *
 * The queue is fixed when the session starts. Rating an ayah changes the
 * progress underneath, and a queue recomputed on every render would reshuffle
 * the cards while someone is in the middle of them.
 */
export function HifzScreen({ surahNumbers, progress, onRate, onBack }: HifzScreenProps) {
  const [surahNumber, setSurahNumber] = useState(surahNumbers[0]);
  const [newCount, setNewCount] = useState<number>(DEFAULT_NEW_PER_SESSION);
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const { editions } = useQuranTranslation();
  const { surah, error, retry } = useSurah(surahNumber, editions);

  // Fixed at Start, including which ayahs were already learned: once an ayah is
  // rated it counts as learned, and that must not change the card on screen.
  const [session, setSession] = useState<{
    ids: string[];
    reviewIds: ReadonlySet<string>;
  } | null>(null);

  const summary = SURAH_INDEX[surahNumber - 1] ?? SURAH_INDEX[0];
  const today = dayNumber(new Date());

  const counts = useMemo(
    () => ({
      review: dueIds(progress, summary.number, summary.versesCount, today).length,
      fresh: newIds(progress, summary.number, summary.versesCount).length,
      learned: Object.keys(progress).filter((id) => id.startsWith(`${summary.number}:`)).length,
    }),
    [progress, summary, today],
  );

  // useSurah keeps the previous surah until the next one arrives.
  const isLoaded = surah?.number === summary.number;

  if (session && surah && isLoaded) {
    const byId = new Map(surah.verses.map((verse) => [verse.id, verse]));
    const queue = session.ids.flatMap((id) => {
      const verse = byId.get(id);
      return verse ? [verse] : [];
    });

    return (
      <HifzSessionScreen
        surahNumber={summary.number}
        queue={queue}
        reviewIds={session.reviewIds}
        onRate={onRate}
        onClose={() => setSession(null)}
      />
    );
  }

  const hasWork = counts.review > 0 || counts.fresh > 0;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('hifz.back')} />

      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('home.hifz')}</Text>
        <Text style={[styles.surah, { color: colors.textSecondary }]}>
          {surahName(summary)} · {summary.arabicName}
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}
        >
          {surahNumbers.map((number) => {
            const item = SURAH_INDEX[number - 1];
            const active = number === summary.number;

            return (
              <Pressable
                key={number}
                onPress={() => setSurahNumber(number)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    borderColor: active ? colors.textPrimary : colors.divider,
                    backgroundColor: active ? colors.verseSelected : 'transparent',
                  },
                  pressed && { opacity: 0.6 },
                ]}
              >
                <Text style={[styles.chipText, { color: colors.textPrimary }]}>
                  {number} · {surahName(item)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.stats}>
          <Stat label={t('hifz.review')} value={counts.review} />
          <Stat label={t('hifz.new')} value={Math.min(counts.fresh, newCount)} />
          <Stat label={t('hifz.learned')} value={counts.learned} />
        </View>

        <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
          {t('hifz.newPerSession')}
        </Text>
        <View style={styles.options}>
          {NEW_PER_SESSION_OPTIONS.map((option) => {
            const active = option === newCount;

            return (
              <Pressable
                key={option}
                onPress={() => setNewCount(option)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  styles.option,
                  {
                    borderColor: active ? colors.textPrimary : colors.divider,
                    backgroundColor: active ? colors.verseSelected : 'transparent',
                  },
                  pressed && { opacity: 0.6 },
                ]}
              >
                <Text style={[styles.chipText, { color: colors.textPrimary }]}>{option}</Text>
              </Pressable>
            );
          })}
        </View>

        {error && !isLoaded ? (
          <View style={styles.error}>
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              {t('hifz.loadError')}
            </Text>
            <Pressable
              onPress={retry}
              accessibilityRole="button"
              style={({ pressed }) => [styles.retry, pressed && { opacity: 0.45 }]}
            >
              <Text style={[styles.retryText, { color: colors.textPrimary }]}>
                {t('reader.retry')}
              </Text>
            </Pressable>
          </View>
        ) : hasWork ? (
          <ActionButton
            variant="primary"
            label={t('hifz.start')}
            disabled={!isLoaded}
            onPress={() => {
              const ids = buildQueue(
                progress,
                summary.number,
                summary.versesCount,
                today,
                newCount,
              );
              setSession({
                ids,
                reviewIds: new Set(ids.filter((id) => progress[id] !== undefined)),
              });
            }}
          />
        ) : (
          <Text style={[styles.note, { color: colors.textSecondary }]}>
            {t('hifz.nothingToday')}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  const colors = useColors();

  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: screenPadding,
    paddingTop: spacing.lg,
  },
  title: { ...typography.surahName },
  surah: {
    fontSize: 18,
    lineHeight: 26,
    marginTop: spacing.xs,
    marginBottom: spacing.xxl,
  },
  chipScroll: { flexGrow: 0, marginHorizontal: -screenPadding, marginBottom: spacing.xl },
  chips: { paddingHorizontal: screenPadding, columnGap: spacing.sm },
  chip: {
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  optionLabel: { fontSize: 16, lineHeight: 22, marginBottom: spacing.sm },
  options: { flexDirection: 'row', columnGap: spacing.sm, marginBottom: spacing.xl },
  option: {
    minWidth: 64,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontSize: 16, lineHeight: 22 },
  stats: {
    flexDirection: 'row',
    columnGap: spacing.lg,
    marginBottom: spacing.xxl,
  },
  stat: { flex: 1 },
  statValue: { fontSize: 40, lineHeight: 48, fontWeight: '600' },
  statLabel: { fontSize: 16, lineHeight: 22 },
  note: { fontSize: 18, lineHeight: 26 },
  error: { rowGap: spacing.md },
  retry: { minHeight: 44, justifyContent: 'center' },
  retryText: { fontSize: 18, fontWeight: '600' },
});
