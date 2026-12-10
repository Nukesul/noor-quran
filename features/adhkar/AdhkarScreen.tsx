import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useScreenEdges } from '../../components/TabBar';
import { AnnotatedText } from '../../components/AnnotatedText';
import { BackButton } from '../../components/BackButton';
import {
  ADHKAR_CATEGORIES,
  categoryForHour,
  type AdhkarCategoryId,
  type Dhikr,
} from '../../constants/adhkar';
import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import type { AppStrings } from '../../locales/types';
import {
  countKey,
  loadAdhkarDay,
  saveAdhkarDay,
  type AdhkarDay,
} from '../../services/adhkar/adhkarProgress';
import { hadithMatn } from '../../services/hadith/hadithService';
import { dayNumber } from '../../services/hifz/schedule';
import { LONG_CHAIN, splitNarration } from '../../services/text/presentation';
import { MAX_READING_WIDTH, screenPadding, spacing, typography, useColors } from '../../theme';
import { useDhikrContent } from './useDhikrContent';

interface AdhkarScreenProps {
  /** The list to open; by the hour when absent. */
  initialCategory?: AdhkarCategoryId;
  onCategoryChange?: (category: AdhkarCategoryId) => void;
  onOpenHadith: (collection: HadithCollection['id'], book: number, number: number) => void;
  /** Absent at the root of a tab. */
  onBack?: () => void;
  /** Inside the Dhikr tab, under its own switch: no title, no safe-area of its own. */
  embedded?: boolean;
}

const CATEGORY_LABEL: Record<AdhkarCategoryId, keyof AppStrings> = {
  morning: 'adhkar.cat.morning',
  evening: 'adhkar.cat.evening',
  sleep: 'adhkar.cat.sleep',
  waking: 'adhkar.cat.waking',
  prayer: 'adhkar.cat.prayer',
  day: 'adhkar.cat.day',
};

/**
 * Adhkar by time of day, each with a counter for today.
 *
 * Opens on the list that fits the hour, so in the morning one tap from Home
 * lands on the morning adhkar. Counts are per day and per list.
 */
export function AdhkarScreen({
  initialCategory,
  onCategoryChange,
  onOpenHadith,
  onBack,
  embedded,
}: AdhkarScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const Container = embedded ? View : SafeAreaView;
  const today = dayNumber(new Date());
  const [category, setCategory] = useState<AdhkarCategoryId>(
    () => initialCategory ?? categoryForHour(new Date().getHours()),
  );
  const [progress, setProgress] = useState<AdhkarDay>({ day: today, counts: {} });
  const scroll = useRef<ScrollView>(null);

  // A reminder tapped while this screen is open switches the list.
  useEffect(() => {
    if (initialCategory) setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    let alive = true;
    void loadAdhkarDay(today).then((day) => {
      if (alive) setProgress(day);
    });
    return () => {
      alive = false;
    };
  }, [today]);

  const setCount = useCallback(
    (key: string, value: number) => {
      setProgress((current) => {
        const base = current.day === today ? current : { day: today, counts: {} };
        const next = { day: today, counts: { ...base.counts, [key]: value } };
        void saveAdhkarDay(next);
        return next;
      });
    },
    [today],
  );

  const current = ADHKAR_CATEGORIES.find((item) => item.id === category) ?? ADHKAR_CATEGORIES[0];
  const doneIn = (id: AdhkarCategoryId) => {
    const list = ADHKAR_CATEGORIES.find((item) => item.id === id);
    if (!list) return 0;
    return list.items.filter((item) => (progress.counts[countKey(id, item.id)] ?? 0) >= item.count)
      .length;
  };
  const done = doneIn(category);
  const total = current.items.length;

  const choose = (id: AdhkarCategoryId) => {
    setCategory(id);
    onCategoryChange?.(id);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <Container
      style={[styles.container, { backgroundColor: colors.background }]}
      {...(embedded ? {} : { edges })}
    >
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />}

      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        <View style={styles.column}>
          {!embedded && (
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('adhkar.title')}</Text>
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
            style={styles.chipsRow}
          >
            {ADHKAR_CATEGORIES.map((item) => {
              const selected = item.id === category;
              const complete = doneIn(item.id) === item.items.length;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => choose(item.id)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.accent : colors.accentSoft,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Feather
                    name={complete ? 'check' : item.icon}
                    size={15}
                    color={selected ? colors.background : colors.accent}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? colors.background : colors.accent },
                    ]}
                  >
                    {t(CATEGORY_LABEL[item.id])}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.progressRow}>
            <Text style={[styles.progressText, { color: colors.textSecondary }]}>
              {done === total ? t('adhkar.allDone') : t('adhkar.progress', { done, total })}
            </Text>
          </View>
          <View style={[styles.track, { backgroundColor: colors.divider }]}>
            <View
              style={[
                styles.fill,
                { backgroundColor: colors.accent, width: `${total ? (done / total) * 100 : 0}%` },
              ]}
            />
          </View>

          {current.items.map((dhikr) => {
            const key = countKey(category, dhikr.id);
            return (
              <DhikrCard
                key={key}
                dhikr={dhikr}
                count={progress.counts[key] ?? 0}
                onCount={(value) => setCount(key, value)}
                onOpenHadith={onOpenHadith}
              />
            );
          })}

          <Text style={[styles.footnote, { color: colors.textSecondary }]}>{t('adhkar.note')}</Text>
        </View>
      </ScrollView>
    </Container>
  );
}

