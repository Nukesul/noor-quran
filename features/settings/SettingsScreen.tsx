import Feather from '@expo/vector-icons/Feather';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '../../components/BackButton';
import { Tap } from '../../components/motion';
import { NavRow } from '../../components/NavRow';
import { SafeArea } from '../../components/SafeArea';
import { Sheet } from '../../components/Sheet';
import { TRANSLATION_LABEL_KEY } from '../../constants/translationLabels';
import { useQuranTranslation } from '../../hooks/QuranTranslationProvider';
import { useReminders } from '../../hooks/useReminders';
import { APP_LANGUAGES, LANGUAGE_LABELS, useTranslation, type TranslationKey } from '../../locales';
import { usePrayerState } from '../../services/prayer/prayerStore';
import { REMINDER_IDS } from '../../services/reminders/reminderSettings';
import {
  lightColors,
  nightColors,
  screenPadding,
  sepiaColors,
  SERIF_FONT,
  spacing,
  type,
  useColors,
  useTheme,
  type Colors,
  type ThemeMode,
} from '../../theme';
import { openOnboarding } from '../onboarding/onboardingStore';
import { UpdateSection } from '../update/UpdateSection';
import { AboutSection } from './AboutSection';
import { BackupSection } from './BackupSection';
import { OfflineSection } from './OfflineSection';
import { PhoneCheck } from './PhoneCheck';
import { ReminderSection } from './ReminderSection';

const THEMES: readonly ThemeMode[] = ['sky', 'light', 'sepia', 'night', 'system'];

const THEME_NAME: Record<ThemeMode, TranslationKey> = {
  sky: 'settings.themeSky',
  system: 'settings.themeSystem',
  light: 'settings.themeLight',
  sepia: 'settings.themeSepia',
  night: 'settings.themeNight',
};

/** When each theme is the comfortable choice. */
const THEME_HINT: Partial<Record<ThemeMode, TranslationKey>> = {
  sky: 'settings.themeSkyHint',
  system: 'settings.themeSystemHint',
  sepia: 'settings.themeSepiaHint',
  night: 'settings.themeNightHint',
};

/** What each theme looks like, seen before it is picked: two halves where it changes by itself. */
const THEME_LOOK: Record<ThemeMode, readonly Colors[]> = {
  sky: [lightColors, nightColors],
  system: [lightColors, nightColors],
  light: [lightColors],
  sepia: [sepiaColors],
  night: [nightColors],
};

/** The settings that open in a card of their own, one matter at a time. */
type Matter =
  'language' | 'translation' | 'theme' | 'reminders' | 'offline' | 'backup' | 'check' | 'about';

/**
 * Settings: every matter is one row that says how it is set now, and opens in
 * its own card. The whole list can be taken in at a glance; nobody scrolls past
 * switches that have nothing to do with what they came for.
 */
