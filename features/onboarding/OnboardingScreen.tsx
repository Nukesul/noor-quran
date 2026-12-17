import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTranslation, type TranslationKey } from '../../locales';
import { locate } from '../../services/prayer/location';
import { updatePrayerState, usePrayerState } from '../../services/prayer/prayerStore';
import { SERIF_FONT, SERIF_SEMI, screenPadding, spacing, useColors } from '../../theme';
import { finishOnboarding, saveReadingAnswer } from './onboardingStore';

type Icon = 'book-open' | 'edit-3' | 'layers' | 'clock' | 'sun' | 'feather';

/** What the app holds, one line each — the first thing a new person needs. */
const FEATURES: { icon: Icon; title: TranslationKey; text: TranslationKey }[] = [
  { icon: 'book-open', title: 'intro.quran', text: 'intro.quranText' },
  { icon: 'edit-3', title: 'intro.read', text: 'intro.readText' },
  { icon: 'layers', title: 'intro.hifz', text: 'intro.hifzText' },
  { icon: 'clock', title: 'intro.prayer', text: 'intro.prayerText' },
  { icon: 'sun', title: 'intro.dhikr', text: 'intro.dhikrText' },
  { icon: 'feather', title: 'intro.hadith', text: 'intro.hadithText' },
];

/**
 * First run, three short steps: what is here, can you read Arabic, where you
 * are (for prayer times). Each can be skipped; nothing here is asked again.
 */
export function OnboardingScreen({ onStartCourse }: { onStartCourse: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const prayer = usePrayerState();
  const [step, setStep] = useState(0);
  const [beginner, setBeginner] = useState(false);
  const [finding, setFinding] = useState(false);
  const [placeNote, setPlaceNote] = useState('');

  const finish = () => {
    finishOnboarding();
    if (beginner) onStartCourse();
  };

  const answer = (value: 'beginner' | 'slow' | 'reader') => {
    saveReadingAnswer(value);
    setBeginner(value !== 'reader');
    setStep(2);
  };

  const findMe = async () => {
    setFinding(true);
    setPlaceNote('');
    const found = await locate();
    setFinding(false);
    if ('place' in found) {
      updatePrayerState((state) => ({ ...state, place: found.place }));
    } else {
      setPlaceNote(t(found.error === 'denied' ? 'check.locationDenied' : 'check.locationFailed'));
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <View style={styles.dots}>
          {[0, 1, 2].map((index) => (
            <View
              key={index}
              style={[
                styles.dot,
                { backgroundColor: index <= step ? colors.accent : colors.divider },
              ]}
            />
          ))}
        </View>
        <Pressable onPress={finish} accessibilityRole="button" hitSlop={10}>
          <Text style={[styles.skip, { color: colors.textSecondary }]}>{t('intro.skip')}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('intro.hello')}</Text>
            <Text style={[styles.lead, { color: colors.textSecondary }]}>{t('intro.lead')}</Text>
            <View style={styles.features}>
              {FEATURES.map((feature) => (
                <View key={feature.title} style={styles.feature}>
                  <View style={[styles.icon, { backgroundColor: colors.surface }]}>
                    <Feather name={feature.icon} size={20} color={colors.accent} />
                  </View>
                  <View style={styles.featureText}>
                    <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>
                      {t(feature.title)}
                    </Text>
                    <Text style={[styles.featureLine, { color: colors.textSecondary }]}>
                      {t(feature.text)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            <Text style={[styles.lead, { color: colors.textSecondary }]}>{t('intro.where')}</Text>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('welcome.title')}</Text>
            <Text style={[styles.lead, { color: colors.textSecondary }]}>
              {t('intro.readLead')}
            </Text>
            <View style={styles.choices}>
              {(['beginner', 'slow', 'reader'] as const).map((value, index) => (
                <Pressable
                  key={value}
                  onPress={() => answer(value)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.choice,
                    index === 0
                      ? { backgroundColor: colors.textPrimary }
                      : { borderColor: colors.divider, borderWidth: 1 },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      { color: index === 0 ? colors.background : colors.textPrimary },
                    ]}
                  >
                    {t(`welcome.${value}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {t('intro.placeTitle')}
            </Text>
            <Text style={[styles.lead, { color: colors.textSecondary }]}>
              {t('intro.placeLead')}
            </Text>
            {prayer?.place ? (
              <View style={[styles.found, { backgroundColor: colors.surface }]}>
                <Feather name="map-pin" size={20} color={colors.accent} />
                <Text style={[styles.foundText, { color: colors.textPrimary }]}>
                  {prayer.place.name ||
                    `${prayer.place.latitude.toFixed(2)}, ${prayer.place.longitude.toFixed(2)}`}
                </Text>
              </View>
            ) : (
              <Pressable
                onPress={findMe}
                disabled={finding}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.choice,
                  { backgroundColor: colors.textPrimary },
                  pressed && styles.pressed,
                ]}
              >
                {finding ? (
                  <ActivityIndicator color={colors.background} />
                ) : (
                  <Text style={[styles.choiceText, { color: colors.background }]}>
                    {t('check.findMe')}
                  </Text>
                )}
              </Pressable>
            )}
            {placeNote !== '' && (
              <Text style={[styles.lead, { color: '#B3412F' }]}>{placeNote}</Text>
            )}
            <Text style={[styles.small, { color: colors.textSecondary }]}>
              {t('intro.placeLater')}
            </Text>
          </>
        )}
      </ScrollView>

      {step !== 1 && (
        <View style={styles.bar}>
          <Pressable
            onPress={() => (step === 0 ? setStep(1) : finish())}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.next,
              { backgroundColor: colors.accent },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.nextText, { color: colors.onAccent }]}>
              {step === 0 ? t('intro.next') : beginner ? t('intro.toCourse') : t('intro.begin')}
            </Text>
            <Feather name="arrow-right" size={20} color={colors.onAccent} />
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    minHeight: 52,
  },
  dots: { flexDirection: 'row', columnGap: 6 },
  dot: { width: 28, height: 5, borderRadius: 3 },
  skip: { fontSize: 15 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl, rowGap: spacing.md },
  title: { fontFamily: SERIF_FONT, fontSize: 32, lineHeight: 40, marginTop: spacing.md },
  lead: { fontSize: 16, lineHeight: 23 },
  features: { rowGap: spacing.md, marginVertical: spacing.sm },
  feature: { flexDirection: 'row', columnGap: spacing.md, alignItems: 'flex-start' },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  featureText: { flex: 1, rowGap: 2 },
  featureTitle: { fontFamily: SERIF_SEMI, fontSize: 18 },
  featureLine: { fontSize: 15, lineHeight: 21 },
  choices: { rowGap: spacing.sm, marginTop: spacing.sm },
  choice: {
    minHeight: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  choiceText: { fontSize: 17, fontWeight: '600' },
  found: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    borderRadius: 18,
    padding: spacing.md,
  },
  foundText: { fontFamily: SERIF_SEMI, fontSize: 18, flex: 1 },
  small: { fontSize: 14, lineHeight: 20 },
  bar: { paddingHorizontal: screenPadding, paddingBottom: spacing.sm },
  next: {
    minHeight: 58,
    borderRadius: 29,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: spacing.xs,
  },
  nextText: { fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
