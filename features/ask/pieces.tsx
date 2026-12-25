import Feather from '@expo/vector-icons/Feather';
import { useMemo, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Reanimated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';

import { AnnotatedText } from '../../components/AnnotatedText';
import { ArabicText } from '../../components/ArabicText';
import { Tap, useReduceMotion } from '../../components/motion';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useTranslation } from '../../locales';
import type { Found } from '../../services/ask/quranIndex';
import { tokensOf, type HadithRef, type Token } from '../../services/ask/refs';
import { quranService } from '../../services/quran';
import { withoutNumbers } from '../../services/text/presentation';
import { ARABIC_FONT, SERIF_FONT, tabular, type, useColors } from '../../theme';
import { Star } from './Star';

export type FeatherName = ComponentProps<typeof Feather>['name'];

/** Things arrive one after another, from the top. */
export const rise = (index: number) =>
  FadeInDown.duration(340)
    .delay(index * 70)
    .easing(Easing.out(Easing.cubic));

/**
 * A long text is cut at a word, with a mark: the whole of it is one tap away.
 * One only a little longer is left whole: what a hadith comes to is often its last words.
 */
export function short(text: string, limit: number): string {
  return text.length <= limit * 1.4 ? text : `${text.slice(0, text.lastIndexOf(' ', limit))} …`;
}

/** Something to ask or open, in one tap. */
export function Chip({
  icon,
  title,
  index,
  onPress,
}: {
  icon: FeatherName;
  title: string;
  index: number;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Reanimated.View entering={rise(index)}>
      <Tap
        onPress={onPress}
        accessibilityRole="button"
        radius={26}
        style={[styles.chip, { backgroundColor: colors.raised }]}
      >
        <Feather name={icon} size={19} color={colors.accent} />
        <Text style={[type.body, styles.shrink, { color: colors.textPrimary }]}>{title}</Text>
      </Tap>
    </Reanimated.View>
  );
}

/** What to go on with, under a quiet line that says why it is here. */
export function Onward({ title, children }: { title?: string; children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={styles.onward}>
      {title && (
        <Reanimated.View entering={rise(3)}>
          <Text style={[type.small, { color: colors.textSecondary }]}>{title}</Text>
        </Reanimated.View>
      )}
      {children}
    </View>
  );
}

/** The one thing to do: only ever one of these on the screen. */
export function MainButton({
  title,
  icon,
  onPress,
}: {
  title: string;
  icon: ReactNode | FeatherName;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Reanimated.View entering={rise(2)}>
      <Tap
        onPress={onPress}
        accessibilityRole="button"
        radius={28}
        style={[styles.button, { backgroundColor: colors.accent }]}
      >
        {typeof icon === 'string' ? (
          <Feather name={icon as FeatherName} size={20} color={colors.onAccent} />
        ) : (
          icon
        )}
        <Text style={[type.body, styles.strong, styles.shrink, { color: colors.onAccent }]}>
          {title}
        </Text>
      </Tap>
    </Reanimated.View>
  );
}

export function Note({ children, index }: { children: string; index: number }) {
  const colors = useColors();
  return (
    <Reanimated.View entering={rise(index)}>
      <Text style={[type.small, { color: colors.textSecondary }]}>{children}</Text>
    </Reanimated.View>
  );
}

/** The star turning, and three bars where the answer will stand. */
export function Thinking() {
  const { t } = useTranslation();
  const colors = useColors();
  return (
    <Reanimated.View entering={FadeIn.duration(200)} style={styles.thinking}>
      <View style={styles.lead}>
        <Star size={34} mode="think" />
        <Text
          style={[type.body, styles.busy, { color: colors.textSecondary }]}
          accessibilityLiveRegion="polite"
        >
          {t('ask.busy')}
        </Text>
      </View>
      {[100, 86, 58].map((share) => (
        <View
          key={share}
          style={[styles.bar, { width: `${share}%`, backgroundColor: colors.surface }]}
        />
      ))}
    </Reanimated.View>
  );
}

const WORD_MS = 40;
const WORDS_WAITED = 24;

/**
 * The answer in words, said word by word; a screen reader hears it whole. The
 * places it names — (2:255), (Bukhari, 8) — open when touched. `before`: a
 * greeting given back first; `meant`: the question as it was understood.
 */
