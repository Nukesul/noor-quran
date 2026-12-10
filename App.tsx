import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';
import { useFonts } from 'expo-font';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AdhkarScreen } from './features/adhkar/AdhkarScreen';
import { BookmarksScreen } from './features/bookmarks/BookmarksScreen';
import { HadithScreen } from './features/hadith/HadithScreen';
import { AddTextScreen } from './features/memo/AddTextScreen';
import { SearchScreen, type SearchState } from './features/search/SearchScreen';
import { HifzScreen, type HifzTab } from './features/hifz/HifzScreen';
import { HomeScreen } from './features/home/HomeScreen';
import { ReaderScreen } from './features/reader/ReaderScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { SurahListScreen } from './features/surahList/SurahListScreen';
import { BookmarksProvider } from './hooks/BookmarksProvider';
import { MemoTextsProvider } from './hooks/MemoTextsProvider';
import type { HadithCollection } from './constants/hadithCollections';
import type { MemoText, MemoTextDraft } from './services/memo/texts';
import { QuranTranslationProvider } from './hooks/QuranTranslationProvider';
import { ReaderSettingsProvider } from './hooks/ReaderSettingsProvider';
import { useReminderRefresh } from './hooks/useReminders';
import { useReminderTaps, type ReminderTarget } from './services/reminders/notifications';
import type { AdhkarCategoryId } from './constants/adhkar';
import { useHifzProgress } from './hooks/useHifzProgress';
import { useReadingProgress } from './hooks/useReadingProgress';
import { LanguageProvider } from './locales';
import { dayNumber, isDue } from './services/hifz/schedule';
import { ThemeProvider, useTheme } from './theme';

/**
 * Navigation.
 *
 * Three screens held in state. No router: the project has no navigation
 * dependency, and adding one for three screens would cost more than it
 * explains. If deep links or a fourth screen arrive, this is the seam to
 * replace with expo-router — every screen already takes plain props.
 *
 * The Reader and memorization carry the screen to return to, so going back
 * lands where the person came from — including Reader → memorize this ayah →
 * back to the same place in the Reader.
 */
type Screen =
  | { name: 'home' }
  | { name: 'surahList' }
  | { name: 'settings' }
  | { name: 'bookmarks' }
  | {
      name: 'hadith';
      collectionId?: HadithCollection['id'];
      book?: number;
      /** Hadith to scroll to and mark, when opened from search. */
      focus?: number;
      /** Opened straight at a book from elsewhere: back returns there, not up a level. */
      direct?: boolean;
      back: Screen;
    }
  | { name: 'search'; state?: SearchState; back: Screen }
  | { name: 'adhkar'; category?: AdhkarCategoryId; back: Screen }
  | { name: 'addText'; draft?: MemoTextDraft; editing?: MemoText; back: Screen }
  | {
      name: 'hifz';
      /** Surah to open on; the first of the list when absent. */
      surahNumber?: number;
      /** New ayahs start here, when opened from an ayah in the Reader. */
      fromAyah?: number;
      /** Go straight into the cards for `fromAyah`. */
      autoStart?: boolean;
      /** Which list opens: Quran, duas or own texts. */
      tab?: HifzTab;
      back: Screen;
    }
  | {
      name: 'reader';
      surahNumber: number;
      /** Where to open. 1 unless a saved position is being restored. */
      initialAyahNumber: number;
      back: Screen;
    };

/**
 * Surahs offered for memorization: Al-Fatihah and the short surahs at the end of
 * the Quran, where people usually start. Progress is stored per ayah, so more
 * surahs can be added here without touching storage.
 */
const HIFZ_SURAHS: readonly number[] = [1, 114, 113, 112, 111, 110, 109, 108, 107, 106, 105];

/** Opening a surah fresh always starts at its first ayah. */
const FIRST_AYAH = 1;

const HOME: Screen = { name: 'home' };

/**
 * The app's content, separated so it can read the theme for the status bar.
 *
 * StatusBar style must be "light" on a dark background and "dark" on a light
 * one, so it has to live inside the ThemeProvider.
 */
