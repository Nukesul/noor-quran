import Feather from '@expo/vector-icons/Feather';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HADITH_BOOK_TITLES_RU } from '../../constants/hadithBookTitlesRu';
import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { topicTitle, SEARCH_TOPICS, type SearchTopic } from '../../constants/searchTopics';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import type { CorpusLanguage, HadithEntry, QuranEntry } from '../../services/search/corpus';
import { parseQuery, stemTerm, type Term, toTerm } from '../../services/search/normalize';
import { mend, wordsOf } from '../../services/search/typos';
import { splitNarration } from '../../services/text/presentation';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';
import { highlight, searchHadith, searchQuran, type MatchMode } from '../../services/search/search';
import {
  ARABIC_FONT,
  screenPadding,
  spacing,
  touchTarget,
  useColors,
  SERIF_SEMI,
  type,
} from '../../theme';
import { useSearchCorpus, type CorpusState } from './useSearchCorpus';

type Scope = 'all' | 'quran' | 'hadith';
type FeatherName = React.ComponentProps<typeof Feather>['name'];
type CollectionId = HadithCollection['id'];

export interface SearchState {
  query: string;
  topicId?: string;
  scope: Scope;
}

interface SearchScreenProps {
  initial?: SearchState;
  onOpenAyah: (surah: number, ayah: number, state: SearchState) => void;
  onOpenHadith: (
    collection: CollectionId,
    book: number,
    number: number | undefined,
    state: SearchState,
  ) => void;
  onBack: () => void;
}

/** Megabytes per download, shown before the person commits to one. */
const SIZES_MB: Record<string, number> = {
  quran: 3,
  'rus-bukhari': 8,
  'rus-muslim': 3,
  'rus-abudawud': 5,
  'eng-bukhari': 5,
  'eng-muslim': 4,
  'eng-abudawud': 4,
};

type Row =
  | { kind: 'header'; key: string; title: string; total: number; icon: FeatherName }
  | { kind: 'surah'; key: string; number: number }
  | { kind: 'ayah'; key: string; entry: QuranEntry }
  | { kind: 'hadith'; key: string; entry: HadithEntry }
  | { kind: 'more'; key: string; text: string };

/**
 * Search across the Quran and hadith, by words or by topic.
 *
 * Typed words must all be present (forms of a word count); a topic looks for
 * any of its words and lists the hadith books on the subject. Results open
 * the Reader at the ayah or the hadith in its book.
 */