export function Say({
  children,
  before,
  meant,
  onAyah,
  onHadith,
}: {
  children: string;
  before?: string;
  meant?: string;
  onAyah?: (surah: number, ayah: number) => void;
  onHadith?: (hadith: HadithRef) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const reduce = useReduceMotion();
  const lines = useMemo(
    () => [before, children].filter((line): line is string => !!line).map(tokensOf),
    [before, children],
  );
  const word = (token: Token, index: number) => {
    const { ayah, hadith } = token;
    const open =
      ayah && onAyah
        ? () => onAyah(ayah.surah, ayah.ayah)
        : hadith && onHadith
          ? () => onHadith(hadith)
          : undefined;
    return (
      <Reanimated.Text
        key={index}
        entering={
          reduce ? undefined : FadeIn.duration(260).delay(Math.min(index, WORDS_WAITED) * WORD_MS)
        }
        onPress={open}
        style={[
          styles.said,
          { color: open ? colors.highlight : colors.textPrimary },
          open && styles.strong,
        ]}
      >
        {`${token.text} `}
      </Reanimated.Text>
    );
  };
  return (
    <View style={styles.lead}>
      <Star size={34} mode="still" />
      <View style={styles.flex}>
        {meant && (
          <Text style={[type.small, styles.meant, { color: colors.textSecondary }]}>
            {t('ask.meant', { words: meant })}
          </Text>
        )}
        {lines.map((line, at) => (
          <View
            key={at}
            style={styles.words}
            accessible
            accessibilityLiveRegion="polite"
            accessibilityLabel={line.map(({ text }) => text).join(' ')}
          >
            {line.map((token, index) => word(token, index + (at > 0 ? lines[0].length : 0)))}
          </View>
        ))}
      </View>
    </View>
  );
}

/** A time or a date: the thing itself, large. */
export function Big({ children, under }: { children: string; under: string }) {
  const colors = useColors();
  return (
    <Reanimated.View entering={rise(2)} style={styles.bigBox}>
      <Text
        style={[styles.big, tabular, { color: colors.textPrimary }]}
        adjustsFontSizeToFit
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
      >
        {children}
      </Text>
      <Text style={[styles.said, tabular, { color: colors.textPrimary }]}>{under}</Text>
    </Reanimated.View>
  );
}

/** Arabic longer than this would push the meaning off the screen. */
const ARABIC_SHOWN = 130;
const TRANSLATION_SHOWN = 230;
const HADITH_SHOWN = 400;

/**
 * An ayah as the books have it: its place, the Arabic, the translation chosen
 * for reading. Under an answer a long one is cut; `whole` when it is the ayah
 * that was asked for.
 */
export function AyahCard({
  found,
  index,
  whole = false,
  onOpen,
}: {
  found: Found;
  index: number;
  whole?: boolean;
  onOpen: (surah: number, ayah: number) => void;
}) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const { selected } = useQuranTranslation();
  const verse = useMemo(() => {
    const own = quranService.getSurahSync(found.surah, selected.editions);
    if (own) return own.verses[found.ayah - 1];
    // This translation is not on the phone: the Arabic alone rather than another translation.
    const arabic = quranService.getSurahSync(found.surah)?.verses[found.ayah - 1];
    return arabic ? { ...arabic, translation: '' } : undefined;
  }, [found.surah, found.ayah, selected.editions]);
  if (!verse) return null;
  const full = withoutNumbers(verse.translation);
  const translation = whole ? full : short(full, TRANSLATION_SHOWN);
  return (
    <Reanimated.View entering={rise(index)}>
      <Tap
        onPress={() => onOpen(found.surah, found.ayah)}
        accessibilityRole="button"
        sink={0.99}
        radius={16}
        style={styles.card}
      >
        <View style={styles.place}>
          <Text style={[styles.ref, styles.flex, { color: colors.highlight }]}>
            {`${surahName(SURAH_INDEX[found.surah - 1])}, ${found.surah}:${found.ayah}`}
          </Text>
          <Feather name="chevron-right" size={20} color={colors.highlight} />
        </View>
        {(whole || translation === '' || verse.arabic.length <= ARABIC_SHOWN) && (
          <ArabicText style={[styles.arabic, { color: colors.textPrimary }]}>
            {verse.arabic}
          </ArabicText>
        )}
        {translation !== '' && (
          <AnnotatedText style={[styles.translation, { color: colors.textPrimary }]}>
            {translation}
          </AnnotatedText>
        )}
        {translation !== full && (
          <Text style={[type.body, styles.strong, styles.readAll, { color: colors.accent }]}>
            {t('ask.readAll')}
          </Text>
        )}
      </Tap>
    </Reanimated.View>
  );
}

/** A hadith the same way: its place, and the report without the chain before it. */
export function HadithCard({
  place,
  text,
  index,
  onOpen,
}: {
  place: string;
  text: string;
  index: number;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const shown = short(text, HADITH_SHOWN);
  return (
    <Reanimated.View entering={rise(index)}>
      <Tap onPress={onOpen} accessibilityRole="button" sink={0.99} radius={16} style={styles.card}>
        <View style={styles.place}>
          <Text style={[styles.ref, styles.flex, { color: colors.highlight }]}>{place}</Text>
          <Feather name="chevron-right" size={20} color={colors.highlight} />
        </View>
        <AnnotatedText style={[styles.translation, { color: colors.textPrimary }]}>
          {shown}
        </AnnotatedText>
        {shown !== text && (
          <Text style={[type.body, styles.strong, styles.readAll, { color: colors.accent }]}>
            {t('ask.readAll')}
          </Text>
        )}
      </Tap>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  strong: { fontWeight: '600' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    columnGap: 12,
    minHeight: 54,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 26,
  },
  onward: { rowGap: 8, marginTop: 14, marginBottom: 16, alignItems: 'flex-start' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 10,
    minHeight: 56,
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginTop: 8,
    marginBottom: 12,
  },
  thinking: { rowGap: 14 },
  bar: { height: 14, borderRadius: 7 },
  busy: { flex: 1, paddingTop: 5 },
  lead: { flexDirection: 'row', columnGap: 12, alignItems: 'flex-start', marginBottom: 12 },
  words: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: 4 },
  said: { fontSize: 18, lineHeight: 28 },
  meant: { paddingTop: 6 },
  bigBox: { marginBottom: 14 },
  big: { fontFamily: SERIF_FONT, fontSize: 64, lineHeight: 78 },
  card: { paddingVertical: 10, marginBottom: 6 },
  place: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  ref: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 27,
    lineHeight: 58,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 6,
  },
  translation: { fontSize: 17, lineHeight: 27 },
  readAll: { marginTop: 6 },
});
