import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';

import { SafeArea } from '../../components/SafeArea';
import { useScreenEdges } from '../../components/TabBar';
import { BackButton } from '../../components/BackButton';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useSurah } from '../../hooks/useSurah';
import { useTranslation } from '../../locales';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import {
  DEFAULT_NEW_PER_SESSION,
  NEW_PER_SESSION_OPTIONS,
  verseId,
} from '../../services/hifz/queue';
import { dayNumber, isKnown } from '../../services/hifz/schedule';
import { screenPadding, spacing, type, useColors } from '../../theme';
import type { MemoText } from '../../services/memo/texts';
import { buildStudyQueue, type StudyRequest } from '../../services/study/queue';
import { DuaList } from '../memo/DuaList';
import { TextList } from '../memo/TextList';
import { HIFZ_SURAHS } from '../../constants/hifzSurahs';
import { useHifzPlan } from '../../services/hifz/plan';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';
import { ActionButton } from './ActionButton';
import { SurahRing } from './SurahRing';

/** How many of the first surahs are offered without searching. */
const SHORT_ONES = 11;

interface HifzScreenProps {
  /** Surah to open on. The one being learned when absent. */
  initialSurahNumber?: number;
  /** New ayahs start here — set when opened from an ayah in the Reader. */
  fromAyah?: number;
  progress: HifzProgressMap;
  /** Opens the study screen for a surah's session or for one supplication or text. */
  onStudy: (request: StudyRequest) => void;
  onOpenReader: (surahNumber: number, ayahNumber: number) => void;
  /** What is learned by heart here: surahs, supplications or one's own texts. */
  section?: HifzTab;
  onAddText: () => void;
  onEditText: (text: MemoText) => void;
  onBack: () => void;
}

export type HifzTab = 'quran' | 'duas' | 'texts';

const TITLE = { quran: 'learn.surahs', duas: 'learn.duas', texts: 'learn.texts' } as const;

/**
 * One kind of text to learn by heart, opened from Learn: a surah with its next
 * ayahs and how much of it is known, the list of supplications, or one's own
 * texts. What is due today is on Learn itself, so it is not repeated here.
 */
