import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HADITH_BOOK_TITLES_RU } from '../../constants/hadithBookTitlesRu';
import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { SEARCH_TOPICS, type SearchTopic } from '../../constants/searchTopics';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import type { CorpusLanguage, HadithEntry, QuranEntry } from '../../services/search/corpus';
import { parseQuery, toTerm, type Term } from '../../services/search/normalize';
import { splitNarration } from '../../services/text/presentation';
import { highlight, searchHadith, searchQuran, type MatchMode } from '../../services/search/search';
import {
  ARABIC_FONT,
  screenPadding,
  spacing,
  touchTarget,
  useColors,
  SERIF_SEMI,
} from '../../theme';
import { useSearchCorpus, type CorpusState } from './useSearchCorpus';

type Scope = 'all' | 'quran' | 'hadith';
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
  | { kind: 'header'; key: string; title: string; total: number }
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
  const { t, language, surahName } = useTranslation();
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
        terms: words.map(toTerm).filter((term): term is Term => term !== null),
        mode: 'any',
      };
    }
    return { terms: parseQuery(query), mode: 'all' };
  }, [topic, query, language]);

  const results = useMemo(() => {
    if (terms.length === 0) return null;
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
  }, [terms, mode, scope, corpus.quran, corpus.hadith]);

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
    if (results.quran) {
      rows.push({
        kind: 'header',
        key: 'hq',
        title: t('search.quran'),
        total: results.quran.total,
      });
      results.quran.items.forEach((entry) =>
        rows.push({ kind: 'ayah', key: `a${entry.surah}:${entry.ayah}`, entry }),
      );
      if (results.quran.total > results.quran.items.length) {
        rows.push({ kind: 'more', key: 'mq', text: t('search.refine') });
      }
    }
    for (const group of results.hadith) {
      rows.push({
        kind: 'header',
        key: `h${group.id}`,
        title: collectionName(group.id),
        total: group.total,
      });
      group.items.forEach((entry) =>
        rows.push({ kind: 'hadith', key: `${group.id}${entry.number}`, entry }),
      );
      if (group.total > group.items.length) {
        rows.push({ kind: 'more', key: `m${group.id}`, text: t('search.refine') });
      }
    }
  }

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
    return (
      <Text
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
      </Text>
    );
  };

  const renderRow = ({ item }: { item: Row }) => {
    if (item.kind === 'header') {
      return (
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {item.title} · {item.total}
        </Text>
      );
    }
    if (item.kind === 'more') {
      return <Text style={[styles.more, { color: colors.textSecondary }]}>{item.text}</Text>;
    }
    if (item.kind === 'ayah') {
      const { entry } = item;
      const summary = SURAH_INDEX[entry.surah - 1];
      return (
        <Pressable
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
        </Pressable>
      );
    }
    const { entry } = item;
    return (
      <Pressable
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
      </Pressable>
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
      {results && nothingStored && downloads}
      {results && rows.length === 0 && !nothingStored && (
        <Text style={[styles.empty, { color: colors.textSecondary }]}>{t('search.nothing')}</Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.bar}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={styles.back}
        >
          <Feather name="chevron-left" size={24} color={colors.textSecondary} />
        </Pressable>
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
            <Pressable
              onPress={() => setInput('')}
              accessibilityRole="button"
              accessibilityLabel={t('reader.close')}
              hitSlop={8}
            >
              <Feather name="x" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.scopes}>
        {(['all', 'quran', 'hadith'] as const).map((option) => {
          const active = option === scope;
          return (
            <Pressable
              key={option}
              onPress={() => setScope(option)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.scope,
                {
                  borderColor: active ? colors.textPrimary : colors.divider,
                  backgroundColor: active ? colors.verseSelected : 'transparent',
                },
              ]}
            >
              <Text style={[styles.scopeText, { color: colors.textPrimary }]}>
                {t(`search.scope.${option}` as const)}
              </Text>
            </Pressable>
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
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              {t('search.topics')}
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                setTopicId(item.id);
                setInput('');
              }}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.topic,
                { backgroundColor: colors.verseSelected },
                pressed && { opacity: 0.7 },
              ]}
            >
              <Feather name={item.icon} size={18} color={colors.accent} />
              <Text style={[styles.topicText, { color: colors.textPrimary }]} numberOfLines={2}>
                {language === 'en' ? item.titleEn : item.titleRu}
              </Text>
            </Pressable>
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
        <Pressable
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
        </Pressable>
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
  language: string;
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
          {language === 'en' ? topic.titleEn : topic.titleRu}
        </Text>
        <Pressable onPress={onClear} hitSlop={8} accessibilityRole="button">
          <Feather name="x" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
      {topic.books.length > 0 && (
        <>
          <Text style={[styles.topicBooksLabel, { color: colors.textSecondary }]}>
            {t('search.topicBooks')}
          </Text>
          {topic.books.map(({ collection, book }) => (
            <Pressable
              key={`${collection}${book}`}
              onPress={() => onOpenBook(collection, book)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.topicBook, pressed && { opacity: 0.6 }]}
            >
              <Feather name="book-open" size={15} color={colors.accent} />
              <Text style={[styles.topicBookText, { color: colors.textPrimary }]}>
                {collectionName(collection)} · {bookTitle(collection, book)}
              </Text>
            </Pressable>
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
  input: { flex: 1, fontSize: 17, paddingVertical: 0 },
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
  sectionTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  more: { fontSize: 14, lineHeight: 20, paddingVertical: spacing.sm, textAlign: 'center' },
  empty: { fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: spacing.xl },
  result: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.md,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: 10,
    rowGap: 6,
  },
  ref: { fontSize: 14, fontWeight: '600' },
  snippet: { fontSize: 16, lineHeight: 24 },
  arabicSnippet: {
    fontFamily: ARABIC_FONT,
    fontSize: 22,
    lineHeight: 42,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  hit: { fontWeight: '700', borderRadius: 4 },
  topicRow: { columnGap: spacing.sm },
  topic: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 60,
  },
  topicText: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '500' },
  downloads: { borderRadius: 18, padding: spacing.md, marginTop: spacing.md, rowGap: spacing.sm },
  downloadsTitle: { fontSize: 16, fontWeight: '600' },
  downloadsNote: { fontSize: 14, lineHeight: 20 },
  downloadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  downloadLabel: { fontSize: 16, flex: 1 },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    height: 32,
  },
  downloadButtonText: { fontSize: 14, fontWeight: '600' },
  topicHeader: { borderRadius: 18, padding: spacing.md, marginBottom: spacing.sm, rowGap: 6 },
  topicHeaderRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm },
  topicTitle: { flex: 1, fontFamily: SERIF_SEMI, fontSize: 18 },
  topicBooksLabel: { fontSize: 13, marginTop: 4 },
  topicBook: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm, minHeight: 36 },
  topicBookText: { fontSize: 15, flex: 1 },
});