export function SearchScreen({ initial, onOpenAyah, onOpenHadith, onBack }: SearchScreenProps) {
  const { t, language, surahName, versesLabel } = useTranslation();
  const colors = useColors();
  const { selected } = useQuranTranslation();

  const quranLanguage = (selected.editions.translation.language as CorpusLanguage) ?? 'ru';
  const hadithLanguage: CorpusLanguage = language === 'en' ? 'en' : 'ru';
  const corpus = useSearchCorpus(
    ['ru', 'en', 'ky'].includes(quranLanguage) ? quranLanguage : 'ru',
    hadithLanguage,
  );

  const [input, setInput] = useState(initial?.query ?? '');
  const [query, setQuery] = useState(initial?.query ?? '');
  const [topicId, setTopicId] = useState<string | undefined>(initial?.topicId);
  const [scope, setScope] = useState<Scope>(initial?.scope ?? 'all');

  // Search after a short pause in typing, not on every key.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(input), 250);
    return () => clearTimeout(timer);
  }, [input]);

  const topic = SEARCH_TOPICS.find((item) => item.id === topicId);
  const state: SearchState = { query: input, topicId, scope };

  const { terms, mode } = useMemo((): { terms: Term[]; mode: MatchMode } => {
    if (topic) {
      const words = language === 'en' ? topic.wordsEn : topic.wordsRu;
      return {
        terms: words.map(stemTerm).filter((term): term is Term => term !== null),
        mode: 'any',
      };
    }
    return { terms: parseQuery(query), mode: 'all' };
  }, [topic, query, language]);

  // Surahs by number or name: bundled, so they are found with nothing downloaded.
  const surahHits = useMemo(
    () => (topic || scope === 'hadith' ? [] : findSurahs(query, SURAH_NAMES)),
    [topic, scope, query],
  );

  const results = useMemo(() => {
    if (terms.length === 0 && surahHits.length === 0) return null;
    const quran =
      scope !== 'hadith' && corpus.quran ? searchQuran(corpus.quran, terms, mode, 40) : null;
    const hadith: { id: CollectionId; total: number; items: HadithEntry[] }[] = [];
    if (scope !== 'quran') {
      for (const { id } of HADITH_COLLECTIONS) {
        const entries = corpus.hadith[id];
        if (entries) hadith.push({ id, ...searchHadith(entries, terms, mode, 20) });
      }
    }
    return { quran, hadith };
  }, [terms, mode, scope, corpus.quran, corpus.hadith, surahHits.length]);

  const collectionName = (id: CollectionId) => {
    const item = HADITH_COLLECTIONS.find((collection) => collection.id === id);
    return item ? (language === 'en' ? item.nameEn : item.nameRu) : id;
  };
  const bookTitle = (id: CollectionId, book: number) => {
    const meta = HADITH_COLLECTIONS.find((item) => item.id === id)?.books.find(
      (item) => item.number === book,
    );
    if (!meta) return '';
    return language === 'en' ? meta.title : (HADITH_BOOK_TITLES_RU[id]?.[book] ?? meta.title);
  };

  const rows: Row[] = [];
  if (results) {
    if (surahHits.length > 0) {
      rows.push({
        kind: 'header',
        key: 'hs',
        title: t('search.surahs'),
        total: surahHits.length,
        icon: 'list',
      });
      surahHits.forEach((number) => rows.push({ kind: 'surah', key: `s${number}`, number }));
    }
    if (results.quran && terms.length > 0) {
      rows.push({
        kind: 'header',
        key: 'hq',
        title: t('search.quran'),
        total: results.quran.total,
        icon: 'book-open',
      });
      results.quran.items.forEach((entry) =>
        rows.push({ kind: 'ayah', key: `a${entry.surah}:${entry.ayah}`, entry }),
      );
      if (results.quran.total > results.quran.items.length) {
        rows.push({ kind: 'more', key: 'mq', text: t('search.refine') });
      }
    }
    for (const group of terms.length > 0 ? results.hadith : []) {
      rows.push({
        kind: 'header',
        key: `h${group.id}`,
        title: collectionName(group.id),
        total: group.total,
        icon: 'feather',
      });
      group.items.forEach((entry) =>
        rows.push({ kind: 'hadith', key: `${group.id}${entry.number}`, entry }),
      );
      if (group.total > group.items.length) {
        rows.push({ kind: 'more', key: `m${group.id}`, text: t('search.refine') });
      }
    }
  }

  // Nothing found: perhaps a slip of the finger. Offered, not done unasked.
  const empty = results !== null && rows.length === 0 && !topic;
  const mended = useMemo(() => {
    if (!empty || !corpus.quran) return null;
    const known = wordsOf(corpus.quran.map((entry) => entry.search));
    const better = mend(query, known, (word) => toTerm(word)?.value ?? word);
    return better === query ? null : better;
  }, [empty, corpus.quran, query]);

  const renderSnippet = (text: string, rtl = false, max = 260) => {
    // Start a little before the first match, so long hadith show the hit.
    const pieces = highlight(text, terms);
    const firstHit = pieces.findIndex((piece) => piece.hit);
    let start = 0;
    if (firstHit > 24 && text.length > max) start = Math.max(0, firstHit - 12);
    let length = 0;
    const visible: typeof pieces = [];
    for (const piece of pieces.slice(start)) {
      if (length > max) break;
      visible.push(piece);
      length += piece.text.length;
    }
    const Line = rtl ? ArabicText : Text;
    return (
      <Line
        style={[
          rtl ? styles.arabicSnippet : styles.snippet,
          { color: rtl ? colors.textPrimary : colors.textSecondary },
        ]}
      >
        {start > 0 ? '… ' : ''}
        {visible.map((piece, index) =>
          piece.hit ? (
            <Text
              key={index}
              style={[
                styles.hit,
                { color: colors.textPrimary, backgroundColor: colors.accentSoft },
              ]}
            >
              {piece.text}
            </Text>
          ) : (
            piece.text
          ),
        )}
        {length > max ? ' …' : ''}
      </Line>
    );
  };

  const renderRow = ({ item }: { item: Row }) => {
    if (item.kind === 'header') {
      return (
        <View style={styles.sectionRow}>
          <Feather name={item.icon} size={16} color={colors.accent} />
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {item.title} · {item.total}
          </Text>
        </View>
      );
    }
    if (item.kind === 'surah') {
      const summary = SURAH_INDEX[item.number - 1];
      return (
        <Tap
          onPress={() => onOpenAyah(item.number, 1, state)}
          accessibilityRole="button"
          radius={14}
          style={styles.surahRow}
        >
          <View style={[styles.surahNumber, { backgroundColor: colors.accentSoft }]}>
            <Text style={[type.caption, styles.tabular, { color: colors.accent }]}>
              {item.number}
            </Text>
          </View>
          <View style={styles.surahText}>
            <Text style={[type.body, { color: colors.textPrimary }]} numberOfLines={1}>
              {surahName(summary)}
            </Text>
            <Text style={[type.small, { color: colors.textSecondary }]}>
              {versesLabel(summary.versesCount)}
            </Text>
          </View>
          <ArabicText inline style={[styles.surahArabic, { color: colors.textPrimary }]}>
            {summary.arabicName}
          </ArabicText>
        </Tap>
      );
    }
    if (item.kind === 'more') {
      return <Text style={[styles.more, { color: colors.textSecondary }]}>{item.text}</Text>;
    }
    if (item.kind === 'ayah') {
      const { entry } = item;
      const summary = SURAH_INDEX[entry.surah - 1];
      return (
        <Tap
          onPress={() => onOpenAyah(entry.surah, entry.ayah, state)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.result,
            { borderColor: colors.divider },
            pressed && { backgroundColor: colors.verseSelected },
          ]}
        >
          <Text style={[styles.ref, { color: colors.accent }]}>
            {summary ? surahName(summary) : ''} · {entry.surah}:{entry.ayah}
          </Text>
          {renderSnippet(entry.arabic, true, 120)}
          {renderSnippet(entry.translation)}
        </Tap>
      );
    }
    const { entry } = item;
    return (
      <Tap
        onPress={() => onOpenHadith(entry.collection, entry.book, entry.number, state)}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.result,
          { borderColor: colors.divider },
          pressed && { backgroundColor: colors.verseSelected },
        ]}
      >
        <Text style={[styles.ref, { color: colors.accent }]}>
          № {entry.number} · {bookTitle(entry.collection, entry.book)}
        </Text>
        {/* The report, not the chain of narrators before it. */}
        {renderSnippet(splitNarration(entry.text).body)}
      </Tap>
    );
  };

  const nothingStored =
    corpus.quranState !== 'ready' &&
    HADITH_COLLECTIONS.every(({ id }) => corpus.hadithState[id] !== 'ready');

  const downloads = (
    <View style={[styles.downloads, { backgroundColor: colors.verseSelected }]}>
      <Text style={[styles.downloadsTitle, { color: colors.textPrimary }]}>
        {t('search.downloadsTitle')}
      </Text>
      <Text style={[styles.downloadsNote, { color: colors.textSecondary }]}>
        {t('search.downloadsNote')}
      </Text>
      <DownloadRow
        label={t('search.quranText')}
        size={SIZES_MB.quran}
        state={corpus.quranState}
        onPress={corpus.downloadQuran}
      />
      {HADITH_COLLECTIONS.map(({ id }) => (
        <DownloadRow
          key={id}
          label={collectionName(id)}
          size={SIZES_MB[`${hadithLanguage === 'en' ? 'eng' : 'rus'}-${id}`] ?? 5}
          state={corpus.hadithState[id]}
          onPress={() => corpus.downloadHadith(id)}
        />
      ))}
    </View>
  );

  const allReady =
    corpus.quranState === 'ready' &&
    HADITH_COLLECTIONS.every(({ id }) => corpus.hadithState[id] === 'ready');

  const header = (
    <View>
      {topic && (
        <TopicHeader
          topic={topic}
          language={language}
          bookTitle={bookTitle}
          collectionName={collectionName}
          onOpenBook={(collection, book) => onOpenHadith(collection, book, undefined, state)}
          onClear={() => setTopicId(undefined)}
        />
      )}
      {results && rows.length === 0 && !nothingStored && (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>{t('search.nothing')}</Text>
      )}
      {results && rows.length === 0 && mended && (
        <Tap
          onPress={() => setInput(mended)}
          accessibilityRole="button"
          radius={20}
          style={styles.mended}
        >
          <Text style={[styles.empty, { color: colors.accent }]}>
            {t('search.didYouMean', { words: mended })}
          </Text>
        </Tap>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.bar}>
        <Tap
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={styles.back}
        >
          <Feather name="chevron-left" size={24} color={colors.textSecondary} />
        </Tap>
        <View style={[styles.inputWrap, { backgroundColor: colors.verseSelected }]}>
          <Feather name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={input}
            onChangeText={(value) => {
              setInput(value);
              if (value) setTopicId(undefined);
            }}
            placeholder={t('search.placeholder')}
            placeholderTextColor={colors.textSecondary}
            autoFocus={!initial}
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.input, { color: colors.textPrimary }]}
          />
          {input.length > 0 && (
            <Tap
              onPress={() => setInput('')}
              accessibilityRole="button"
              accessibilityLabel={t('reader.close')}
              hitSlop={8}
            >
              <Feather name="x" size={18} color={colors.textSecondary} />
            </Tap>
          )}
        </View>
      </View>

      <View style={styles.scopes}>
        {(['all', 'quran', 'hadith'] as const).map((option) => {
          const active = option === scope;
          return (
            <Tap
              key={option}
              onPress={() => setScope(option)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.scope,
                {
                  borderColor: active ? colors.accent : 'transparent',
                  backgroundColor: active ? colors.accent : colors.surface,
                },
              ]}
            >
              <Text
                style={[styles.scopeText, { color: active ? colors.onAccent : colors.textPrimary }]}
              >
                {t(`search.scope.${option}` as const)}
              </Text>
            </Tap>
          );
        })}
      </View>

      {results ? (
        <FlatList
          // Distinct keys: the topic grid has two columns, the results one, and
          // React Native refuses to change a list's columns in place.
          key="results"
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={renderRow}
          ListHeaderComponent={header}
          ListFooterComponent={
            nothingStored && terms.length > 0 ? (
              <>
                <Text style={[styles.needTexts, { color: colors.textSecondary }]}>
                  {t('search.needTexts')}
                </Text>
                {downloads}
              </>
            ) : null
          }
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={12}
        />
      ) : (
        <FlatList
          key="topics"
          data={SEARCH_TOPICS}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.topicRow}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.sectionRow}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                {t('search.topics')}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Tap
              onPress={() => {
                setTopicId(item.id);
                setInput('');
              }}
              accessibilityRole="button"
              radius={20}
              style={[styles.topic, { backgroundColor: colors.surface }]}
            >
              <Feather name={item.icon} size={18} color={colors.accent} />
              <Text style={[styles.topicText, { color: colors.textPrimary }]} numberOfLines={2}>
                {topicTitle(item, language)}
              </Text>
            </Tap>
          )}
          ListFooterComponent={allReady ? null : downloads}
        />
      )}
    </SafeAreaView>
  );
}