function collectionName(id: HadithCollection['id'], language: string): string {
  const collection = HADITH_COLLECTIONS.find((item) => item.id === id);
  if (!collection) return id;
  return language === 'en' ? collection.nameEn : collection.nameRu;
}

const DhikrCard = memo(function DhikrCard({
  dhikr,
  count,
  onCount,
  onOpenHadith,
}: {
  dhikr: Dhikr;
  count: number;
  onCount: (value: number) => void;
  onOpenHadith: AdhkarScreenProps['onOpenHadith'];
}) {
  const { t, language, surahName } = useTranslation();
  const colors = useColors();
  const { state, retry } = useDhikrContent(dhikr.source);
  const [showArabic, setShowArabic] = useState(false);
  const [showChain, setShowChain] = useState(false);

  const complete = count >= dhikr.count;
  const title = language === 'en' ? dhikr.titleEn : dhikr.titleRu;
  const countNote = language === 'en' ? dhikr.countNoteEn : dhikr.countNoteRu;

  const tap = () => {
    if (complete) return;
    const next = count + 1;
    onCount(next);
    if (next >= dhikr.count) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
    } else {
      void Haptics.selectionAsync().catch(() => undefined);
    }
  };

  const source = dhikr.source;
  const sourceLine = useMemo(() => {
    if (source.kind === 'quran') {
      const summary = SURAH_INDEX[source.surah - 1];
      const range = `${source.surah}:${source.from}${source.to > source.from ? `–${source.to}` : ''}`;
      return `${summary ? surahName(summary) : ''} · ${range}`;
    }
    return `${collectionName(source.collection, language)}, № ${source.number}`;
  }, [source, language, surahName]);

  let body: React.ReactNode = null;
  if (state.status === 'loading') {
    body = <ActivityIndicator style={styles.loading} color={colors.textSecondary} />;
  } else if (state.status === 'error') {
    body = (
      <Pressable onPress={retry} accessibilityRole="button" style={styles.errorRow}>
        <Text style={[styles.errorText, { color: colors.textSecondary }]}>
          {t('adhkar.loadError')}
        </Text>
        <Text style={[styles.retry, { color: colors.accent }]}>{t('adhkar.retry')}</Text>
      </Pressable>
    );
  } else if (state.content.kind === 'quran') {
    const ayahs = state.content.ayahs;
    body = (
      <>
        {ayahs.map((ayah) => (
          <Text key={ayah.number} style={[styles.ayah, { color: colors.textPrimary }]}>
            {ayah.arabic}
            <Text style={[styles.ayahNumber, { color: colors.accent }]}> ﴿{ayah.number}﴾</Text>
          </Text>
        ))}
        <AnnotatedText style={[styles.translation, { color: colors.textPrimary, opacity: 0.85 }]}>
          {ayahs
            .map((ayah) => (ayahs.length > 1 ? `(${ayah.number}) ` : '') + ayah.translation)
            .join(' ')}
        </AnnotatedText>
      </>
    );
  } else {
    const hadith = state.content.hadith;
    const { chain, body: report } = splitNarration(hadith.translation);
    const matn = hadith.arabic ? hadithMatn(hadith.arabic) : '';
    const grade = hadith.grades[0];
    body = (
      <>
        {chain.length > LONG_CHAIN && (
          <Pressable
            onPress={() => setShowChain((value) => !value)}
            accessibilityRole="button"
            style={styles.toggle}
          >
            <Feather name="git-commit" size={14} color={colors.textSecondary} />
            <Text style={[styles.toggleQuiet, { color: colors.textSecondary }]}>
              {showChain ? t('hadith.hideChain') : t('hadith.showChain')}
            </Text>
          </Pressable>
        )}
        {!!chain && (showChain || chain.length <= LONG_CHAIN) && (
          <Text selectable style={[styles.chain, { color: colors.textSecondary }]}>
            {chain}
          </Text>
        )}
        <AnnotatedText
          selectable
          emphasizeTranslit
          style={[styles.translation, { color: colors.textPrimary }]}
        >
          {report}
        </AnnotatedText>
        {!!grade && (
          <Text style={[styles.grade, { color: colors.textSecondary }]}>
            {hadith.grades.map((item) => `${item.grade} · ${item.name}`).join('  ·  ')}
          </Text>
        )}
        {!!matn && (
          <Pressable
            onPress={() => setShowArabic((value) => !value)}
            accessibilityRole="button"
            style={styles.toggle}
          >
            <Text style={[styles.toggleText, { color: colors.accent }]}>
              {showArabic ? t('hadith.hideArabic') : t('hadith.showArabic')}
            </Text>
            <Feather
              name={showArabic ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={colors.accent}
            />
          </Pressable>
        )}
        {showArabic && (
          <Text selectable style={[styles.hadithArabic, { color: colors.textPrimary }]}>
            {matn}
          </Text>
        )}
      </>
    );
  }

  return (
    <View
      style={[
        styles.card,
        { borderColor: complete ? colors.accent : colors.divider },
        complete && { backgroundColor: colors.accentSoft },
      ]}
    >
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>{title}</Text>
          <Text style={[styles.sourceLine, { color: colors.textSecondary }]}>{sourceLine}</Text>
        </View>
        <View style={[styles.times, { backgroundColor: colors.accentSoft }]}>
          <Text style={[styles.timesText, { color: colors.accent }]}>×{dhikr.count}</Text>
        </View>
      </View>
      {!!countNote && (
        <Text style={[styles.countNote, { color: colors.textSecondary }]}>{countNote}</Text>
      )}

      {body}

      <View style={styles.links}>
        {source.kind === 'hadith' && (
          <LinkButton
            label={t('adhkar.openSource')}
            onPress={() => onOpenHadith(source.collection, source.book, source.number)}
          />
        )}
        {!!dhikr.basis && (
          <LinkButton
            label={t('adhkar.basis', {
              source: `${collectionName(dhikr.basis.collection, language)}, № ${dhikr.basis.number}`,
            })}
            onPress={() =>
              dhikr.basis &&
              onOpenHadith(dhikr.basis.collection, dhikr.basis.book, dhikr.basis.number)
            }
          />
        )}
      </View>

      <View style={styles.counterRow}>
        <Pressable
          onPress={tap}
          disabled={complete}
          accessibilityRole="button"
          accessibilityLabel={
            complete ? t('adhkar.done') : t('adhkar.counterA11y', { count, total: dhikr.count })
          }
          style={({ pressed }) => [
            styles.counter,
            { backgroundColor: complete ? colors.accentSoft : colors.accent },
            pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
          ]}
        >
          {dhikr.count > 1 && !complete && (
            <View
              style={[
                styles.counterFill,
                { width: `${(count / dhikr.count) * 100}%`, backgroundColor: colors.background },
              ]}
            />
          )}
          {complete ? (
            <>
              <Feather name="check" size={18} color={colors.accent} />
              <Text style={[styles.counterText, { color: colors.accent }]}>{t('adhkar.done')}</Text>
            </>
          ) : (
            <Text style={[styles.counterText, { color: colors.background }]}>
              {dhikr.count > 1
                ? t('adhkar.counter', { count, total: dhikr.count })
                : t('adhkar.markRead')}
            </Text>
          )}
        </Pressable>
        {count > 0 && (
          <Pressable
            onPress={() => onCount(0)}
            accessibilityRole="button"
            accessibilityLabel={t('adhkar.reset')}
            style={({ pressed }) => [styles.reset, pressed && { opacity: 0.5 }]}
          >
            <Feather name="rotate-ccw" size={18} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>
    </View>
  );
});

function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}
    >
      <Feather name="book-open" size={14} color={colors.accent} />
      <Text style={[styles.linkText, { color: colors.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl },
  column: { width: '100%', maxWidth: MAX_READING_WIDTH, alignSelf: 'center' },
  title: { ...typography.surahName, marginTop: spacing.sm, marginBottom: spacing.md },
  chipsRow: { marginHorizontal: -screenPadding, flexGrow: 0 },
  chips: { paddingHorizontal: screenPadding, columnGap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
  },
  chipText: { fontSize: 15, fontWeight: '600' },
  progressRow: { marginTop: spacing.lg, marginBottom: spacing.xs },
  progressText: { fontSize: 14 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden', marginBottom: spacing.lg },
  fill: { height: 4, borderRadius: 2 },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', columnGap: spacing.md },
  headText: { flex: 1, rowGap: 2 },
  cardTitle: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  sourceLine: { fontSize: 13, lineHeight: 18 },
  times: { borderRadius: 10, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  timesText: { fontSize: 14, fontWeight: '700' },
  countNote: { fontSize: 13, lineHeight: 18, marginTop: spacing.xs },
  loading: { marginVertical: spacing.lg },
  errorRow: { paddingVertical: spacing.md, rowGap: 4 },
  errorText: { fontSize: 15, lineHeight: 21 },
  retry: { fontSize: 15, fontWeight: '600' },
  ayah: {
    ...typography.arabic,
    fontSize: 26,
    lineHeight: 50,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing.sm,
  },
  ayahNumber: { fontSize: 18 },
  translation: { fontSize: 16, lineHeight: 25, marginTop: spacing.sm },
  chain: { fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
  toggle: { flexDirection: 'row', alignItems: 'center', columnGap: 6, minHeight: 36 },
  toggleQuiet: { fontSize: 14 },
  toggleText: { fontSize: 15, fontWeight: '600' },
  grade: { fontSize: 13, lineHeight: 18, marginTop: spacing.sm },
  hadithArabic: {
    ...typography.arabic,
    fontSize: 22,
    lineHeight: 42,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, marginTop: spacing.xs },
  link: { flexDirection: 'row', alignItems: 'center', columnGap: 5, minHeight: 36 },
  linkText: { fontSize: 14, fontWeight: '500' },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    marginTop: spacing.sm,
  },
  counter: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    overflow: 'hidden',
  },
  counterFill: { position: 'absolute', left: 0, top: 0, bottom: 0, opacity: 0.18 },
  counterText: { fontSize: 16, fontWeight: '700' },
  reset: { width: 44, height: 50, alignItems: 'center', justifyContent: 'center' },
  footnote: { fontSize: 13, lineHeight: 19, marginTop: spacing.md },
});
