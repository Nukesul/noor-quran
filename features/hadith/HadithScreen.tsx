import Feather from '@expo/vector-icons/Feather';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Share, StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';

import { BackButton } from '../../components/BackButton';
import { SafeArea } from '../../components/SafeArea';
import { TopicTiles } from '../../components/TopicTiles';
import { topicTitle, SEARCH_TOPICS } from '../../constants/searchTopics';
import { HadithOfDay } from './HadithOfDay';
import { HadithText } from './HadithText';
import { hadithStudyId } from '../../services/study/queue';
import { isShortHadith } from '../../services/study/shortHadith';
import { useScreenEdges } from '../../components/TabBar';
import { HADITH_BOOK_TITLES_RU } from '../../constants/hadithBookTitlesRu';
import {
  HADITH_COLLECTIONS,
  type HadithBook,
  type HadithCollection,
} from '../../constants/hadithCollections';
import { useTranslation } from '../../locales';
import { loadHadithBook, type Hadith } from '../../services/hadith/hadithService';
import {
  ARABIC_FONT,
  SERIF_SEMI,
  screenPadding,
  spacing,
  typography,
  useColors,
} from '../../theme';

interface HadithScreenProps {
  collectionId?: HadithCollection['id'];
  book?: number;
  /** Hadith number to scroll to and mark. */
  focus?: number;
  onOpenCollection: (id: HadithCollection['id']) => void;
  onOpenBook: (book: number) => void;
  /** Opens the study screen for a short hadith, by its study id. */
  onStudy: (id: string) => void;
  /** Absent at the root of the Hadith tab. */
  onBack?: () => void;
  /** The hadith of the day, opened in its book. */
  onOpenHadithAt?: (collection: 'bukhari', book: number, number: number) => void;
  /** A question for the helper: it answers what the hadiths and the Quran say on a topic. */
  onAsk?: (question: string) => void;
}

/** How many topics are offered before the rest is asked for: the ones looked for most. */
const FIRST_TOPICS = 6;

/** Collections → books → hadiths, one screen with three depths. */
export function HadithScreen(props: HadithScreenProps) {
  const { collectionId, book } = props;
  const collection = HADITH_COLLECTIONS.find((item) => item.id === collectionId);

  if (collection && book !== undefined) {
    return <BookView {...props} collection={collection} book={book} />;
  }
  if (collection) return <CollectionView {...props} collection={collection} />;
  return <CollectionsView {...props} />;
}

function useCollectionName() {
  const { language } = useTranslation();
  return (collection: HadithCollection) =>
    language === 'en' ? collection.nameEn : collection.nameRu;
}

/** A book's title in the interface language; the dataset's English otherwise. */
function useBookTitle() {
  const { language } = useTranslation();
  return (collection: HadithCollection, book: HadithBook | undefined) => {
    if (!book) return '';
    if (language === 'en') return book.title;
    return HADITH_BOOK_TITLES_RU[collection.id]?.[book.number] ?? book.title;
  };
}

function CollectionsView({
  onOpenCollection,
  onBack,
  onOpenHadithAt,
  onAsk,
  onStudy,
}: HadithScreenProps) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const nameOf = useCollectionName();
  const [all, setAll] = useState(false);

  return (
    <SafeArea edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />}
      <FlatList
        data={HADITH_COLLECTIONS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.content, !onBack && styles.rootContent]}
        ListHeaderComponent={
          <>
            <Text style={[styles.heading, { color: colors.textPrimary }]}>{t('hadith.title')}</Text>
            {onOpenHadithAt && <HadithOfDay onOpen={onOpenHadithAt} onStudy={onStudy} />}
            {/* Topics first: most people look for "patience" or "prayer", not for a book. */}
            {onAsk && (
              <>
                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
                  {t('hadith.topics')}
                </Text>
                <TopicTiles
                  topics={all ? SEARCH_TOPICS : SEARCH_TOPICS.slice(0, FIRST_TOPICS)}
                  onOpen={(topic) => onAsk(t('hadith.ask', { topic: topicTitle(topic, language) }))}
                />
                {!all && (
                  <Tap
                    onPress={() => setAll(true)}
                    accessibilityRole="button"
                    radius={14}
                    style={styles.allTopics}
                  >
                    <Text style={[styles.allText, { color: colors.accent }]}>
                      {t('hadith.allTopics', { n: SEARCH_TOPICS.length })}
                    </Text>
                  </Tap>
                )}
              </>
            )}
            <Text
              style={[styles.sectionLabel, styles.topicsLabel, { color: colors.textSecondary }]}
            >
              {t('hadith.collections')}
            </Text>
          </>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => {
          return (
            <Tap
              onPress={() => onOpenCollection(item.id)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.collectionRow, pressed && styles.pressed]}
            >
              <View style={styles.collectionText}>
                <Text style={[styles.collectionName, { color: colors.textPrimary }]}>
                  {nameOf(item)}
                </Text>
                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  {t('hadith.collectionMeta', { books: item.books.length })}
                </Text>
              </View>
              <ArabicText inline style={[styles.collectionArabic, { color: colors.textPrimary }]}>
                {item.nameAr}
              </ArabicText>
            </Tap>
          );
        }}
        ListFooterComponent={
          <>
            <Text style={[styles.footnote, { color: colors.textSecondary }]}>
              {t('hadith.sourceNote')}
            </Text>
          </>
        }
      />
    </SafeArea>
  );
}

