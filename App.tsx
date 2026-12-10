import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';
import { useFonts } from 'expo-font';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TabBar, TabRootContext } from './components/TabBar';
import type { HadithCollection } from './constants/hadithCollections';
import { BookmarksScreen } from './features/bookmarks/BookmarksScreen';
import { DhikrScreen } from './features/dhikr/DhikrScreen';
import { HadithScreen } from './features/hadith/HadithScreen';
import { HifzScreen } from './features/hifz/HifzScreen';
import { HomeScreen } from './features/home/HomeScreen';
import { AddTextScreen } from './features/memo/AddTextScreen';
import { ReaderScreen } from './features/reader/ReaderScreen';
import { SearchScreen } from './features/search/SearchScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { SurahListScreen } from './features/surahList/SurahListScreen';
import { BookmarksProvider } from './hooks/BookmarksProvider';
import { MemoTextsProvider } from './hooks/MemoTextsProvider';
import { QuranTranslationProvider } from './hooks/QuranTranslationProvider';
import { ReaderSettingsProvider } from './hooks/ReaderSettingsProvider';
import { useHifzProgress } from './hooks/useHifzProgress';
import { useReadingProgress } from './hooks/useReadingProgress';
import { useReminderRefresh } from './hooks/useReminders';
import { LanguageProvider } from './locales';
import {
  backFrom,
  QURAN_TAB,
  TABS,
  type DhikrRequest,
  type Screen,
  type Tab,
} from './navigation/screens';
import { dayNumber, isDue } from './services/hifz/schedule';
import { useReminderTaps, type ReminderTarget } from './services/reminders/notifications';
import { ThemeProvider, useTheme } from './theme';

/**
 * Navigation: four tabs at the bottom, everything else pushed on top of one.
 *
 * The tab roots stay mounted once visited and are only hidden, so switching
 * tabs keeps each one as it was — the tasbih count, the adhkar card, the
 * memorization list. Pushed screens carry where to return.
 */

/**
 * Surahs offered for memorization: Al-Fatihah and the short surahs at the end of
 * the Quran, where people usually start. Progress is stored per ayah, so more
 * surahs can be added here without touching storage.
 */
const HIFZ_SURAHS: readonly number[] = [1, 114, 113, 112, 111, 110, 109, 108, 107, 106, 105];

/** Opening a surah fresh always starts at its first ayah. */
const FIRST_AYAH = 1;