function AppContent() {
  const { isDark } = useTheme();

  const [screen, setScreen] = useState<Screen>({ name: 'home' });

  // Where storage lives. This component knows a position exists and how to
  // change it, and nothing about how it is stored.
  const { position, isReady, updatePosition } = useReadingProgress();

  const hifz = useHifzProgress();
  const today = dayNumber(new Date());
  const hifzCounts = {
    // Every surah, not only the offered list: any ayah can be memorized from the Reader.
    due: Object.values(hifz.progress).filter((entry) => isDue(entry, today)).length,
    learned: Object.keys(hifz.progress).length,
  };

  /** Resuming keeps the saved ayah; opening from the list starts at the top. */
  const continueReading = useCallback(() => {
    setScreen({
      name: 'reader',
      surahNumber: position.surahNumber,
      back: HOME,
      initialAyahNumber: position.ayahNumber,
    });
  }, [position]);

  // Opening a surah does not touch the saved place. It used to overwrite it
  // with the surah's first ayah on the spot, so a stray tap in the list erased
  // where the reader had stopped. The Reader saves its own position once they
  // actually read or select something.
  const openSurahFromList = useCallback((surahNumber: number) => {
    setScreen({
      name: 'reader',
      surahNumber,
      back: { name: 'surahList' },
      initialAyahNumber: FIRST_AYAH,
    });
  }, []);

  const handleAyahChange = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      updatePosition({ surahNumber, ayahNumber });
    },
    [updatePosition],
  );

  const openSurahList = useCallback(() => {
    setScreen({ name: 'surahList' });
  }, []);

  const openHome = useCallback(() => {
    setScreen({ name: 'home' });
  }, []);

  const openSettings = useCallback(() => {
    setScreen({ name: 'settings' });
  }, []);

  const openBookmarks = useCallback(() => {
    setScreen({ name: 'bookmarks' });
  }, []);

  const openBookmark = useCallback((surahNumber: number, ayahNumber: number) => {
    setScreen({
      name: 'reader',
      surahNumber,
      initialAyahNumber: ayahNumber,
      back: { name: 'bookmarks' },
    });
  }, []);

  const openHadith = useCallback(() => {
    setScreen({ name: 'hadith', back: HOME });
  }, []);

  /** Back inside the hadith screen goes up one level: book → collection → list. */
  const hadithBack = useCallback(() => {
    if (screen.name !== 'hadith') return;
    if (screen.direct) setScreen(screen.back);
    else if (screen.book !== undefined) setScreen({ ...screen, book: undefined });
    else if (screen.collectionId) setScreen({ ...screen, collectionId: undefined });
    else setScreen(screen.back);
  }, [screen]);

  const addTextFrom = useCallback(
    (from: Screen, values: { draft?: MemoTextDraft; editing?: MemoText }) => {
      setScreen({ name: 'addText', ...values, back: from });
    },
    [],
  );

  const openAdhkar = useCallback(() => {
    setScreen({ name: 'adhkar', back: HOME });
  }, []);

  /** One hadith in its book, opened from Home or adhkar; back returns where it came from. */
  const openHadithAt = useCallback(
    (from: Screen, collectionId: HadithCollection['id'], book: number, focus: number) => {
      setScreen({ name: 'hadith', collectionId, book, focus, direct: true, back: from });
    },
    [],
  );

  // A tapped reminder opens what it was about.
  useReminderTaps((target: ReminderTarget) => {
    if (target.screen === 'adhkar')
      setScreen({ name: 'adhkar', category: target.category, back: HOME });
    else if (target.screen === 'hifz') setScreen({ name: 'hifz', back: HOME });
    else openHadithAt(HOME, target.collection, target.book, target.number);
  });

  const openSearch = useCallback(() => {
    setScreen({ name: 'search', back: HOME });
  }, []);

  const openHifz = useCallback(() => {
    setScreen({ name: 'hifz', back: HOME });
  }, []);

  /**
   * Reader → memorization at one ayah, and back again.
   *
   * Going between the two for the same surah steps back rather than stacking a
   * new screen each time, so back always leads out, never round in circles.
   */
  const memorizeFromReader = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      if (screen.name !== 'reader') return;
      const here: Screen = { ...screen, initialAyahNumber: ayahNumber };

      if (screen.back.name === 'hifz' && screen.back.surahNumber === surahNumber) {
        setScreen({ ...screen.back, fromAyah: ayahNumber, autoStart: true, back: here });
        return;
      }
      setScreen({ name: 'hifz', surahNumber, fromAyah: ayahNumber, autoStart: true, back: here });
    },
    [screen],
  );

  const readFromHifz = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      if (screen.name !== 'hifz') return;

      if (screen.back.name === 'reader' && screen.back.surahNumber === surahNumber) {
        setScreen({ ...screen.back, initialAyahNumber: ayahNumber });
        return;
      }
      setScreen({
        name: 'reader',
        surahNumber,
        initialAyahNumber: ayahNumber,
        back: { ...screen, surahNumber, fromAyah: undefined, autoStart: false },
      });
    },
    [screen],
  );

  // Android's hardware back button, one level at a time: Reader returns to
  // wherever it was opened from, the list returns Home, and Home falls through
  // to the system so back still closes the app from the top of the stack.
  const goBack = useCallback(() => {
    if (screen.name === 'hadith') {
      hadithBack();
      return true;
    }

    if (
      screen.name === 'reader' ||
      screen.name === 'hifz' ||
      screen.name === 'addText' ||
      screen.name === 'search' ||
      screen.name === 'adhkar'
    ) {
      setScreen(screen.back);
      return true;
    }

    if (screen.name === 'surahList' || screen.name === 'settings' || screen.name === 'bookmarks') {
      openHome();
      return true;
    }

    return false;
  }, [screen, openHome, hadithBack]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => subscription.remove();
  }, [goBack]);

  /**
   * The app is portrait, and says so here rather than in the manifest.
   *
   * A manifest-level `orientation: "portrait"` cannot be relaxed for one screen,
   * and it silently beat the Reader's 180° request — the setting persisted and
   * the control lit up while the screen stayed resolutely upright. Declaring the
   * default in code keeps every screen portrait exactly as before, while leaving
   * the Reader free to ask for the other way up.
   */
  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  }, []);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/*
        Both gates read their own AsyncStorage key and neither blocks the other:
        LanguageProvider holds back until the saved language is known, and
        `isReady` until the saved reading position is. Each is set in a
        `finally`, so a storage failure still opens the app on its default.
      */}
      <LanguageProvider>
        <QuranTranslationProvider>
          <ReaderSettingsProvider>
            <BookmarksProvider>
              <MemoTextsProvider>
                <ReminderRefresh />
                {isReady && (
                  <>
                    {screen.name === 'home' && (
                      <HomeScreen
                        position={position}
                        onContinueReading={continueReading}
                        onOpenHifz={openHifz}
                        hifzCounts={hifzCounts}
                        onOpenSurahList={openSurahList}
                        onOpenSettings={openSettings}
                        onOpenBookmarks={openBookmarks}
                        onOpenHadith={openHadith}
                        onOpenSearch={openSearch}
                        onOpenAdhkar={openAdhkar}
                        onOpenHadithAt={(collection, book, number) =>
                          openHadithAt(screen, collection, book, number)
                        }
                      />
                    )}

                    {screen.name === 'adhkar' && (
                      <AdhkarScreen
                        initialCategory={screen.category}
                        // Remembered, so coming back from a hadith lands on the same list.
                        onCategoryChange={(category) => setScreen({ ...screen, category })}
                        onOpenHadith={(collection, book, number) =>
                          openHadithAt(screen, collection, book, number)
                        }
                        onBack={() => setScreen(screen.back)}
                      />
                    )}

                    {screen.name === 'surahList' && (
                      <SurahListScreen onSelectSurah={openSurahFromList} onBack={openHome} />
                    )}

                    {screen.name === 'settings' && <SettingsScreen onBack={openHome} />}

                    {screen.name === 'hadith' && (
                      <HadithScreen
                        collectionId={screen.collectionId}
                        book={screen.book}
                        focus={screen.focus}
                        onOpenCollection={(id) => setScreen({ ...screen, collectionId: id })}
                        onOpenBook={(book) => setScreen({ ...screen, book })}
                        onMemorize={(draft) => addTextFrom(screen, { draft })}
                        onBack={hadithBack}
                      />
                    )}

                    {screen.name === 'search' && (
                      <SearchScreen
                        initial={screen.state}
                        onOpenAyah={(surahNumber, ayahNumber, state) =>
                          setScreen({
                            name: 'reader',
                            surahNumber,
                            initialAyahNumber: ayahNumber,
                            back: { name: 'search', state, back: screen.back },
                          })
                        }
                        onOpenHadith={(collectionId, book, focus, state) =>
                          setScreen({
                            name: 'hadith',
                            collectionId,
                            book,
                            focus,
                            direct: true,
                            back: { name: 'search', state, back: screen.back },
                          })
                        }
                        onBack={() => setScreen(screen.back)}
                      />
                    )}

                    {screen.name === 'addText' && (
                      <AddTextScreen
                        draft={screen.draft}
                        editing={screen.editing}
                        // Saved texts are found under "My texts" in memorization.
                        onDone={() => setScreen({ name: 'hifz', tab: 'texts', back: HOME })}
                        onBack={() => setScreen(screen.back)}
                      />
                    )}

                    {screen.name === 'bookmarks' && (
                      <BookmarksScreen onOpen={openBookmark} onBack={openHome} />
                    )}

                    {screen.name === 'hifz' && hifz.isReady && (
                      <HifzScreen
                        // A new start point (from the Reader) starts a fresh screen.
                        key={`${screen.surahNumber ?? ''}:${screen.fromAyah ?? ''}:${screen.autoStart ? 1 : 0}`}
                        surahNumbers={
                          screen.surahNumber && !HIFZ_SURAHS.includes(screen.surahNumber)
                            ? [screen.surahNumber, ...HIFZ_SURAHS]
                            : HIFZ_SURAHS
                        }
                        initialSurahNumber={screen.surahNumber}
                        fromAyah={screen.fromAyah}
                        autoStart={screen.autoStart}
                        progress={hifz.progress}
                        activeDays={hifz.activeDays}
                        onRate={hifz.rate}
                        onOpenReader={readFromHifz}
                        initialTab={screen.tab}
                        onAddText={() => addTextFrom(screen, {})}
                        onEditText={(text) => addTextFrom(screen, { editing: text })}
                        onBack={() => setScreen(screen.back)}
                      />
                    )}

                    {screen.name === 'reader' && (
                      <ReaderScreen
                        // Remount on surah change so scroll position and verse selection
                        // do not carry over from the previous surah.
                        key={screen.surahNumber}
                        surahNumber={screen.surahNumber}
                        initialAyahNumber={screen.initialAyahNumber}
                        onAyahChange={(ayahNumber) =>
                          handleAyahChange(screen.surahNumber, ayahNumber)
                        }
                        onMemorize={(ayahNumber) =>
                          memorizeFromReader(screen.surahNumber, ayahNumber)
                        }
                        onBack={() => setScreen(screen.back)}
                      />
                    )}
                  </>
                )}
              </MemoTextsProvider>
            </BookmarksProvider>
          </ReaderSettingsProvider>
        </QuranTranslationProvider>
      </LanguageProvider>
    </>
  );
}

/** Tops up scheduled reminders at launch; needs the interface language, so it sits inside it. */
function ReminderRefresh() {
  useReminderRefresh();
  return null;
}

/** Longest the app waits for the Arabic font before drawing with the system one. */
const FONT_WAIT_MS = 1500;

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ AmiriQuran_400Regular });
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), FONT_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!fontsLoaded && !fontError && !waited) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
