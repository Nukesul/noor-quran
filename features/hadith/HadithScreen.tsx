import Feather from '@expo/vector-icons/Feather';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnnotatedText } from '../../components/AnnotatedText';
import { BackButton } from '../../components/BackButton';
import { SEARCH_TOPICS } from '../../constants/searchTopics';
import { DailyHadithCard } from './DailyHadithCard';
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
import { hadithMatn, loadHadithBook, type Hadith } from '../../services/hadith/hadithService';
import { LONG_CHAIN, splitNarration } from '../../services/text/presentation';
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
  /** The hadith of the day, opened in its book. Root of the tab only. */
  onOpenHadithAt?: (collection: 'bukhari', book: number, number: number) => void;
  /** A topic, opened as a search. Root of the tab only. */
  onOpenTopic?: (topicId: string) => void;
}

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
  onOpenTopic,
  onStudy,
}: HadithScreenProps) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const nameOf = useCollectionName();

  return (
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
      {onBack && <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />}
      <FlatList
        data={HADITH_COLLECTIONS}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.content, !onBack && styles.rootContent]}
        ListHeaderComponent={
          <>
            <Text style={[styles.heading, { color: colors.textPrimary }]}>{t('hadith.title')}</Text>
            {onOpenHadithAt && <DailyHadithCard onOpen={onOpenHadithAt} onStudy={onStudy} />}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
              {t('hadith.collections')}
            </Text>
          </>
        }
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.divider }]} />
        )}
        renderItem={({ item }) => {
          const total = item.books[item.books.length - 1]?.last ?? 0;
          return (
            <Pressable
              onPress={() => onOpenCollection(item.id)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.collectionRow, pressed && styles.pressed]}
            >
              <View style={styles.collectionText}>
                <Text style={[styles.collectionName, { color: colors.textPrimary }]}>
                  {nameOf(item)}
                </Text>
                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  {t('hadith.collectionMeta', { books: item.books.length, hadiths: total })}
                </Text>
              </View>
              <Text style={[styles.collectionArabic, { color: colors.textPrimary }]}>
                {item.nameAr}
              </Text>
            </Pressable>
          );
        }}
        ListFooterComponent={
          <>
            {onOpenTopic && (
              <>
                <Text
                  style={[styles.sectionLabel, styles.topicsLabel, { color: colors.textSecondary }]}
                >
                  {t('hadith.topics')}
                </Text>
                <View style={styles.topics}>
                  {SEARCH_TOPICS.map((topic) => (
                    <Pressable
                      key={topic.id}
                      onPress={() => onOpenTopic(topic.id)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.topic,
                        { backgroundColor: colors.surface },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Feather name={topic.icon} size={14} color={colors.accent} />
                      <Text style={[styles.topicText, { color: colors.textPrimary }]}>
                        {language === 'en' ? topic.titleEn : topic.titleRu}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
            <Text style={[styles.footnote, { color: colors.textSecondary }]}>
              {t('hadith.sourceNote')}
            </Text>
          </>
        }
      />
    </SafeAreaView>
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
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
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
            <Text style={[styles.collectionArabic, { color: colors.textPrimary }]}>
              {collection.nameAr}
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.divider }]} />
        )}
        renderItem={({ item }) => (
          <Pressable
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
          </Pressable>
        )}
      />
    </SafeAreaView>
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
    <SafeAreaView edges={edges} style={[styles.container, { backgroundColor: colors.background }]}>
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
              <Pressable onPress={() => setAttempt((n) => n + 1)} style={styles.retry}>
                <Text style={[styles.retryText, { color: colors.textPrimary }]}>
                  {t('reader.retry')}
                </Text>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator color={colors.textSecondary} />
          )}
        </View>
      )}
    </SafeAreaView>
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
  const [showArabic, setShowArabic] = useState(false);
  const [showChain, setShowChain] = useState(false);

  // The report first; the chain of narrators before it is kept, but a long
  // one is folded so the words of the hadith are not lost under ten names.
  const { chain, body } = splitNarration(hadith.translation);
  const longChain = chain.length > LONG_CHAIN;
  const arabicMatn = hadith.arabic ? hadithMatn(hadith.arabic) : '';
  const arabicChain =
    arabicMatn && arabicMatn !== hadith.arabic
      ? hadith.arabic.slice(0, hadith.arabic.length - arabicMatn.length).trim()
      : '';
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

      {!!chain &&
        (longChain ? (
          <Pressable
            onPress={() => setShowChain((value) => !value)}
            accessibilityRole="button"
            style={styles.chainToggle}
          >
            <Feather name="git-commit" size={14} color={colors.textSecondary} />
            <Text style={[styles.chainLabel, { color: colors.textSecondary }]}>
              {showChain ? t('hadith.hideChain') : t('hadith.showChain')}
            </Text>
            <Feather
              name={showChain ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.textSecondary}
            />
          </Pressable>
        ) : (
          <Text style={[styles.chain, { color: colors.textSecondary }]}>{chain}</Text>
        ))}
      {longChain && showChain && (
        <Text selectable style={[styles.chain, { color: colors.textSecondary }]}>
          {chain}
        </Text>
      )}

      <AnnotatedText selectable style={[styles.translation, { color: colors.textPrimary }]}>
        {body}
      </AnnotatedText>

      {!!hadith.arabic && (
        <Pressable
          onPress={() => setShowArabic((value) => !value)}
          accessibilityRole="button"
          style={styles.arabicToggle}
        >
          <Text style={[styles.arabicToggleText, { color: colors.accent }]}>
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
        <>
          {!!arabicChain && (
            <Text selectable style={[styles.arabicChain, { color: colors.textSecondary }]}>
              {arabicChain}
            </Text>
          )}
          <Text selectable style={[styles.arabic, { color: colors.textPrimary }]}>
            {arabicMatn || hadith.arabic}
          </Text>
        </>
      )}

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
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: colors.verseSelected }]}
    >
      <Feather name={icon} size={17} color={colors.textSecondary} />
      <Text style={[styles.actionText, { color: colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl },
  heading: { ...typography.surahName, marginBottom: spacing.xs },
  intro: { fontSize: 15, lineHeight: 22, marginBottom: spacing.lg, textAlign: 'left' },
  label: { fontSize: 14, lineHeight: 20, marginBottom: spacing.xs },
  headerBlock: { marginBottom: spacing.lg },
  pressed: { opacity: 0.7 },
  rootContent: { paddingTop: spacing.lg },
  sectionLabel: {
    fontFamily: SERIF_SEMI,
    fontSize: 18,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  topicsLabel: { marginTop: spacing.xl },
  collectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 72,
    paddingVertical: spacing.sm,
  },
  collectionText: { flex: 1, rowGap: 2 },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: 19,
  },
  topicText: { fontSize: 15 },
  collection: { borderRadius: 20, padding: spacing.lg, marginBottom: spacing.md, rowGap: 6 },
  collectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  collectionName: { fontFamily: SERIF_SEMI, fontSize: 19, lineHeight: 25, flexShrink: 1 },
  collectionArabic: { fontFamily: ARABIC_FONT, fontSize: 24, lineHeight: 46 },
  meta: { fontSize: 14, lineHeight: 19 },
  footnote: { fontSize: 13, lineHeight: 19, marginTop: spacing.md },
  separator: { height: StyleSheet.hairlineWidth },
  bookRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md, minHeight: 60 },
  bookNumber: { width: 28, fontSize: 15, fontWeight: '600' },
  bookText: { flex: 1, paddingVertical: spacing.sm },
  bookTitle: { fontSize: 16, lineHeight: 22 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: screenPadding },
  retry: { minHeight: 44, justifyContent: 'center' },
  retryText: { fontSize: 17, fontWeight: '600' },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm, flexWrap: 'wrap' },
  numberChip: { borderRadius: 10, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  numberText: { fontSize: 13, fontWeight: '700' },
  grade: { fontSize: 13 },
  translation: { fontSize: 17, lineHeight: 27, marginTop: spacing.xs },
  chain: { fontSize: 14, lineHeight: 20, marginTop: spacing.sm },
  chainToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 6,
    minHeight: 36,
    marginTop: spacing.xs,
  },
  chainLabel: { fontSize: 14 },
  arabicChain: {
    ...typography.arabic,
    fontSize: 16,
    lineHeight: 30,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  arabicToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 4,
    minHeight: 40,
    marginTop: spacing.xs,
  },
  arabicToggleText: { fontSize: 15, fontWeight: '600' },
  arabic: {
    ...typography.arabic,
    fontSize: 22,
    lineHeight: 42,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  actions: { flexDirection: 'row', marginTop: spacing.sm, marginHorizontal: -spacing.xs },
  action: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 6,
  },
  actionText: { fontSize: 14 },
});