function AppContent() {
  const { isDark } = useTheme();

  const [screen, setScreen] = useState<Screen>(QURAN_TAB);
  /** The tab under whatever is pushed — what back to a tab returns to. */
  const [tab, setTab] = useState<Tab>('quran');
  const [visited, setVisited] = useState<ReadonlySet<Tab>>(new Set(['quran']));
  const [dhikrRequest, setDhikrRequest] = useState<DhikrRequest & { nonce: number }>({
    mode: 'tasbih',
    nonce: 0,
  });

  const { position, isReady, updatePosition } = useReadingProgress();

  const hifz = useHifzProgress();
  const today = dayNumber(new Date());
  // A quiet dot on the Memorize tab when something is due today.
  const hifzDue = Object.values(hifz.progress).some((entry) => isDue(entry, today));

  const go = useCallback((next: Screen) => {
    setScreen(next);
    if (next.name === 'tab') {
      setTab(next.tab);
      setVisited((current) => (current.has(next.tab) ? current : new Set([...current, next.tab])));
    }
  }, []);

  const goTab = useCallback((next: Tab) => go({ name: 'tab', tab: next }), [go]);
  const tabScreen: Screen = { name: 'tab', tab };

  const openDhikr = useCallback(
    (request: DhikrRequest) => {
      setDhikrRequest((current) => ({ ...request, nonce: current.nonce + 1 }));
      goTab('dhikr');
    },
    [goTab],
  );

  const openHadithAt = useCallback(
    (from: Screen, collectionId: HadithCollection['id'], book: number, focus: number) => {
      go({ name: 'hadith', collectionId, book, focus, direct: true, back: from });
    },
    [go],
  );

  // A tapped reminder opens what it was about.
  useReminderTaps((target: ReminderTarget) => {
    if (target.screen === 'adhkar') openDhikr({ mode: 'adhkar', category: target.category });
    else if (target.screen === 'hifz') goTab('hifz');
    else openHadithAt(QURAN_TAB, target.collection, target.book, target.number);
  });

  /** Resuming keeps the saved ayah; opening from the list starts at the top. */
  const continueReading = useCallback(() => {
    go({
      name: 'reader',
      surahNumber: position.surahNumber,
      initialAyahNumber: position.ayahNumber,
      back: QURAN_TAB,
    });
  }, [go, position]);

  /**
   * Reader → memorization at one ayah, and back again. Going between the two
   * for the same surah steps back rather than stacking, so back always leads out.
   */
  const memorizeFromReader = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      if (screen.name !== 'reader') return;
      const here: Screen = { ...screen, initialAyahNumber: ayahNumber };
      if (screen.back.name === 'hifz' && screen.back.surahNumber === surahNumber) {
        go({ ...screen.back, fromAyah: ayahNumber, autoStart: true, back: here });
        return;
      }
      go({ name: 'hifz', surahNumber, fromAyah: ayahNumber, autoStart: true, back: here });
    },
    [screen, go],
  );

  const readFrom = useCallback(
    (from: Screen, surahNumber: number, ayahNumber: number) => {
      if (
        from.name === 'hifz' &&
        from.back.name === 'reader' &&
        from.back.surahNumber === surahNumber
      ) {
        go({ ...from.back, initialAyahNumber: ayahNumber });
        return;
      }
      const back: Screen =
        from.name === 'hifz'
          ? { ...from, surahNumber, fromAyah: undefined, autoStart: false }
          : from;
      go({ name: 'reader', surahNumber, initialAyahNumber: ayahNumber, back });
    },
    [go],
  );

  // Android's back: one level at a time; from the Quran tab it leaves the app.
  const goBack = useCallback(() => {
    const next = backFrom(screen);
    if (!next) return false;
    go(next);
    return true;
  }, [screen, go]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => subscription.remove();
  }, [goBack]);

  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  }, []);

  const onTab = screen.name === 'tab';

  const roots: Record<Tab, () => ReactNode> = {
    quran: () => (
      <HomeScreen
        position={position}
        onContinueReading={continueReading}
        onOpenSurahList={() => go({ name: 'surahList', back: tabScreen })}
        onOpenSettings={() => go({ name: 'settings', back: tabScreen })}
        onOpenBookmarks={() => go({ name: 'bookmarks', back: tabScreen })}
        onOpenSearch={() => go({ name: 'search', back: tabScreen })}
        onOpenToday={() => openDhikr({ mode: 'adhkar' })}
      />
    ),
    dhikr: () => (
      <DhikrScreen
        request={dhikrRequest}
        onOpenHadith={(collection, book, number) =>
          openHadithAt(tabScreen, collection, book, number)
        }
      />
    ),
    hadith: () => (
      <HadithScreen
        onOpenCollection={(id) => go({ name: 'hadith', collectionId: id, back: tabScreen })}
        onOpenBook={() => undefined}
        onMemorize={(draft) => go({ name: 'addText', draft, back: tabScreen })}
        onOpenHadithAt={(collection, book, number) =>
          openHadithAt(tabScreen, collection, book, number)
        }
        onOpenTopic={(topicId) =>
          go({ name: 'search', state: { query: '', topicId, scope: 'all' }, back: tabScreen })
        }
      />
    ),
    hifz: () =>
      hifz.isReady ? (
        <HifzScreen
          surahNumbers={HIFZ_SURAHS}
          progress={hifz.progress}
          activeDays={hifz.activeDays}
          onRate={hifz.rate}
          onUndo={hifz.undo}
          onOpenReader={(surahNumber, ayahNumber) => readFrom(tabScreen, surahNumber, ayahNumber)}
          onAddText={() => go({ name: 'addText', back: tabScreen })}
          onEditText={(text) => go({ name: 'addText', editing: text, back: tabScreen })}
        />
      ) : null,
  };

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <LanguageProvider>
        <QuranTranslationProvider>
          <ReaderSettingsProvider>
            <BookmarksProvider>
              <MemoTextsProvider>
                <ReminderRefresh />
                {isReady && (
                  <View style={styles.fill}>
                    <TabRootContext.Provider value>
                      {TABS.filter((item) => visited.has(item)).map((item) => (
                        <View
                          key={item}
                          style={[styles.fill, !(onTab && tab === item) && styles.hidden]}
                        >
                          {roots[item]()}
                        </View>
                      ))}
                    </TabRootContext.Provider>

                    {!onTab && <View style={styles.fill}>{renderPushed()}</View>}

                    {onTab && <TabBar tab={tab} onChange={goTab} dots={{ hifz: hifzDue }} />}
                  </View>
                )}
              </MemoTextsProvider>
            </BookmarksProvider>
          </ReaderSettingsProvider>
        </QuranTranslationProvider>
      </LanguageProvider>
    </>
  );

  function renderPushed(): ReactNode {
    const back = () => {
      const next = backFrom(screen);
      if (next) go(next);
    };

    switch (screen.name) {
      case 'surahList':
        return (
          <SurahListScreen
            onSelectSurah={(surahNumber) =>
              go({ name: 'reader', surahNumber, initialAyahNumber: FIRST_AYAH, back: screen })
            }
            onBack={back}
          />
        );
      case 'settings':
        return <SettingsScreen onBack={back} />;
      case 'bookmarks':
        return (
          <BookmarksScreen
            onOpen={(surahNumber, ayahNumber) =>
              go({ name: 'reader', surahNumber, initialAyahNumber: ayahNumber, back: screen })
            }
            onBack={back}
          />
        );
      case 'hadith':
        return (
          <HadithScreen
            collectionId={screen.collectionId}
            book={screen.book}
            focus={screen.focus}
            onOpenCollection={(id) => go({ ...screen, collectionId: id })}
            onOpenBook={(book) => go({ ...screen, book })}
            onMemorize={(draft) => go({ name: 'addText', draft, back: screen })}
            onBack={back}
          />
        );
      case 'search':
        return (
          <SearchScreen
            initial={screen.state}
            onOpenAyah={(surahNumber, ayahNumber, state) =>
              go({
                name: 'reader',
                surahNumber,
                initialAyahNumber: ayahNumber,
                back: { name: 'search', state, back: screen.back },
              })
            }
            onOpenHadith={(collectionId, book, focus, state) =>
              go({
                name: 'hadith',
                collectionId,
                book,
                focus,
                direct: true,
                back: { name: 'search', state, back: screen.back },
              })
            }
            onBack={back}
          />
        );
      case 'addText':
        return (
          <AddTextScreen
            draft={screen.draft}
            editing={screen.editing}
            // Saved texts are found under "My texts" in memorization.
            onDone={() => go({ name: 'hifz', tab: 'texts', back: { name: 'tab', tab: 'hifz' } })}
            onBack={back}
          />
        );
      case 'hifz':
        return hifz.isReady ? (
          <HifzScreen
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
            onUndo={hifz.undo}
            onOpenReader={(surahNumber, ayahNumber) => readFrom(screen, surahNumber, ayahNumber)}
            initialTab={screen.tab}
            onAddText={() => go({ name: 'addText', back: screen })}
            onEditText={(text) => go({ name: 'addText', editing: text, back: screen })}
            onBack={back}
          />
        ) : null;
      case 'reader':
        return (
          <ReaderScreen
            // Remount on surah change so scroll position and selection do not carry over.
            key={screen.surahNumber}
            surahNumber={screen.surahNumber}
            initialAyahNumber={screen.initialAyahNumber}
            onAyahChange={(ayahNumber) =>
              updatePosition({ surahNumber: screen.surahNumber, ayahNumber })
            }
            onMemorize={(ayahNumber) => memorizeFromReader(screen.surahNumber, ayahNumber)}
            onBack={back}
          />
        );
      case 'tab':
        return null;
    }
  }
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

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { display: 'none' },
});