export function SettingsScreen({
  onBack,
  onOpenPrayerSetup,
}: {
  onBack: () => void;
  /** The city and how the prayer times are counted. */
  onOpenPrayerSetup: () => void;
}) {
  const { t, language, setLanguage } = useTranslation();
  const { mode, setMode } = useTheme();
  const colors = useColors();
  const place = usePrayerState()?.place;
  const { selected, options, selectTranslation } = useQuranTranslation();
  // One copy for the row and the card, so the row tells what the card changed.
  const reminders = useReminders();
  const [matter, setMatter] = useState<Matter | null>(null);
  const close = () => setMatter(null);

  const translationName = (option: (typeof options)[number]) => {
    const key = TRANSLATION_LABEL_KEY[option.edition.language];
    return key ? t(key) : option.edition.name;
  };
  const remindersOn = REMINDER_IDS.filter((id) => reminders.settings[id].enabled).length;

  const CARDS: Record<Matter, { title: string; body: ReactNode }> = {
    language: {
      title: t('settings.language'),
      body: APP_LANGUAGES.map((option) => (
        <Choice
          key={option}
          name={LANGUAGE_LABELS[option]}
          chosen={option === language}
          onPress={() => {
            setLanguage(option);
            close();
          }}
        />
      )),
    },
    translation: {
      title: t('settings.quranTranslation'),
      body: options.map((option) => (
        <Choice
          key={option.id}
          name={translationName(option)}
          chosen={option.id === selected.id}
          onPress={() => {
            selectTranslation(option.id);
            close();
          }}
        />
      )),
    },
    theme: {
      title: t('settings.theme'),
      // Stays open: colours are chosen by trying them.
      body: THEMES.map((option) => {
        const hint = THEME_HINT[option];
        return (
          <Choice
            key={option}
            name={t(THEME_NAME[option])}
            hint={hint && t(hint)}
            chosen={option === mode}
            before={<Swatch looks={THEME_LOOK[option]} />}
            onPress={() => setMode(option)}
          />
        );
      }),
    },
    reminders: { title: t('reminders.title'), body: <ReminderSection {...reminders} /> },
    offline: { title: t('offline.title'), body: <OfflineSection /> },
    backup: { title: t('backup.title'), body: <BackupSection /> },
    check: { title: t('check.title'), body: <PhoneCheck /> },
    about: { title: t('settings.about'), body: <AboutSection /> },
  };
  // The card keeps what it showed while it goes away.
  const [last, setLast] = useState<Matter>('language');
  if (matter && matter !== last) setLast(matter);
  const card = CARDS[matter ?? last];

  return (
    <SafeArea
      style={[styles.screen, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <BackButton onPress={onBack} accessibilityLabel={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text
          style={[styles.title, { color: colors.textPrimary }]}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
        >
          {t('settings.title')}
        </Text>

        <View>
          <NavRow
            icon="globe"
            accent
            title={t('settings.languageRow')}
            sub={LANGUAGE_LABELS[language]}
            onPress={() => setMatter('language')}
          />
          <NavRow
            icon="book-open"
            accent
            title={t('settings.quranTranslation')}
            sub={translationName(selected)}
            onPress={() => setMatter('translation')}
          />
          <NavRow
            icon="sun"
            accent
            title={t('settings.theme')}
            sub={t(THEME_NAME[mode])}
            onPress={() => setMatter('theme')}
          />
        </View>

        <View>
          <NavRow
            icon="map-pin"
            accent
            title={t('prayer.setup')}
            sub={place?.name ?? t('prayer.noCity')}
            onPress={onOpenPrayerSetup}
          />
          <NavRow
            icon="bell"
            accent
            title={t('reminders.title')}
            sub={
              reminders.supported
                ? remindersOn > 0
                  ? t('settings.on', { n: remindersOn })
                  : t('settings.off')
                : undefined
            }
            onPress={() => setMatter('reminders')}
          />
        </View>

        <View>
          <NavRow
            icon="download"
            accent
            title={t('offline.title')}
            sub={t('settings.offlineSub')}
            onPress={() => setMatter('offline')}
          />
          <NavRow
            icon="save"
            accent
            title={t('backup.title')}
            sub={t('settings.backupSub')}
            onPress={() => setMatter('backup')}
          />
          <NavRow
            icon="smartphone"
            accent
            title={t('check.title')}
            sub={t('settings.checkSub')}
            onPress={() => setMatter('check')}
          />
        </View>

        <View>
          <NavRow
            icon="help-circle"
            accent
            title={t('intro.again')}
            onPress={() => {
              openOnboarding();
              onBack();
            }}
          />
          <NavRow
            icon="info"
            accent
            title={t('settings.about')}
            sub={t('settings.aboutSub')}
            onPress={() => setMatter('about')}
          />
          <UpdateSection />
        </View>
      </ScrollView>

      <Sheet shown={matter !== null} title={card.title} onClose={close}>
        {card.body}
      </Sheet>
    </SafeArea>
  );
}

/** One of several, the chosen one marked by its ground and a tick. */
function Choice({
  name,
  hint,
  chosen,
  before,
  onPress,
}: {
  name: string;
  hint?: string;
  chosen: boolean;
  before?: ReactNode;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Tap
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: chosen }}
      radius={18}
      sink={0.985}
      style={[styles.choice, chosen && { backgroundColor: colors.accentSoft }]}
    >
      {before}
      <View style={styles.grow}>
        <Text style={[styles.name, chosen && styles.strong, { color: colors.textPrimary }]}>
          {name}
        </Text>
        {hint && <Text style={[type.small, { color: colors.textSecondary }]}>{hint}</Text>}
      </View>
      {chosen && <Feather name="check" size={24} color={colors.accent} />}
    </Tap>
  );
}

/** A small page in the theme's colours: background, ink and the accent mark. */
function Swatch({ looks }: { looks: readonly Colors[] }) {
  const colors = useColors();
  return (
    <View style={[styles.swatch, { borderColor: colors.textSecondary }]}>
      {looks.map((look, index) => (
        <View key={index} style={[styles.page, { backgroundColor: look.background }]}>
          <Text style={[styles.letters, { color: look.textPrimary }]} allowFontScaling={false}>
            {looks.length === 1 ? 'Аа' : 'А'}
          </Text>
          <View style={[styles.mark, { backgroundColor: look.accent }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xxl, rowGap: spacing.lg },
  title: { fontFamily: SERIF_FONT, fontSize: 32, lineHeight: 42, paddingTop: spacing.sm },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.md,
    minHeight: 64,
    borderRadius: 18,
    paddingVertical: 8,
    marginHorizontal: -12,
    paddingHorizontal: 12,
  },
  grow: { flex: 1 },
  name: { fontSize: 19, lineHeight: 26 },
  strong: { fontWeight: '600' },
  swatch: {
    flexDirection: 'row',
    width: 56,
    height: 44,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  letters: { fontSize: 17, fontWeight: '600' },
  mark: {
    position: 'absolute',
    right: 5,
    bottom: 5,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