function CollectionView({
  collection,
  onOpenBook,
  onBack,
}: HadithScreenProps & { collection: HadithCollection }) {
  const { t } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const nameOf = useCollectionName();
  const titleOf = useBookTitle();

  return (
    <SafeArea edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />}
      <FlatList
        data={collection.books}
        keyExtractor={(item) => String(item.number)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Text style={[styles.heading, { color: colors.textPrimary }]}>
              {nameOf(collection)}
            </Text>
            <ArabicText inline style={[styles.collectionArabic, { color: colors.textPrimary }]}>
              {collection.nameAr}
            </ArabicText>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <Tap
            onPress={() => onOpenBook(item.number)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.bookRow, pressed && styles.pressed]}
          >
            <Text style={[styles.bookNumber, { color: colors.accent }]}>{item.number}</Text>
            <View style={styles.bookText}>
              <Text style={[styles.bookTitle, { color: colors.textPrimary }]}>
                {titleOf(collection, item)}
              </Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {t('hadith.range', { first: item.first, last: item.last })}
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textSecondary} />
          </Tap>
        )}
      />
    </SafeArea>
  );
}

function BookView(props: HadithScreenProps & { collection: HadithCollection; book: number }) {
  const { collection, book, focus, onStudy, onBack } = props;
  const { t, language } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const nameOf = useCollectionName();
  const meta = collection.books.find((item) => item.number === book);
  const titleOf = useBookTitle();

  const [hadiths, setHadiths] = useState<Hadith[] | null>(null);
  const listRef = useRef<FlatList<Hadith>>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    loadHadithBook(collection.id, book, language === 'en' ? 'eng' : 'rus', controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setHadiths(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [collection.id, book, language, attempt]);

  // Opened from search: bring the hadith into view once the book has loaded.
  useEffect(() => {
    if (!hadiths || focus === undefined) return;
    const index = hadiths.findIndex((item) => item.number === focus);
    if (index < 0) return;
    // Far into a long book the first jump lands on estimated heights; the
    // items around it are measured once drawn, so jumping again lands exactly.
    const timers = [150, 500, 1000].map((delay) =>
      setTimeout(
        () => listRef.current?.scrollToIndex({ index, viewPosition: 0, animated: false }),
        delay,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [hadiths, focus]);

  const sourceOf = useCallback(
    (hadith: Hadith) => `${nameOf(collection)}, ${hadith.number}`,
    [collection, nameOf],
  );

  const renderItem = useCallback(
    ({ item }: { item: Hadith }) => (
      <HadithCard
        hadith={item}
        source={sourceOf(item)}
        focused={item.number === focus}
        // Only short hadiths are learned; long ones are read.
        studyId={
          isShortHadith(item.arabic) ? hadithStudyId(collection.id, book, item.number) : undefined
        }
        onStudy={onStudy}
      />
    ),
    [sourceOf, onStudy, focus, collection.id, book],
  );

  return (
    <SafeArea edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />}
      {hadiths ? (
        <FlatList
          ref={listRef}
          onScrollToIndexFailed={({ index, averageItemLength }) => {
            listRef.current?.scrollToOffset({ offset: index * averageItemLength, animated: false });
            setTimeout(
              () => listRef.current?.scrollToIndex({ index, viewPosition: 0, animated: false }),
              120,
            );
          }}
          data={hadiths}
          keyExtractor={(item) => String(item.number)}
          renderItem={renderItem}
          contentContainerStyle={styles.content}
          initialNumToRender={6}
          windowSize={7}
          ListHeaderComponent={
            <View style={styles.headerBlock}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {nameOf(collection)} · {t('hadith.book', { n: book })}
              </Text>
              <Text style={[styles.heading, { color: colors.textPrimary }]}>
                {titleOf(collection, meta)}
              </Text>
            </View>
          }
        />
      ) : (
        <View style={styles.centered}>
          {error ? (
            <>
              <Text style={[styles.intro, { color: colors.textSecondary }]}>
                {t('hadith.loadError')}
              </Text>
              <Tap onPress={() => setAttempt((n) => n + 1)} style={styles.retry}>
                <Text style={[styles.retryText, { color: colors.textPrimary }]}>
                  {t('reader.retry')}
                </Text>
              </Tap>
            </>
          ) : (
            <ActivityIndicator color={colors.textSecondary} />
          )}
        </View>
      )}
    </SafeArea>
  );
}

const HadithCard = memo(function HadithCard({
  hadith,
  source,
  focused,
  studyId,
  onStudy,
}: {
  hadith: Hadith;
  source: string;
  /** The one opened from search: outlined so the eye lands on it. */
  focused?: boolean;
  /** Set for short hadiths only. */
  studyId?: string;
  onStudy: (id: string) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(timer);
  }, [copied]);

  const shareText = `${hadith.translation}\n\n— ${source}`;
  const tap = () => void Haptics.selectionAsync().catch(() => undefined);

  return (
    <View
      style={[
        styles.card,
        { borderColor: colors.divider },
        focused && { borderColor: colors.accent, borderWidth: 1.5 },
      ]}
    >
      <View style={styles.cardHead}>
        <View style={[styles.numberChip, { backgroundColor: colors.accentSoft }]}>
          <Text style={[styles.numberText, { color: colors.accent }]}>№ {hadith.number}</Text>
        </View>
        {hadith.grades.slice(0, 1).map((grade) => (
          <Text key={grade.name} style={[styles.grade, { color: colors.textSecondary }]}>
            {grade.grade} · {grade.name}
          </Text>
        ))}
      </View>

      <HadithText selectable hadith={hadith} />

      <View style={styles.actions}>
        <Action
          icon={copied ? 'check' : 'copy'}
          label={copied ? t('reader.copied') : t('reader.toolbar.copy')}
          onPress={() => {
            tap();
            void Clipboard.setStringAsync(shareText).then(() => setCopied(true));
          }}
        />
        <Action
          icon="share-2"
          label={t('reader.toolbar.share')}
          onPress={() => {
            tap();
            void Share.share({ message: shareText }).catch(() => undefined);
          }}
        />
        {studyId && (
          <Action
            icon="target"
            label={t('study.learn')}
            onPress={() => {
              tap();
              onStudy(studyId);
            }}
          />
        )}
      </View>
    </View>
  );
});

function Action({
  icon,
  label,
  onPress,
}: {
  icon: 'copy' | 'check' | 'share-2' | 'target';
  label: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: colors.verseSelected }]}
    >
      <Feather name={icon} size={19} color={colors.textSecondary} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.actionText, { color: colors.textSecondary }]}
      >
        {label}
      </Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl },
  heading: { ...typography.surahName, marginBottom: spacing.xs },
  intro: { fontSize: 15, lineHeight: 22, marginBottom: spacing.lg, textAlign: 'left' },
  label: { fontSize: 15, lineHeight: 21, marginBottom: spacing.xs },
  headerBlock: { marginBottom: spacing.lg },
  pressed: { opacity: 0.7 },
  rootContent: { paddingTop: spacing.lg },
  sectionLabel: {
    fontFamily: SERIF_SEMI,
    fontSize: 17,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  topicsLabel: { marginTop: spacing.lg },
  collectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 72,
    paddingVertical: spacing.sm,
  },
  collectionText: { flex: 1, rowGap: 2 },
  allTopics: { minHeight: 48, justifyContent: 'center' },
  allText: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  collectionName: { fontFamily: SERIF_SEMI, fontSize: 20, lineHeight: 26, flexShrink: 1 },
  collectionArabic: { fontFamily: ARABIC_FONT, fontSize: 24, lineHeight: 46 },
  meta: { fontSize: 15, lineHeight: 20 },
  footnote: { fontSize: 15, lineHeight: 20, marginTop: spacing.md },
  separator: { height: 4 },
  bookRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md, minHeight: 60 },
  bookNumber: { width: 28, fontSize: 15, fontWeight: '600' },
  bookText: { flex: 1, paddingVertical: spacing.sm },
  bookTitle: { fontSize: 17, lineHeight: 23 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: screenPadding },
  retry: { minHeight: 48, justifyContent: 'center' },
  retryText: { fontSize: 17, fontWeight: '600' },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm, flexWrap: 'wrap' },
  numberChip: { borderRadius: 10, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  numberText: { fontSize: 14, fontWeight: '600' },
  grade: { fontSize: 15 },
  actions: { flexDirection: 'row', marginTop: spacing.sm, marginHorizontal: -spacing.xs },
  // The icon over its word, as under an ayah: side by side the three ran into each other.
  action: {
    flex: 1,
    minHeight: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: 4,
    paddingHorizontal: 4,
  },
  actionText: { fontSize: 15, lineHeight: 20 },
});
