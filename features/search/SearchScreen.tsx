import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { BackButton } from '../../components/BackButton';
import { Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
import { SafeArea } from '../../components/SafeArea';
import { SearchField } from '../../components/SearchField';
import { Segments } from '../../components/Segments';
import { HADITH_BOOK_TITLES_RU } from '../../constants/hadithBookTitlesRu';
import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { bundledSurahText } from '../../data/quran';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import { mendWords, russianTerms } from '../../services/ask/answer';
import { findAyahs, prepareFor } from '../../services/ask/quranIndex';
import { plainKyrgyz, termsOf } from '../../services/ask/stems';
import { isQuestion, wordsToFind } from '../../services/ask/understand';
import { reportOf } from '../../services/hadith/narration';
import { ayahText } from '../../services/quran/textRules';
import type { CorpusLanguage, HadithEntry } from '../../services/search/corpus';
import {
  hasArabic,
  normalize,
  normalizeAyah,
  parseQuery,
  type Term,
} from '../../services/search/normalize';
import { highlight, searchHadith, searchQuran } from '../../services/search/search';
import { SURAH_NAMES } from '../../services/search/surahNames';
import { findSurahs } from '../../services/search/surahs';
import { withoutNumbers } from '../../services/text/presentation';
import { ARABIC_FONT, screenPadding, spacing, type, useColors } from '../../theme';
import { BigButton } from '../study/buttons';
import { useSearchCorpus, type SearchCorpus } from './useSearchCorpus';

type Scope = 'all' | 'quran' | 'hadith';
type CollectionId = HadithCollection['id'];
type Group = 'quran' | CollectionId;

export interface SearchState {
  query: string;
  scope: Scope;
}

interface SearchScreenProps {
  initial?: SearchState;
  onOpenAyah: (surah: number, ayah: number, state: SearchState) => void;
  onOpenHadith: (
    collection: CollectionId,
    book: number,
    number: number,
    state: SearchState,
  ) => void;
  /** The words are not in the texts: perhaps they are a question. */
  onAsk: (question: string, state: SearchState) => void;
  onBack: () => void;
}

/** Megabytes of what is not in the app itself, said before it is downloaded. */
const SIZES_MB: Record<string, number> = {
  quran: 3,
  'ru-bukhari': 8,
  'ru-muslim': 3,
  'ru-abudawud': 5,
  'en-bukhari': 5,
  'en-muslim': 4,
  'en-abudawud': 4,
};

/** Of each group at first, so that all of them are seen; and of one looked for by itself. */
const FEW = 3;
const MANY = 20;
/** How much of a text is shown, in letters. */
const ENOUGH = 260;

interface FoundAyah {
  surah: number;
  ayah: number;
  arabic: string;
  translation: string;
}

type Row =
  | { kind: 'header'; key: string; title: string }
  | { kind: 'surah'; key: string; number: number }
  | { kind: 'ayah'; key: string; found: FoundAyah }
  | { kind: 'hadith'; key: string; entry: HadithEntry }
  | { kind: 'more'; key: string; group: Group; left: number };

const kyrgyzWord = (word: string) => plainKyrgyz(normalize(word));

/**
 * The ayahs and hadiths in which words are met: all the words at once, in any
 * of their forms. The Quran is in the app, so its ayahs are found at once and
 * without internet; the hadiths are downloaded once, by one button.
 */
export function SearchScreen({
  initial,
  onOpenAyah,
  onOpenHadith,
  onAsk,
  onBack,
}: SearchScreenProps) {
  const { t, language, surahName, versesLabel } = useTranslation();
  const colors = useColors();
  const { selected } = useQuranTranslation();

  const reads = selected.editions.translation.language;
  /** The Russian and Kyrgyz translations are in the app itself; the English one is not. */
  const inApp = reads !== 'en';
  const hadithLanguage: CorpusLanguage = language === 'en' ? 'en' : 'ru';
  const corpus = useSearchCorpus(inApp ? null : 'en', hadithLanguage);

  const [input, setInput] = useState(initial?.query ?? '');
  const [query, setQuery] = useState(initial?.query ?? '');
  const [scope, setScope] = useState<Scope>(initial?.scope ?? 'all');
  const [shown, setShown] = useState<Partial<Record<Group, number>>>({});
  /** What of the Quran in the app can be looked in: the Arabic is made ready only for Arabic words. */
  const [prepared, setPrepared] = useState<'translations' | 'arabic' | null>(null);
  /** Which of the texts is being downloaded, and of how many. */
  const [getting, setGetting] = useState<{ n: number; total: number } | null>(null);
  const state: SearchState = { query: input, scope };

  const ready = prepared === 'arabic' || (prepared === 'translations' && !hasArabic(query));
  useEffect(() => {
    let left = false;
    void prepareFor(query).then(() => {
      if (left) return;
      setPrepared((was) => (hasArabic(query) || was === 'arabic' ? 'arabic' : 'translations'));
    });
    return () => {
      left = true;
    };
  }, [query]);

  // Search after a short pause in typing, not on every key.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(input), 250);
    return () => clearTimeout(timer);
  }, [input]);
  // Other words: the lists begin short again.
  useEffect(() => setShown({}), [query, scope]);

  const wanted = query.trim().length >= 2;
  const first = scope === 'all' ? FEW : MANY;
  const terms = useMemo(() => {
    const words = wordsToFind(query);
    return { ...termsOf(words), typed: parseQuery(words) };
  }, [query]);
  /** The hadiths are not translated into Kyrgyz: the topic asked for is found by its Russian words. */
  const russian = useMemo(
    () => (language === 'ky' ? russianTerms(query) : null),
    [language, query],
  );
  const hadithTerms = russian ?? (hadithLanguage === 'en' ? terms.typed : terms.ru);

  const count = shown.quran ?? first;
  const ayahs = useMemo((): { total: number; items: FoundAyah[]; found: 'ky' | 'ru' } | null => {
    if (!wanted || scope === 'hadith') return null;
    if (!inApp) {
      const found = corpus.quran && searchQuran(corpus.quran, terms.typed, 'all', count);
      return found && { ...found, found: 'ru' };
    }
    if (!ready) return null;
    // In the translation one reads; and if the word is not there, in the other.
    const own = reads === 'ky' ? 'ky' : 'ru';
    const look = (where: 'ky' | 'ru') => ({
      found: where,
      all: findAyahs({ ky: [], ru: [], ar: terms.ar, [where]: terms[where] }, true),
    });
    let { found, all } = look(own);
    if (all.length === 0) ({ found, all } = look(own === 'ky' ? 'ru' : 'ky'));
    return {
      found,
      total: all.length,
      items: all.slice(0, count).map(({ surah, ayah }) => {
        const text = bundledSurahText(surah);
        return {
          surah,
          ayah,
          arabic: ayahText(
            text?.u[ayah - 1] ?? '',
            ayah,
            SURAH_INDEX[surah - 1].showsBismillahHeader,
          ),
          translation: (found === 'ky' ? text?.h : text?.k)?.[ayah - 1] ?? '',
        };
      }),
    };
  }, [wanted, scope, count, inApp, corpus.quran, terms, ready, reads]);

  const hadiths = useMemo(
    () =>
      wanted && scope !== 'quran'
        ? HADITH_COLLECTIONS.flatMap(({ id }) => {
            const entries = corpus.hadith[id];
            if (!entries) return [];
            const limit = shown[id] ?? first;
            return [{ id, ...searchHadith(entries, hadithTerms, russian ? 'any' : 'all', limit) }];
          })
        : [],
    [wanted, scope, corpus.hadith, hadithTerms, russian, shown, first],
  );

  const collectionName = (id: CollectionId) => {
    const item = HADITH_COLLECTIONS.find((collection) => collection.id === id);
    return item ? (language === 'en' ? item.nameEn : item.nameRu) : id;
  };
  const bookTitle = (id: CollectionId, book: number) => {
    const title = HADITH_COLLECTIONS.find((item) => item.id === id)?.books.find(
      (item) => item.number === book,
    )?.title;
    return (language === 'en' ? title : HADITH_BOOK_TITLES_RU[id]?.[book]) ?? title ?? '';
  };

  const rows: Row[] = [];
  // Surahs by number or name.
  const surahs = wanted && scope !== 'hadith' ? findSurahs(query, SURAH_NAMES) : [];
  if (surahs.length > 0) {
    rows.push({ kind: 'header', key: 'surahs', title: t('search.surahs') });
    surahs.forEach((number) => rows.push({ kind: 'surah', key: `s${number}`, number }));
  }
  if (ayahs && ayahs.total > 0) {
    rows.push({ kind: 'header', key: 'quran', title: `${t('search.quran')} · ${ayahs.total}` });
    ayahs.items.forEach((found) =>
      rows.push({ kind: 'ayah', key: `a${found.surah}:${found.ayah}`, found }),
    );
    const left = ayahs.total - ayahs.items.length;
    if (left > 0) rows.push({ kind: 'more', key: 'more', group: 'quran', left });
  }
  // The ayahs come first: the hadiths wait for them, so nothing comes in above what is being read.
  const ayahsKnown =
    scope === 'hadith' || (inApp ? ready : corpus.quranState !== 'loading' || getting !== null);
  for (const { id, total, items } of ayahsKnown ? hadiths : []) {
    if (total === 0) continue;
    rows.push({ kind: 'header', key: id, title: `${collectionName(id)} · ${total}` });
    items.forEach((entry) => rows.push({ kind: 'hadith', key: `${id}${entry.number}`, entry }));
    const left = total - items.length;
    if (left > 0) rows.push({ kind: 'more', key: `${id}more`, group: id, left });
  }

  const asks = useMemo(() => wanted && isQuestion(query), [wanted, query]);

  // The stored texts are still being opened. What is being downloaded has its own card.
  const opening =
    getting === null &&
    (!ayahsKnown ||
      (scope !== 'quran' &&
        HADITH_COLLECTIONS.some(({ id }) => corpus.hadithState[id] === 'loading')));
  const nothing = wanted && rows.length === 0 && !opening;
  // Perhaps a slip of the finger. Offered, not done unasked.
  const mended = nothing && ready ? mendWords(query) : query;

  /** With the words looked for lit; a long hadith begins a little before the first of them. */
  const snippet = (text: string, lit: Term[], plain?: (word: string) => string) => {
    const pieces = highlight(text, lit, plain);
    const hit = pieces.findIndex((piece) => piece.hit);
    const start = hit > 24 && text.length > ENOUGH ? hit - 12 : 0;
    let length = 0;
    const visible = pieces.slice(start).filter((piece) => {
      const fits = length <= ENOUGH;
      length += piece.text.length;
      return fits;
    });
    // Words and the spaces between them are separate pieces.
    if (!visible.at(-1)?.text.trim()) visible.pop();
    return (
      <>
        {start > 0 && '… '}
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
        {length > ENOUGH && ' …'}
      </>
    );
  };

  const renderRow = ({ item }: { item: Row }) => {
    switch (item.kind) {
      case 'header':
        return (
          <Text
            accessibilityRole="header"
            style={[type.heading, styles.header, { color: colors.textPrimary }]}
          >
            {item.title}
          </Text>
        );
      case 'surah': {
        const summary = SURAH_INDEX[item.number - 1];
        return (
          <Tap
            onPress={() => onOpenAyah(item.number, 1, state)}
            accessibilityRole="button"
            radius={14}
            style={styles.surah}
          >
            <View style={[styles.number, { backgroundColor: colors.accentSoft }]}>
              <Text style={[type.caption, styles.tabular, { color: colors.accent }]}>
                {item.number}
              </Text>
            </View>
            <View style={styles.flex}>
              <Text style={[type.body, { color: colors.textPrimary }]}>{surahName(summary)}</Text>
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
      case 'more':
        return (
          <Tap
            onPress={() =>
              setShown((was) => ({ ...was, [item.group]: (was[item.group] ?? first) + MANY }))
            }
            accessibilityRole="button"
            radius={14}
            style={styles.more}
          >
            <Text style={[type.body, styles.strong, { color: colors.accent }]}>
              {t(item.group === 'quran' ? 'ask.moreAyahs' : 'ask.moreHadiths', { n: item.left })}
            </Text>
          </Tap>
        );
      case 'ayah': {
        const { surah, ayah, arabic, translation } = item.found;
        return (
          <Tap
            onPress={() => onOpenAyah(surah, ayah, state)}
            accessibilityRole="button"
            glow={colors.accentSoft}
            sink={0.99}
            radius={14}
            style={styles.result}
          >
            <Text style={[type.body, styles.strong, { color: colors.accent }]}>
              {surahName(SURAH_INDEX[surah - 1])}, {surah}:{ayah}
            </Text>
            <ArabicText style={[styles.arabic, { color: colors.textPrimary }]}>
              {snippet(arabic, terms.ar, normalizeAyah)}
            </ArabicText>
            <Text style={[styles.text, { color: colors.textPrimary }]}>
              {ayahs?.found === 'ky'
                ? snippet(withoutNumbers(translation), terms.ky, kyrgyzWord)
                : snippet(withoutNumbers(translation), inApp ? terms.ru : terms.typed)}
            </Text>
          </Tap>
        );
      }
      case 'hadith': {
        const { collection, book, number, text } = item.entry;
        return (
          <Tap
            onPress={() => onOpenHadith(collection, book, number, state)}
            accessibilityRole="button"
            glow={colors.accentSoft}
            sink={0.99}
            radius={14}
            style={styles.result}
          >
            <Text style={[type.body, styles.strong, { color: colors.accent }]}>
              № {number} · {bookTitle(collection, book)}
            </Text>
            <Text style={[styles.text, { color: colors.textPrimary }]}>
              {snippet(reportOf(text), hadithTerms)}
            </Text>
          </Tap>
        );
      }
    }
  };

  return (
    <SafeArea style={[styles.flex, { backgroundColor: colors.background }]}>
      <View style={styles.bar}>
        <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
        <View style={styles.flex}>
          <SearchField
            value={input}
            onChange={setInput}
            placeholder={t('search.placeholder')}
            autoFocus={!initial?.query}
          />
        </View>
      </View>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        ListHeaderComponent={
          <>
            <Segments
              items={(['all', 'quran', 'hadith'] as const).map((id) => ({
                id,
                label: t(`search.scope.${id}`),
              }))}
              chosen={scope}
              onChoose={setScope}
            />
            {/* People ask in whatever field is at hand: a question goes to the one who answers. */}
            {(asks || nothing) && (
              <View style={styles.ask}>
                <NavRow
                  icon="message-circle"
                  accent
                  title={t('search.askHelper')}
                  sub={query.trim()}
                  onPress={() => onAsk(query.trim(), state)}
                />
              </View>
            )}
            {!wanted && (
              <Text style={[type.body, styles.say, { color: colors.textSecondary }]}>
                {t('search.hint')}
              </Text>
            )}
            {nothing && (
              <Text style={[type.body, styles.say, { color: colors.textPrimary }]}>
                {t('search.nothing')}
              </Text>
            )}
            {mended !== query && (
              <Tap
                onPress={() => setInput(mended)}
                accessibilityRole="button"
                radius={14}
                style={styles.more}
              >
                <Text style={[type.body, styles.strong, { color: colors.accent }]}>
                  {t('search.didYouMean', { words: mended })}
                </Text>
              </Tap>
            )}
          </>
        }
        ListFooterComponent={
          <>
            {wanted && opening && (
              <ActivityIndicator style={styles.wait} size="large" color={colors.accent} />
            )}
            <Missing
              corpus={corpus}
              quran={!inApp && scope !== 'hadith'}
              hadiths={scope !== 'quran'}
              language={hadithLanguage}
              nameOf={collectionName}
              getting={getting}
              onGetting={setGetting}
            />
          </>
        }
      />
    </SafeArea>
  );
}

/** What is not on the phone yet, all of it by one button. */
function Missing({
  corpus,
  quran,
  hadiths,
  language,
  nameOf,
  getting,
  onGetting,
}: {
  corpus: SearchCorpus;
  /** Which of the texts are looked in now. */
  quran: boolean;
  hadiths: boolean;
  language: CorpusLanguage;
  nameOf: (id: CollectionId) => string;
  getting: { n: number; total: number } | null;
  onGetting: (step: { n: number; total: number } | null) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();

  const absent = (one: string) => one === 'missing' || one === 'error';
  const books = hadiths
    ? HADITH_COLLECTIONS.map(({ id }) => id).filter((id) => absent(corpus.hadithState[id]))
    : [];
  const ayahs = quran && absent(corpus.quranState);
  if (!getting && !ayahs && books.length === 0) return null;

  const failed =
    (ayahs && corpus.quranState === 'error') ||
    books.some((id) => corpus.hadithState[id] === 'error');
  const size =
    (ayahs ? SIZES_MB.quran : 0) +
    books.reduce((sum, id) => sum + (SIZES_MB[`${language}-${id}`] ?? 5), 0);

  // One after another: together they would not fit into the memory of a small phone.
  const getAll = async () => {
    const steps = [
      ...(ayahs ? [corpus.downloadQuran] : []),
      ...books.map((id) => () => corpus.downloadHadith(id)),
    ];
    for (const [i, step] of steps.entries()) {
      onGetting({ n: i + 1, total: steps.length });
      await step();
    }
    onGetting(null);
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Text style={[type.heading, { color: colors.textPrimary }]}>
        {quran
          ? t('search.textsToo')
          : books.length < HADITH_COLLECTIONS.length && !getting
            ? t('search.booksToo', { names: books.map(nameOf).join(', ') })
            : t('search.hadithToo')}
      </Text>
      {getting ? (
        <View style={styles.getting} accessible accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.accent} />
          <Text style={[type.body, styles.flex, { color: colors.textPrimary }]}>
            {t('search.getting', getting)}
          </Text>
        </View>
      ) : (
        <>
          <Text style={[type.body, { color: colors.textPrimary }]}>
            {t(failed ? 'search.getFailed' : 'search.once')}
          </Text>
          <View style={styles.getting}>
            <BigButton
              primary
              icon="download"
              label={t('search.get', { n: size })}
              onPress={() => void getAll()}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  bar: { flexDirection: 'row', alignItems: 'center', paddingRight: screenPadding, height: 68 },
  content: { paddingHorizontal: screenPadding, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  ask: { marginTop: spacing.md, marginBottom: -spacing.sm },
  say: { marginTop: spacing.lg },
  wait: { marginTop: spacing.xl },
  header: { marginTop: spacing.lg, marginBottom: spacing.xs },
  surah: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 64,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  number: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabular: { fontVariant: ['tabular-nums'] },
  surahArabic: { fontFamily: ARABIC_FONT, fontSize: 22, lineHeight: 40 },
  more: { minHeight: 52, justifyContent: 'center' },
  result: {
    paddingVertical: spacing.md,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    rowGap: 6,
  },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 24,
    lineHeight: 46,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  text: { fontSize: 17, lineHeight: 26 },
  hit: { fontWeight: '600', borderRadius: 4 },
  card: { borderRadius: 22, padding: spacing.lg, marginTop: spacing.xl, rowGap: spacing.md },
  getting: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md, minHeight: 56 },
});
