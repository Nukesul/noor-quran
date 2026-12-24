import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Tap } from '../../components/motion';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../../components/BackButton';
import { NavRow } from '../../components/NavRow';
import { usePrayerState } from '../../services/prayer/prayerStore';
import { ReminderSection } from './ReminderSection';
import { DayPlanSettings } from '../day/DayPlanSettings';
import { UpdateSection } from '../update/UpdateSection';
import { BackupSection } from './BackupSection';
import { PhoneCheck } from './PhoneCheck';
import { OfflineSection } from './OfflineSection';
import { openOnboarding } from '../onboarding/onboardingStore';
import { TRANSLATION_LABEL_KEY } from '../../constants/translationLabels';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { APP_LANGUAGES, LANGUAGE_LABELS, useTranslation, type TranslationKey } from '../../locales';
import type { Edition } from '../../types/quran';
import {
  iconSize,
  lightColors,
  nightColors,
  screenPadding,
  sepiaColors,
  spacing,
  typography,
  useColors,
  useTheme,
  type Colors,
  type ThemeMode,
} from '../../theme';

/** Which build of the APK this is, to tell one download from another. */

interface SettingsScreenProps {
  onBack: () => void;
  /** The city and how the prayer times are counted. */
  onOpenPrayerSetup: () => void;
}

/** A labelled group of rows. Plain heading and spacing — no card, no border. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>{title}</Text>
      {children}
    </View>
  );
}

/**
 * Row label for a translation, chosen by the edition's language rather than by
 * its id, so adding another translation in the same language needs no change
 * here.
 */
const THEME_MODES: readonly ThemeMode[] = ['sky', 'light', 'sepia', 'night', 'system'];

const THEME_LABEL_KEY: Record<ThemeMode, TranslationKey> = {
  sky: 'settings.themeSky',
  system: 'settings.themeSystem',
  light: 'settings.themeLight',
  sepia: 'settings.themeSepia',
  night: 'settings.themeNight',
};

/** One line under each theme: when it is the comfortable choice. */
const THEME_HINT_KEY: Partial<Record<ThemeMode, TranslationKey>> = {
  sky: 'settings.themeSkyHint',
  system: 'settings.themeSystemHint',
  sepia: 'settings.themeSepiaHint',
  night: 'settings.themeNightHint',
};

/** The palette each choice shows, so a theme can be seen before it is picked. */
const THEME_PREVIEW: Record<Exclude<ThemeMode, 'system' | 'sky'>, Colors> = {
  light: lightColors,
  sepia: sepiaColors,
  night: nightColors,
};

/** A small page in the theme's colours: background, ink and the accent mark. */
function ThemeSwatch({ mode }: { mode: ThemeMode }) {
  const colors = useColors();
  const halves =
    mode === 'system' || mode === 'sky' ? [lightColors, nightColors] : [THEME_PREVIEW[mode]];
  return (
    <View style={[styles.swatch, { borderColor: colors.textSecondary }]}>
      {halves.map((palette, index) => (
        <View key={index} style={[styles.swatchHalf, { backgroundColor: palette.background }]}>
          <Text
            style={[styles.swatchText, { color: palette.textPrimary }]}
            allowFontScaling={false}
          >
            {halves.length === 1 ? 'Аа' : 'А'}
          </Text>
          <View style={[styles.swatchDot, { backgroundColor: palette.accent }]} />
        </View>
      ))}
    </View>
  );
}

