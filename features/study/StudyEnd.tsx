import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Rise } from '../../components/motion';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation, type TranslationKey } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { rangesOf } from '../../services/study/queue';
import { SERIF_FONT, screenPadding, spacing, type, useColors } from '../../theme';
import { BigButton } from './buttons';

/** The first rungs of LADDER_DAYS, as a person says them. */
const RETURNS: readonly TranslationKey[] = [
  'study.end.day0',
  'study.end.day1',
  'study.end.day3',
  'study.end.day7',
];

/** More places than this are counted, not listed. */
const NAMED = 3;

/**
 * The end of a session: what was learned, and the days it comes back on. The
 * buttons stand where they stood on every step before.
 */
export function StudyEnd({
  ids,
  progress,
  today,
  onMore,
  onClose,
  children,
}: {
  /** What was studied, each once. */
  ids: readonly string[];
  progress: HifzProgressMap;
  today: number;
  /** Absent when there is nothing new left to offer. */
  onMore?: () => void;
  onClose: () => void;
  /** Under the buttons: taking the last answer back. */
  children?: ReactNode;
}) {
  const { t, surahName } = useTranslation();
  const colors = useColors();

  const ranges = rangesOf(ids);
  const what =
    ranges && ranges.length <= NAMED
      ? ranges
          .map(
            ({ surah, from, to }) =>
              `${surahName(SURAH_INDEX[surah - 1])}, ${from}${to > from ? `–${to}` : ''}`,
          )
          .join('\n')
      : t('study.end.seen', { n: ids.length });

  const entries = ids.map((id) => progress[id]).filter(Boolean);
  const fresh = entries.some((entry) => entry.stage === 0);
  const next = Math.min(...entries.map((entry) => entry.dueDay)) - today;

  return (
    <>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Rise distance={8} style={styles.middle}>
          <View style={[styles.mark, { backgroundColor: colors.accentSoft }]}>
            <Feather name="check" size={36} color={colors.accent} />
          </View>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.3}
          >
            {t('study.end.title')}
          </Text>
          <Text style={[type.heading, styles.center, { color: colors.textPrimary }]}>{what}</Text>
        </Rise>

        {fresh ? (
          <View style={styles.returns}>
            <View style={styles.days}>
              <View style={[styles.thread, { backgroundColor: colors.divider }]} />
              {RETURNS.map((day, at) => (
                <View key={day} style={styles.day}>
                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor: at === 0 ? colors.accent : colors.background,
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    {at === 0 && <Feather name="check" size={14} color={colors.onAccent} />}
                  </View>
                  <Text
                    style={[
                      type.small,
                      styles.center,
                      { color: at === 1 ? colors.textPrimary : colors.textSecondary },
                      at === 1 && styles.soon,
                    ]}
                  >
                    {t(day)}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={[type.body, styles.center, { color: colors.textSecondary }]}>
              {t('study.end.why')}
            </Text>
          </View>
        ) : (
          entries.length > 0 && (
            <Text style={[type.body, styles.center, { color: colors.textSecondary }]}>
              {t('study.end.next', {
                when: next <= 1 ? t('hifz.when.tomorrow') : t('hifz.when.days', { n: next }),
              })}
            </Text>
          )
        )}
      </ScrollView>

      <View style={styles.panel}>
        <View style={styles.row}>
          {onMore && <BigButton label={t('study.end.more')} onPress={onMore} />}
          <BigButton label={t('study.end.close')} primary onPress={onClose} />
        </View>
      </View>
      <View style={styles.under}>{children}</View>
    </>
  );
}

const DOT = 26;

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.lg,
    rowGap: spacing.xl,
  },
  middle: { alignItems: 'center', rowGap: spacing.sm },
  mark: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: { fontFamily: SERIF_FONT, fontSize: 32, lineHeight: 40, textAlign: 'center' },
  center: { textAlign: 'center' },
  returns: { rowGap: spacing.lg },
  days: { flexDirection: 'row' },
  // From the middle of the first day to the middle of the last.
  thread: { position: 'absolute', height: 2, top: DOT / 2 - 1, left: '12.5%', right: '12.5%' },
  day: { flex: 1, alignItems: 'center', rowGap: spacing.sm, paddingHorizontal: 2 },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soon: { fontWeight: '600' },
  panel: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  row: { flexDirection: 'row', columnGap: spacing.sm },
  under: { minHeight: 32, justifyContent: 'center' },
});
