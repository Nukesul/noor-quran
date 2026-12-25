import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ArabicText } from '../../components/ArabicText';
import { Tap } from '../../components/motion';

import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { WITR } from '../../constants/prayerGuide/content';
import { PRAYER_WORDS, type PrayerWordId } from '../../constants/prayerGuide/words';
import { meaningOf, readingOf } from '../../constants/spokenWords';
import { useTranslation } from '../../locales';
import type { Say } from '../../services/prayerGuide/steps';
import { cyrillicReading } from '../../services/quran/cyrillic';
import { loadTransliteration } from '../../services/quran/transliteration';
import { displayTranslit } from '../../services/quran/translitDisplay';
import { ARABIC_FONT, SERIF_SEMI, spacing, useColors } from '../../theme';
import { courseAyah } from '../course/courseData';
import type { ClipPlayer } from '../course/useClip';

/** Quran passages said in the prayer: the Basmala and the Fatiha, and Al-Ikhlas as the example surah. */
const QURAN: Partial<Record<Say, { surah: number; from: number; to: number }>> = {
  basmala: { surah: 1, from: 1, to: 1 },
  fatiha: { surah: 1, from: 2, to: 7 },
  surah: { surah: 112, from: 1, to: 4 },
};

export function sayLabel(say: Say, t: ReturnType<typeof useTranslation>['t']): string {
  return t(`guide.say.${say}`);
}

function collectionName(id: HadithCollection['id'], language: string): string {
  const collection = HADITH_COLLECTIONS.find((item) => item.id === id);
  if (!collection) return id;
  return language === 'en' ? collection.nameEn : collection.nameRu;
}

function useTranslit(surah: number | undefined) {
  const [lines, setLines] = useState<string[]>([]);
  useEffect(() => {
    if (!surah) return;
    const controller = new AbortController();
    loadTransliteration(surah, controller.signal)
      .then(setLines)
      .catch(() => setLines([]));
    return () => controller.abort();
  }, [surah]);
  return lines;
}

/** One thing said in a step: its words, and where they come from. */
export function SayBlock({
  say,
  times,
  clip,
  onOpenHadith,
  onOpenReader,
}: {
  say: Say;
  times?: number;
  clip: ClipPlayer;
  onOpenHadith: (collection: HadithCollection['id'], book: number, number: number) => void;
  onOpenReader: (surah: number, ayah: number) => void;
}) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const quran = QURAN[say];
  const latin = useTranslit(language === 'en' ? quran?.surah : undefined);

  const head = (
    <View style={styles.head}>
      <Text style={[styles.label, { color: colors.accent }]}>{sayLabel(say, t)}</Text>
      {times && times > 1 && (
        <Text style={[styles.times, { color: colors.textPrimary }]}>
          {t('guide.times', { n: times })}
        </Text>
      )}
    </View>
  );

  if (say in PRAYER_WORDS) {
    const words = PRAYER_WORDS[say as PrayerWordId];
    return (
      <View style={[styles.block, { backgroundColor: colors.surface }]}>
        {head}
        <ArabicText style={[styles.arabic, { color: colors.textPrimary }]}>
          {words.arabic}
        </ArabicText>
        <Text style={[styles.translit, { color: colors.textPrimary }]}>
          {readingOf(words, language)}
        </Text>
        <Text style={[styles.meaning, { color: colors.textSecondary }]}>
          {meaningOf(words, language)}
        </Text>
        <Tap
          onPress={() =>
            onOpenHadith(words.source.collection, words.source.book, words.source.number)
          }
          accessibilityRole="link"
          hitSlop={8}
        >
          <Text style={[styles.source, { color: colors.accent }]}>
            {collectionName(words.source.collection, language)}, № {words.source.number}
          </Text>
        </Tap>
      </View>
    );
  }

  if (quran) {
    const ayahs = [];
    for (let n = quran.from; n <= quran.to; n++) {
      const ayah = courseAyah(quran.surah, n);
      if (ayah) ayahs.push(ayah);
    }
    return (
      <View style={[styles.block, { backgroundColor: colors.surface }]}>
        {head}
        {say === 'surah' && (
          <Text style={[styles.meaning, { color: colors.textSecondary }]}>
            {t('guide.surahHint')}
          </Text>
        )}
        {ayahs.map((ayah) => {
          const playing = clip.clip?.surah === ayah.surah && clip.clip.ayah === ayah.ayah;
          const line =
            language === 'en'
              ? displayTranslit(latin[ayah.ayah - 1] ?? '')
              : cyrillicReading(ayah.words, language);
          return (
            <Tap
              key={ayah.ayah}
              onPress={() =>
                playing ? clip.stop() : clip.play({ surah: ayah.surah, ayah: ayah.ayah })
              }
              accessibilityRole="button"
              accessibilityLabel={t('guide.listenAyah', { n: ayah.ayah })}
              style={({ pressed }) => [styles.ayah, pressed && styles.pressed]}
            >
              <View style={styles.ayahRow}>
                <View style={[styles.play, { backgroundColor: colors.accentSoft }]}>
                  <Feather name={playing ? 'square' : 'volume-2'} size={20} color={colors.accent} />
                </View>
                <ArabicText style={[styles.arabic, styles.ayahText, { color: colors.textPrimary }]}>
                  {ayah.words.join(' ')}
                </ArabicText>
              </View>
              {!!line && (
                <Text style={[styles.translit, { color: colors.textPrimary }]}>{line}</Text>
              )}
            </Tap>
          );
        })}
        <Tap
          onPress={() => onOpenReader(quran.surah, quran.from)}
          accessibilityRole="link"
          hitSlop={8}
        >
          <Text style={[styles.source, { color: colors.accent }]}>
            {t('guide.openQuran', {
              ref:
                quran.from === quran.to
                  ? `${quran.surah}:${quran.from}`
                  : `${quran.surah}:${quran.from}–${quran.to}`,
            })}
          </Text>
        </Tap>
      </View>
    );
  }

  if (say === 'qunut') {
    return (
      <View style={[styles.block, { backgroundColor: colors.surface }]}>
        {head}
        <Text style={[styles.meaning, { color: colors.textPrimary }]}>{WITR.qunut[language]}</Text>
        <Tap onPress={() => onOpenReader(2, 201)} accessibilityRole="link" hitSlop={8}>
          <Text style={[styles.source, { color: colors.accent }]}>
            {t('guide.openQuran', { ref: '2:201' })}
          </Text>
        </Tap>
      </View>
    );
  }

  // Amin: said silently after the Fatiha.
  return (
    <View style={[styles.block, { backgroundColor: colors.surface }]}>
      {head}
      <Text style={[styles.meaning, { color: colors.textPrimary }]}>{t('guide.sayHint.amin')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: 22, padding: spacing.lg, rowGap: spacing.sm },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  label: { fontFamily: SERIF_SEMI, fontSize: 18 },
  times: { fontSize: 17, fontWeight: '600' },
  arabic: {
    fontFamily: ARABIC_FONT,
    fontSize: 30,
    lineHeight: 58,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  translit: { fontSize: 18, lineHeight: 27 },
  meaning: { fontSize: 17, lineHeight: 25 },
  source: { fontSize: 15 },
  play: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayah: { rowGap: 2 },
  ayahRow: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm },
  ayahText: { flex: 1 },
  pressed: { opacity: 0.6 },
});
