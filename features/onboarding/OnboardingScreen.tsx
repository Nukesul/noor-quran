import Feather from '@expo/vector-icons/Feather';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TabIcon } from '../../components/TabBar';
import { askNotificationPermission, useRescheduleReminders } from '../../hooks/useReminders';
import {
  LANGUAGE_LABELS,
  useTranslation,
  type AppLanguage,
  type TranslationKey,
} from '../../locales';
import type { Tab } from '../../navigation/screens';
import { CityField } from '../prayer/CityField';
import { locate } from '../../services/prayer/location';
import { updatePrayerState, usePrayerState } from '../../services/prayer/prayerStore';
import { remindersSupported } from '../../services/reminders/notifications';
import { SERIF_FONT, SERIF_SEMI, screenPadding, spacing, useColors } from '../../theme';
import { finishOnboarding, openedAgain, saveReadingAnswer } from './onboardingStore';

/** The four tabs, in the bar's order and with its icons: the tour is the map. */
const SECTIONS: { tab: Tab; title: TranslationKey; text: TranslationKey }[] = [
  { tab: 'today', title: 'tabs.today', text: 'intro.todayText' },
  { tab: 'quran', title: 'tabs.quran', text: 'intro.quranTabText' },
  { tab: 'dhikr', title: 'tabs.dhikr', text: 'intro.dhikrText' },
  { tab: 'learn', title: 'tabs.learn', text: 'intro.learnText' },
];

/** Kyrgyz first: the app is made for Kyrgyz speakers. */
const LANGUAGE_ORDER: AppLanguage[] = ['ky', 'ru', 'en'];

const STEPS = 4;

/**
 * First run, four short steps: the language, what is where, can you read
 * Arabic, where you are (prayer times and their reminders). Each can be
 * skipped; nothing here is asked again.
 */