export function HifzScreen({
  initialSurahNumber,
  fromAyah,
  progress,
  onOpenReader,
  section = 'quran',
  onAddText,
  onEditText,
  onStudy,
  onBack,
}: HifzScreenProps) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const { editions } = useQuranTranslation();

  const [plan, updatePlan] = useHifzPlan();
  // Opened from an ayah in the Reader: that surah, until another one is chosen.
  const [asked, setAsked] = useState(initialSurahNumber);
  const surahNumber = asked ?? plan?.surah ?? 1;
  const newCount = plan?.newCount ?? DEFAULT_NEW_PER_SESSION;
  const [picking, setPicking] = useState(false);
  const [wanted, setWanted] = useState('');
  const { surah, error, retry } = useSurah(surahNumber, editions);

  const summary = SURAH_INDEX[surahNumber - 1] ?? SURAH_INDEX[0];
  const today = dayNumber(new Date());
  // The start point applies only to the surah it was given for.
  const startAyah = surahNumber === initialSurahNumber ? (fromAyah ?? 1) : 1;

  const known = knownIn(progress, summary.number, summary.versesCount);

  // useSurah keeps the previous surah until the next one arrives.
  const isLoaded = surah?.number === summary.number;

  /** Found by name or number; otherwise the short ones, the one chosen and those begun. */
  const offered = wanted.trim()
    ? findSurahs(wanted, SURAH_NAMES, 8)
    : HIFZ_SURAHS.filter(
        (number, at) =>
          at < SHORT_ONES ||
          number === summary.number ||
          Object.keys(progress).some((id) => id.startsWith(`${number}:`)),
      );

  /** The next new ayahs, exactly the ones the session will take. */
  const fresh = buildStudyQueue(
    progress,
    {
      kind: 'new',
      surah: summary.number,
      versesCount: summary.versesCount,
      newCount,
      fromAyah: startAyah,
    },
    today,
    [],
  ).map((id) => Number(id.split(':')[1]));
  const freshRange =
    fresh.length > 1 && fresh[fresh.length - 1] - fresh[0] === fresh.length - 1
      ? `${fresh[0]}–${fresh[fresh.length - 1]}`
      : fresh.join(', ');

  return (
    <SafeArea style={[styles.container, { backgroundColor: colors.background }]} edges={edges}>
      <BackButton onPress={onBack} accessibilityLabel={t('hifz.back')} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[type.title, styles.title, { color: colors.textPrimary }]}>
          {t(TITLE[section])}
        </Text>

        {section === 'duas' && (
          <DuaList
            progress={progress}
            today={today}
            onOpen={(id) => onStudy({ kind: 'item', id })}
          />
        )}

        {section === 'texts' && (
          <TextList
            progress={progress}
            today={today}
            onOpen={(id) => onStudy({ kind: 'item', id })}
            onAdd={onAddText}
            onEdit={onEditText}
          />
        )}

        {section === 'quran' && plan && (
          <>
            {/* Which surah: a list with each one's progress, not a ribbon of look-alike pills. */}
            <NavRow
              icon="list"
              title={`${summary.number} · ${surahName(summary)}`}
              sub={t('hifz.surahProgress', { mastered: known, total: summary.versesCount })}
              onPress={() => setPicking((value) => !value)}
              right={
                <Feather
                  name={picking ? 'chevron-up' : 'chevron-down'}
                  size={22}
                  color={colors.textSecondary}
                />
              }
            />
            {picking && (
              <View style={styles.surahList}>
                <TextInput
                  value={wanted}
                  onChangeText={setWanted}
                  placeholder={t('hifz.findSurah')}
                  accessibilityLabel={t('hifz.findSurah')}
                  placeholderTextColor={colors.textSecondary}
                  autoCorrect={false}
                  style={[
                    type.body,
                    styles.find,
                    { color: colors.textPrimary, backgroundColor: colors.surface },
                  ]}
                />
                {offered.map((number) => {
                  const item = SURAH_INDEX[number - 1];
                  const active = number === summary.number;
                  const done = knownIn(progress, number, item.versesCount);
                  return (
                    <Tap
                      key={number}
                      onPress={() => {
                        setAsked(undefined);
                        updatePlan({ surah: number });
                        setPicking(false);
                        setWanted('');
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [styles.surahRow, pressed && { opacity: 0.6 }]}
                    >
                      <Text
                        style={[
                          type.body,
                          styles.surahName,
                          { color: active ? colors.accent : colors.textPrimary },
                          active && styles.strong,
                        ]}
                        numberOfLines={2}
                      >
                        {number} · {surahName(item)}
                      </Text>
                      <Text style={[type.small, { color: colors.textSecondary }]}>
                        {t('hifz.surahProgress', { mastered: done, total: item.versesCount })}
                      </Text>
                      {active && <Feather name="check" size={20} color={colors.accent} />}
                    </Tap>
                  );
                })}
              </View>
            )}

            <View style={styles.startBox}>
              {error && !isLoaded ? (
                <View style={styles.error}>
                  <Text style={[styles.note, { color: colors.textSecondary }]}>
                    {t('hifz.loadError')}
                  </Text>
                  <Tap onPress={retry} accessibilityRole="button" style={styles.link}>
                    <Text style={[styles.linkText, { color: colors.textPrimary }]}>
                      {t('reader.retry')}
                    </Text>
                  </Tap>
                </View>
              ) : (
                fresh.length > 0 && (
                  <ActionButton
                    variant="primary"
                    label={t('hifz.learnNew', { range: freshRange })}
                    disabled={!isLoaded}
                    onPress={() =>
                      onStudy({
                        kind: 'new',
                        surah: summary.number,
                        versesCount: summary.versesCount,
                        newCount,
                        fromAyah: startAyah,
                      })
                    }
                  />
                )
              )}
              {fresh.length === 0 && (
                <Text style={[styles.note, { color: colors.textSecondary }]}>
                  {t('hifz.nothingToday')}
                </Text>
              )}
            </View>

            <View style={styles.planRow}>
              <Text style={[styles.optionLabel, { color: colors.textSecondary }]}>
                {t('hifz.newPerSession')}
              </Text>
              <View style={styles.options}>
                {NEW_PER_SESSION_OPTIONS.map((option) => {
                  const active = option === newCount;

                  return (
                    <Tap
                      key={option}
                      onPress={() => updatePlan({ newCount: option })}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [
                        styles.option,
                        {
                          borderColor: active ? colors.accent : 'transparent',
                          backgroundColor: active ? colors.accent : colors.surface,
                        },
                        pressed && { opacity: 0.6 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.onAccent : colors.textPrimary },
                        ]}
                      >
                        {option}
                      </Text>
                    </Tap>
                  );
                })}
              </View>
            </View>

            {/* Where this surah stands. */}
            <View style={styles.card}>
              <SurahRing
                surahNumber={summary.number}
                total={summary.versesCount}
                arabicName={summary.arabicName}
                progress={progress}
                today={today}
                onOpenAyah={(ayah) => onOpenReader(summary.number, ayah)}
              />
            </View>

            <Tap
              onPress={() => onOpenReader(summary.number, startAyah)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.link, styles.readLink, pressed && { opacity: 0.45 }]}
            >
              <Feather name="book-open" size={18} color={colors.textSecondary} />
              <Text style={[styles.linkText, { color: colors.textSecondary }]}>
                {t('hifz.readSurah')}
              </Text>
            </Tap>
          </>
        )}
      </ScrollView>
    </SafeArea>
  );
}

/** How many ayahs of a surah are known by heart. */
function knownIn(progress: HifzProgressMap, surah: number, versesCount: number): number {
  let done = 0;
  for (let ayah = 1; ayah <= versesCount; ayah++) {
    const entry = progress[verseId(surah, ayah)];
    if (isKnown(entry)) done += 1;
  }
  return done;
}

const styles = StyleSheet.create({
  startBox: { marginTop: spacing.md, marginBottom: spacing.sm, rowGap: spacing.sm },
  find: { minHeight: 48, borderRadius: 16, paddingHorizontal: spacing.md },
  surahList: { marginBottom: spacing.md },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 52,
    paddingLeft: 40,
  },
  surahName: { flex: 1 },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  container: { flex: 1 },
  content: {
    paddingHorizontal: screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  title: { marginTop: spacing.xs, marginBottom: spacing.md },
  strong: { fontWeight: '600' },
  chipText: { fontSize: 17, lineHeight: 23 },
  card: { marginTop: spacing.md, marginBottom: spacing.lg },
  optionLabel: { fontSize: 15, lineHeight: 21, flexShrink: 1 },
  options: { flexDirection: 'row', columnGap: spacing.xs },
  option: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { fontSize: 17, lineHeight: 25 },
  error: { rowGap: spacing.md },
  link: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
  },
  readLink: { alignSelf: 'center', marginTop: spacing.md },
  linkText: { fontSize: 17, fontWeight: '600' },
});