export function SettingsScreen({ onBack, onOpenPrayerSetup }: SettingsScreenProps) {
  const place = usePrayerState()?.place;
  const { t, language, setLanguage } = useTranslation();
  const { mode: themeMode, setMode: setThemeMode } = useTheme();
  const colors = useColors();
  const { selected, options, selectTranslation } = useQuranTranslation();

  /**
   * Credit for the editions actually on screen, not a fixed pair. Reading in
   * English while the Sources section still credited Kuliev would misstate the
   * attribution the licences require.
   */
  function renderSource(title: string, edition: Edition) {
    return (
      <>
        <Text style={[styles.itemLabel, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.body, { color: colors.textSecondary }]}>{edition.attribution}</Text>
        {edition.version && (
          <Text style={[styles.body, { color: colors.textSecondary }]}>v{edition.version}</Text>
        )}
        {edition.sourceUrl && (
          <Text style={[styles.url, { color: colors.accent }]}>{edition.sourceUrl}</Text>
        )}
      </>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{t('settings.title')}</Text>

        {/* What people come here for first: the language, then the translation. */}
        <Section title={t('settings.language')}>
          {APP_LANGUAGES.map((option) => {
            const isActive = option === language;

            return (
              <Tap
                key={option}
                onPress={() => setLanguage(option)}
                android_ripple={null}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={LANGUAGE_LABELS[option]}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: colors.verseSelected },
                ]}
              >
                <Text
                  style={[
                    styles.rowText,
                    { color: colors.textPrimary },
                    isActive && styles.rowTextActive,
                  ]}
                >
                  {LANGUAGE_LABELS[option]}
                </Text>

                {isActive && <Feather name="check" size={iconSize.action} color={colors.accent} />}
              </Tap>
            );
          })}
        </Section>

        <Section title={t('settings.quranTranslation')}>
          {options.map((option) => {
            const isActive = option.id === selected.id;
            const labelKey = TRANSLATION_LABEL_KEY[option.edition.language];
            const label = labelKey ? t(labelKey) : option.edition.name;

            return (
              <Tap
                key={option.id}
                onPress={() => selectTranslation(option.id)}
                android_ripple={null}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={label}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: colors.verseSelected },
                ]}
              >
                <Text
                  style={[
                    styles.rowText,
                    { color: colors.textPrimary },
                    isActive && styles.rowTextActive,
                  ]}
                >
                  {label}
                </Text>

                {isActive && <Feather name="check" size={iconSize.action} color={colors.accent} />}
              </Tap>
            );
          })}
        </Section>

        <Section title={t('settings.theme')}>
          {THEME_MODES.map((option) => {
            const isActive = option === themeMode;

            return (
              <Tap
                key={option}
                onPress={() => setThemeMode(option)}
                android_ripple={null}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={t(THEME_LABEL_KEY[option])}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: colors.verseSelected },
                ]}
              >
                <ThemeSwatch mode={option} />
                <View style={styles.themeText}>
                  <Text
                    style={[
                      styles.rowText,
                      { color: colors.textPrimary },
                      isActive && styles.rowTextActive,
                    ]}
                  >
                    {t(THEME_LABEL_KEY[option])}
                  </Text>
                  {THEME_HINT_KEY[option] && (
                    <Text style={[styles.themeHint, { color: colors.textSecondary }]}>
                      {t(THEME_HINT_KEY[option] as TranslationKey)}
                    </Text>
                  )}
                </View>

                {isActive && <Feather name="check" size={iconSize.action} color={colors.accent} />}
              </Tap>
            );
          })}
        </Section>

        <Section title={t('prayer.title')}>
          <NavRow
            icon="map-pin"
            title={t('prayer.setup')}
            sub={place?.name ?? t('prayer.noCity')}
            onPress={onOpenPrayerSetup}
          />
        </Section>

        <Section title={t('reminders.title')}>
          <ReminderSection />
        </Section>

        <Section title={t('day.settingsTitle')}>
          <DayPlanSettings />
        </Section>

        <Section title={t('offline.title')}>
          <OfflineSection />
        </Section>

        <Section title={t('backup.title')}>
          <BackupSection />
        </Section>

        <Section title={t('check.title')}>
          <PhoneCheck />
        </Section>

        <Tap
          onPress={() => {
            openOnboarding();
            onBack();
          }}
          accessibilityRole="button"
          radius={14}
          style={styles.introLink}
        >
          <Feather name="info" size={22} color={colors.accent} />
          <Text style={[styles.introText, { color: colors.accent }]}>{t('intro.again')}</Text>
        </Tap>

        <Section title={t('settings.about')}>
          <Text style={[styles.bodyStrong, { color: colors.textPrimary }]}>Noor Quran</Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {t('settings.aboutDescription')}
          </Text>
        </Section>

        {/*
          Informational only. The credit lines and URLs are printed exactly as
          they are stored on each Edition — they are the attribution the source
          licences require, not UI copy, so they are not translated and not
          reworded here. See services/quran/editions.ts and docs/07_Data.md.
        */}
        <Section title={t('settings.sources')}>
          {renderSource(t('settings.sourceArabic'), selected.editions.arabic)}

          <View style={styles.itemSpaced}>
            {renderSource(t('settings.sourceTranslation'), selected.editions.translation)}
          </View>

          {/* Study helps. Credit lines as the licences require — not translated. */}
          <View style={styles.itemSpaced}>
            <Text style={[styles.itemLabel, { color: colors.textPrimary }]}>
              {t('settings.sourceTranslit')}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              Tanzil Project — Transliteration (Latin)
            </Text>
            <Text style={[styles.url, { color: colors.accent }]}>https://tanzil.net</Text>
          </View>
          <View style={styles.itemSpaced}>
            <Text style={[styles.itemLabel, { color: colors.textPrimary }]}>
              {t('settings.sourceTimings')}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              quran-align by Collin Fair — word timings for Mishary Alafasy, CC BY 4.0
            </Text>
            <Text style={[styles.url, { color: colors.accent }]}>
              https://github.com/cpfair/quran-align
            </Text>
          </View>
          <View style={styles.itemSpaced}>
            <Text style={[styles.itemLabel, { color: colors.textPrimary }]}>
              {t('settings.sourceTajweed')}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              quran-tajweed by Collin Fair, CC BY 4.0 — on the Tanzil Uthmani text (2017)
            </Text>
            <Text style={[styles.url, { color: colors.accent }]}>
              https://github.com/cpfair/quran-tajweed
            </Text>
          </View>
          <View style={styles.itemSpaced}>
            <Text style={[styles.itemLabel, { color: colors.textPrimary }]}>
              {t('settings.sourceCities')}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              GeoNames, CC BY 4.0 — via Open-Meteo
            </Text>
            <Text style={[styles.url, { color: colors.accent }]}>https://www.geonames.org</Text>
          </View>
          <View style={styles.itemSpaced}>
            <Text style={[styles.itemLabel, { color: colors.textPrimary }]}>
              {t('settings.sourceProducts')}
            </Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              Open Food Facts, ODbL
            </Text>
            <Text style={[styles.url, { color: colors.accent }]}>
              https://world.openfoodfacts.org
            </Text>
          </View>
        </Section>

        <Section title={t('settings.version')}>
          <UpdateSection />
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  introLink: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 56,
    marginTop: spacing.md,
  },
  introText: { fontSize: 17, fontWeight: '600' },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: screenPadding,
    paddingBottom: spacing.xxl,
  },
  title: {
    ...typography.surahName,
    paddingTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    ...typography.surahLabel,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // Bleeds into the page margin so the press state reads as the page
    // deepening, matching Home and the surah list.
    marginHorizontal: -spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  rowText: {
    ...typography.translation,
  },
  rowTextActive: { fontWeight: '600' },
  themeText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  themeHint: {
    fontSize: 15,
    lineHeight: 20,
    marginTop: 2,
  },
  swatch: {
    flexDirection: 'row',
    width: 48,
    height: 36,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  swatchHalf: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchText: {
    fontSize: 15,
    fontWeight: '600',
  },
  swatchDot: {
    position: 'absolute',
    right: 5,
    bottom: 5,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  itemLabel: {
    ...typography.translation,
    marginBottom: spacing.xs,
  },
  itemSpaced: {
    marginTop: spacing.lg,
  },
  bodyStrong: {
    ...typography.translation,
    marginBottom: spacing.xs,
  },
  body: {
    ...typography.surahMeta,
    lineHeight: 20,
  },
  url: {
    ...typography.surahMeta,
    marginTop: 2,
  },
});