export function OnboardingScreen({ onStartCourse }: { onStartCourse: () => void }) {
  const { t, language, setLanguage } = useTranslation();
  const colors = useColors();
  const prayer = usePrayerState();
  const reschedule = useRescheduleReminders();
  const remindersOn = !!prayer && Object.values(prayer.notify).some(Boolean);
  const [step, setStep] = useState(0);
  const [beginner, setBeginner] = useState(false);
  const [finding, setFinding] = useState(false);
  const [placeNote, setPlaceNote] = useState('');

  // Android's back goes a step back here, and not through the screens beneath.
  // On the first step it closes what Settings opened; on a first run, the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 0) setStep(step - 1);
      else if (openedAgain()) finishOnboarding();
      else return false;
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  const finish = () => {
    finishOnboarding();
    if (beginner) onStartCourse();
  };

  const answer = (value: 'beginner' | 'slow' | 'reader') => {
    saveReadingAnswer(value);
    setBeginner(value !== 'reader');
    setStep(3);
  };

  const chooseLanguage = (value: AppLanguage) => {
    setLanguage(value);
    setStep(1);
  };

  const turnOnReminders = async () => {
    if (!(await askNotificationPermission(t('reminders.title')))) {
      setPlaceNote(t('prayer.notifyDenied'));
      return;
    }
    updatePrayerState((state) => ({
      ...state,
      notify: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
    }));
    reschedule();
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
          {Array.from({ length: STEPS }, (_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                { backgroundColor: index <= step ? colors.accent : colors.divider },
              ]}
            />
          ))}
        </View>
        <Tap onPress={finish} accessibilityRole="button" hitSlop={10}>
          <Text style={[styles.skip, { color: colors.textSecondary }]}>{t('intro.skip')}</Text>
        </Tap>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 0 && (
          <>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('intro.hello')}</Text>
            {/* Asked in all three, since the app may have opened in the wrong one. */}
            <Text style={[styles.lead, { color: colors.textSecondary }]}>
              Тилди тандаңыз · Выберите язык · Choose a language
            </Text>
            <View style={styles.choices}>
              {LANGUAGE_ORDER.map((value) => {
                const active = value === language;
                return (
                  <Tap
                    key={value}
                    onPress={() => chooseLanguage(value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.choice,
                      active
                        ? { backgroundColor: colors.accent }
                        : { borderColor: colors.divider, borderWidth: 1 },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        { color: active ? colors.onAccent : colors.textPrimary },
                      ]}
                    >
                      {LANGUAGE_LABELS[value]}
                    </Text>
                  </Tap>
                );
              })}
            </View>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('intro.lead')}</Text>
            <View style={styles.features}>
              {SECTIONS.map((section) => (
                <View key={section.tab} style={styles.feature}>
                  <View style={[styles.icon, { backgroundColor: colors.surface }]}>
                    <TabIcon tab={section.tab} color={colors.accent} />
                  </View>
                  <View style={styles.featureText}>
                    <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>
                      {t(section.title)}
                    </Text>
                    <Text style={[styles.featureLine, { color: colors.textSecondary }]}>
                      {t(section.text)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            <Text style={[styles.lead, { color: colors.textSecondary }]}>{t('intro.where')}</Text>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{t('welcome.title')}</Text>
            <Text style={[styles.lead, { color: colors.textSecondary }]}>
              {t('intro.readLead')}
            </Text>
            <View style={styles.choices}>
              {(['beginner', 'slow', 'reader'] as const).map((value, index) => (
                <Tap
                  key={value}
                  onPress={() => answer(value)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.choice,
                    index === 0
                      ? { backgroundColor: colors.accent }
                      : { borderColor: colors.divider, borderWidth: 1 },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      { color: index === 0 ? colors.onAccent : colors.textPrimary },
                    ]}
                  >
                    {t(`welcome.${value}`)}
                  </Text>
                </Tap>
              ))}
            </View>
          </>
        )}

        {step === 3 && (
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
              <Tap
                onPress={findMe}
                disabled={finding}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.choice,
                  { backgroundColor: colors.accent },
                  pressed && styles.pressed,
                ]}
              >
                {finding ? (
                  <ActivityIndicator color={colors.onAccent} />
                ) : (
                  <Text style={[styles.choiceText, { color: colors.onAccent }]}>
                    {t('check.findMe')}
                  </Text>
                )}
              </Tap>
            )}
            {!prayer?.place && (
              <CityField
                onChoose={(place) => {
                  setPlaceNote('');
                  updatePrayerState((state) => ({ ...state, place }));
                }}
              />
            )}
            {remindersSupported &&
              prayer?.place &&
              (remindersOn ? (
                <View style={[styles.found, { backgroundColor: colors.accentSoft }]}>
                  <Feather name="bell" size={20} color={colors.accent} />
                  <Text style={[styles.foundText, { color: colors.textPrimary }]}>
                    {t('intro.remindOn')}
                  </Text>
                </View>
              ) : (
                <Tap
                  onPress={() => void turnOnReminders()}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.choice,
                    styles.withIcon,
                    { borderColor: colors.accent, borderWidth: 1.5 },
                    pressed && styles.pressed,
                  ]}
                >
                  <Feather name="bell" size={20} color={colors.accent} />
                  <Text style={[styles.choiceText, { color: colors.accent }]}>
                    {t('intro.remindTurnOn')}
                  </Text>
                </Tap>
              ))}
            {placeNote !== '' && (
              <Text style={[styles.lead, { color: colors.danger }]}>{placeNote}</Text>
            )}
            <Text style={[styles.small, { color: colors.textSecondary }]}>
              {t('intro.placeLater')}
            </Text>
          </>
        )}
      </ScrollView>

      {(step === 1 || step === 3) && (
        <View style={styles.bar}>
          <Tap
            onPress={() => (step === 1 ? setStep(2) : finish())}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.next,
              { backgroundColor: colors.accent },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.nextText, { color: colors.onAccent }]}>
              {step === 1 ? t('intro.next') : beginner ? t('intro.toCourse') : t('intro.begin')}
            </Text>
            <Feather name="arrow-right" size={20} color={colors.onAccent} />
          </Tap>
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
  lead: { fontSize: 17, lineHeight: 24 },
  features: { rowGap: spacing.md, marginVertical: spacing.sm },
  feature: { flexDirection: 'row', columnGap: spacing.md, alignItems: 'flex-start' },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  featureText: { flex: 1, rowGap: 2 },
  featureTitle: { fontFamily: SERIF_SEMI, fontSize: 17 },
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
  withIcon: { flexDirection: 'row', columnGap: spacing.sm },
  found: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    borderRadius: 18,
    padding: spacing.md,
  },
  foundText: { fontFamily: SERIF_SEMI, fontSize: 17, flex: 1 },
  small: { fontSize: 15, lineHeight: 21 },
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