function DownloadRow({
  label,
  size,
  state,
  onPress,
}: {
  label: string;
  size: number;
  state: CorpusState;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();

  return (
    <View style={styles.downloadRow}>
      <Text style={[styles.downloadLabel, { color: colors.textPrimary }]}>{label}</Text>
      {state === 'ready' ? (
        <Feather name="check" size={18} color={colors.accent} />
      ) : state === 'loading' ? (
        <ActivityIndicator size="small" color={colors.textSecondary} />
      ) : (
        <Tap
          onPress={onPress}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.downloadButton,
            { borderColor: colors.accent },
            pressed && { opacity: 0.6 },
          ]}
        >
          <Feather name="download" size={14} color={colors.accent} />
          <Text style={[styles.downloadButtonText, { color: colors.accent }]}>
            {state === 'error' ? t('reader.retry') : t('search.mb', { n: size })}
          </Text>
        </Tap>
      )}
    </View>
  );
}

function TopicHeader({
  topic,
  language,
  bookTitle,
  collectionName,
  onOpenBook,
  onClear,
}: {
  topic: SearchTopic;
  language: 'ru' | 'ky' | 'en';
  bookTitle: (id: CollectionId, book: number) => string;
  collectionName: (id: CollectionId) => string;
  onOpenBook: (collection: CollectionId, book: number) => void;
  onClear: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();

  return (
    <View style={[styles.topicHeader, { backgroundColor: colors.verseSelected }]}>
      <View style={styles.topicHeaderRow}>
        <Feather name={topic.icon} size={20} color={colors.accent} />
        <Text style={[styles.topicTitle, { color: colors.textPrimary }]}>
          {topicTitle(topic, language)}
        </Text>
        <Tap onPress={onClear} hitSlop={8} accessibilityRole="button">
          <Feather name="x" size={18} color={colors.textSecondary} />
        </Tap>
      </View>
      {topic.books.length > 0 && (
        <>
          <Text style={[styles.topicBooksLabel, { color: colors.textSecondary }]}>
            {t('search.topicBooks')}
          </Text>
          {topic.books.map(({ collection, book }) => (
            <Tap
              key={`${collection}${book}`}
              onPress={() => onOpenBook(collection, book)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.topicBook, pressed && { opacity: 0.6 }]}
            >
              <Feather name="book-open" size={15} color={colors.accent} />
              <Text style={[styles.topicBookText, { color: colors.textPrimary }]}>
                {collectionName(collection)} · {bookTitle(collection, book)}
              </Text>
            </Tap>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: screenPadding,
    paddingLeft: screenPadding - spacing.md,
    paddingTop: spacing.xs,
  },
  back: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    height: 46,
  },
  // No browser focus frame on the web build; the field's own fill shows it.
  input: { flex: 1, fontSize: 17, paddingVertical: 0, outlineWidth: 0 },
  scopes: {
    flexDirection: 'row',
    columnGap: spacing.sm,
    paddingHorizontal: screenPadding,
    paddingVertical: spacing.md,
  },
  scope: {
    minHeight: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  scopeText: { fontSize: 15 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 60,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  surahNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabular: { fontVariant: ['tabular-nums'] },
  surahText: { flex: 1 },
  surahArabic: { fontFamily: ARABIC_FONT, fontSize: 22, lineHeight: 40 },
  needTexts: { fontSize: 17, lineHeight: 24, marginTop: spacing.lg },
  more: { fontSize: 15, lineHeight: 21, paddingVertical: spacing.sm, textAlign: 'center' },
  mended: { alignSelf: 'center', minHeight: 48, justifyContent: 'center' },
  empty: { fontSize: 17, lineHeight: 26, textAlign: 'center', marginTop: spacing.xl },
  result: {
    paddingVertical: spacing.md,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 10,
    rowGap: 6,
  },
  ref: { fontSize: 15, fontWeight: '600' },
  snippet: { fontSize: 17, lineHeight: 26 },
  arabicSnippet: {
    fontFamily: ARABIC_FONT,
    fontSize: 22,
    lineHeight: 42,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  hit: { fontWeight: '600', borderRadius: 4 },
  topicRow: { columnGap: spacing.sm },
  topic: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    borderRadius: 20,
    padding: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 60,
  },
  topicText: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '400' },
  downloads: { borderRadius: 18, padding: spacing.md, marginTop: spacing.md, rowGap: spacing.sm },
  downloadsTitle: { fontSize: 17, fontWeight: '600' },
  downloadsNote: { fontSize: 15, lineHeight: 21 },
  downloadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  downloadLabel: { fontSize: 17, flex: 1 },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    height: 32,
  },
  downloadButtonText: { fontSize: 15, fontWeight: '600' },
  topicHeader: { borderRadius: 18, padding: spacing.md, marginBottom: spacing.sm, rowGap: 6 },
  topicHeaderRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm },
  topicTitle: { flex: 1, fontFamily: SERIF_SEMI, fontSize: 17 },
  topicBooksLabel: { fontSize: 15, marginTop: 4 },
  topicBook: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm, minHeight: 36 },
  topicBookText: { fontSize: 15, flex: 1 },
});
