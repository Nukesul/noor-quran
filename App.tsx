import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';
import { SourceSerif4_600SemiBold, SourceSerif4_700Bold } from '@expo-google-fonts/source-serif-4';
import Feather from '@expo/vector-icons/Feather';
import { useFonts } from 'expo-font';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { Scene } from './components/motion';
import { SwipeBack } from './components/SwipeBack';
import { TabBar, TabRootContext } from './components/TabBar';
import { ADHKAR_CATEGORIES } from './constants/adhkar';
import type { HadithCollection } from './constants/hadithCollections';
import type { Inside } from './features/ask/rooms';
import { HomeScreen } from './features/home/HomeScreen';
import { CrashBoundary, noteScreen } from './components/CrashScreen';
import { OnboardingScreen } from './features/onboarding/OnboardingScreen';
import { useOnboardingVisible } from './features/onboarding/onboardingStore';
import { BookmarksProvider } from './hooks/BookmarksProvider';
import { MemoTextsProvider } from './hooks/MemoTextsProvider';
import { QuranTranslationProvider } from './hooks/QuranTranslationProvider';
import { ReaderSettingsProvider } from './hooks/ReaderSettingsProvider';
import { useHifzProgress } from './hooks/useHifzProgress';
import { useReadingProgress } from './hooks/useReadingProgress';
import { useReminderRefresh } from './hooks/useReminders';
import { LanguageProvider } from './locales';
import { Screens, warmUp } from './navigation/lazyScreens';
import {
  backFrom,
  HOME_TAB,
  lookAt,
  movesPlace,
  TABS,
  type DhikrRequest,
  type Screen,
  type Tab,
} from './navigation/screens';
import { dayNumber, isDue } from './services/hifz/schedule';
import { verseId } from './services/hifz/queue';
import { useUpdateChecks } from './services/update/updateStore';
import { useReminderTaps, type ReminderTarget } from './services/reminders/notifications';
import type { StudyRequest } from './services/study/queue';
import { ThemeProvider, useTheme } from './theme';

/**
 * Navigation: four tabs at the bottom, everything else pushed on top of one.
 *
 * The tab roots stay mounted once visited and are only hidden, so switching
 * tabs keeps each one as it was — the tasbih count, the adhkar card, the
 * memorization list. Pushed screens carry where to return.
 */

function AppContent() {
  const { isDark, colors } = useTheme();

  const [screen, setScreen] = useState<Screen>(HOME_TAB);
  /** The tab under whatever is pushed — what back to a tab returns to. */
  const [tab, setTab] = useState<Tab>('today');
  const [visited, setVisited] = useState<ReadonlySet<Tab>>(new Set(['today']));
  const [dhikrRequest, setDhikrRequest] = useState<DhikrRequest & { nonce: number }>({
    mode: 'adhkar',
    nonce: 0,
  });

  const { position, isReady, updatePosition } = useReadingProgress();

  const hifz = useHifzProgress();
  const today = dayNumber(new Date());
  // A quiet dot on the Memorize tab when something is due today.
  const hifzDue = Object.values(hifz.progress).some((entry) => isDue(entry, today));

  /** Each move gets its own id, so the arriving screen plays its entrance; and whether it was a step back. */
  const [move, setMove] = useState({ id: 0, back: false, dir: 0, still: true });
  /** The tab shown under a screen being swiped away. */
  const [peek, setPeek] = useState<Tab | null>(null);

  const go = useCallback((next: Screen, back = false, opts?: { dir?: number; still?: boolean }) => {
    setMove((current) => ({
      id: current.id + 1,
      back,
      dir: opts?.dir ?? 0,
      still: opts?.still ?? false,
    }));
    setPeek(null);
    setScreen(next);
    if (next.name === 'tab') {
      setTab(next.tab);
      setVisited((current) => (current.has(next.tab) ? current : new Set([...current, next.tab])));
    }
  }, []);

  // Tabs slide in from the side of the one tapped.
  const goTab = useCallback(
    (next: Tab) => {
      const dir = Math.sign(TABS.indexOf(next) - TABS.indexOf(tab));
      go({ name: 'tab', tab: next }, false, { dir });
    },
    [go, tab],
  );
  const tabScreen: Screen = { name: 'tab', tab };
  const onboarding = useOnboardingVisible();
  noteScreen(screen.name === 'tab' ? `tab:${tab}` : screen.name);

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

  /** Where an answer of the helper leads: a tab as it is, or a screen on top of the answer. */
  const openRoom = useCallback(
    (room: Inside, from: Screen) => {
      const category = ADHKAR_CATEGORIES.find(({ id }) => room === `adhkar.${id}`)?.id;
      if (category) openDhikr({ mode: 'adhkar', category });
      else if (room === 'tasbih') openDhikr({ mode: 'tasbih' });
      else if (room === 'quran' || room === 'learn') goTab(room);
      else go({ name: room, back: from } as Screen);
    },
    [go, goTab, openDhikr],
  );

  // A tapped reminder opens what it was about.
  useReminderTaps((target: ReminderTarget) => {
    if (target.screen === 'adhkar') openDhikr({ mode: 'adhkar', category: target.category });
    else if (target.screen === 'hifz') goTab('learn');
    else if (target.screen === 'prayer') goTab('today');
    else openHadithAt(HOME_TAB, target.collection, target.book, target.number);
  });

  /** Resuming keeps the saved ayah; opening from the list starts at the top. */
  const continueReading = useCallback(() => {
    go({
      name: 'reader',
      surahNumber: position.surahNumber,
      initialAyahNumber: position.ayahNumber,
      back: HOME_TAB,
    });
  }, [go, position]);

  /** The study screen, on top of wherever it was opened from. */
  const study = useCallback(
    (request: StudyRequest, from: Screen) =>
      go({ name: 'study', request, key: Date.now(), back: from }),
    [go],
  );

  /** Reader → study this ayah (plus whatever is due), and back to the same place. */
  const memorizeFromReader = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      if (screen.name !== 'reader') return;
      study(
        { kind: 'item', id: verseId(surahNumber, ayahNumber) },
        { ...screen, initialAyahNumber: ayahNumber },
      );
    },
    [screen, study],
  );

  const readFrom = useCallback(
    (from: Screen, surahNumber: number, ayahNumber: number) => {
      const back: Screen =
        from.name === 'hifz' ? { ...from, surahNumber, fromAyah: undefined } : from;
      go(lookAt(surahNumber, ayahNumber, back));
    },
    [go],
  );

  // Android's back: one level at a time; from the Quran tab it leaves the app.
  const goBack = useCallback(() => {
    const next = backFrom(screen);
    if (!next) return false;
    go(next, true);
    return true;
  }, [screen, go]);

  // A swipe back has already shown the screen beneath: arrive without an entrance.
  const swipeTarget = backFrom(screen);
  const swipeStart = useCallback(() => {
    if (swipeTarget?.name === 'tab') setPeek(swipeTarget.tab);
  }, [swipeTarget]);
  const swipeCancel = useCallback(() => setPeek(null), []);
  const swipeBack = useCallback(() => {
    if (swipeTarget) go(swipeTarget, true, { still: true });
  }, [swipeTarget, go]);

  // Listened to once, from the start, so it is asked last: a screen that has
  // something of its own to put away (an answer, a search) gets "back" first.
  const latestGoBack = useRef(goBack);
  useEffect(() => {
    latestGoBack.current = goBack;
  }, [goBack]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () =>
      latestGoBack.current(),
    );
    return () => subscription.remove();
  }, []);

  useUpdateChecks();

  // The other screens' code, while the person looks at Home.
  useEffect(warmUp, []);

  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  }, []);

  const onTab = screen.name === 'tab';

  const roots: Record<Tab, () => ReactNode> = {
    today: () => (
      <HomeScreen
        onOpenSettings={() => go({ name: 'settings', back: tabScreen })}
        onOpenQibla={() => go({ name: 'qibla', back: tabScreen })}
        onOpenSetup={() => go({ name: 'prayerSetup', back: tabScreen })}
        onOpenGuide={() => go({ name: 'prayerGuide', back: tabScreen })}
        onOpenSearch={(from) => go({ name: 'ask', from, back: tabScreen })}
        onOpenHadithAt={(collection, book, number) =>
          openHadithAt(tabScreen, collection, book, number)
        }
        position={position}
        onContinue={continueReading}
        onOpenCourse={() => go({ name: 'course', back: tabScreen })}
      />
    ),
    quran: () => (
      <Screens.SurahListScreen
        isShown={onTab && tab === 'quran'}
        // A surah is opened to be read; one ayah, typed as 2:255, to be seen.
        onOpen={(surahNumber, ayahNumber) =>
          go(
            ayahNumber > 1
              ? lookAt(surahNumber, ayahNumber, tabScreen)
              : { name: 'reader', surahNumber, initialAyahNumber: 1, back: tabScreen },
          )
        }
        onSearch={(query) =>
          go({ name: 'search', state: { query, scope: 'all' }, back: tabScreen })
        }
        top={
          <Screens.QuranTabTop
            position={position}
            onContinue={continueReading}
            onOpenBookmarks={() => go({ name: 'bookmarks', back: tabScreen })}
          />
        }
      />
    ),
    dhikr: () => (
      <Screens.DhikrScreen
        request={dhikrRequest}
        onStudy={(id) => study({ kind: 'item', id }, tabScreen)}
        onOpenHadith={(collection, book, number) =>
          openHadithAt(tabScreen, collection, book, number)
        }
      />
    ),
    learn: () =>
      hifz.isReady ? (
        <Screens.LearnScreen
          progress={hifz.progress}
          onStudy={(request) => study(request, tabScreen)}
          onOpenCourse={() => go({ name: 'course', back: tabScreen })}
          onOpenSection={(section) => go({ name: 'hifz', tab: section, back: tabScreen })}
          onOpenPrayerGuide={() => go({ name: 'prayerGuide', back: tabScreen })}
          onOpenHadith={() => go({ name: 'hadith', back: tabScreen })}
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
                  // The page colour is under every screen: they fade in from it, not from
                  // the window of the system, which is white even at night.
                  <View style={[styles.fill, { backgroundColor: colors.background }]}>
                    <TabRootContext.Provider value>
                      {TABS.filter((item) => visited.has(item)).map((item) => (
                        <View
                          key={item}
                          style={[
                            styles.fill,
                            !(onTab && tab === item) && peek !== item && styles.hidden,
                          ]}
                        >
                          {/* A tab arrives softly; coming back to it, a little quicker. */}
                          <Scene
                            id={onTab && tab === item ? `${item}:${move.id}` : item}
                            back={move.back}
                            dir={move.dir}
                            still={move.still}
                          >
                            {roots[item]()}
                          </Scene>
                        </View>
                      ))}
                    </TabRootContext.Provider>

                    {!onTab && (
                      <SwipeBack
                        key={move.id}
                        // Screens with sideways gestures of their own keep them.
                        enabled={
                          SWIPE_BACK_ANYWHERE && !!swipeTarget && !NO_SWIPE_BACK.has(screen.name)
                        }
                        onStart={swipeStart}
                        onCancel={swipeCancel}
                        onBack={swipeBack}
                      >
                        <Scene id={`${screen.name}:${move.id}`} back={move.back} still={move.still}>
                          {renderPushed()}
                        </Scene>
                      </SwipeBack>
                    )}

                    {onTab && (
                      <TabBar
                        tab={tab}
                        onChange={goTab}
                        onHalal={() => go({ name: 'halal', back: tabScreen })}
                        dots={{ learn: hifzDue }}
                      />
                    )}

                    {onboarding && (
                      <OnboardingScreen
                        onStartCourse={() => go({ name: 'course', back: tabScreen })}
                      />
                    )}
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
      if (next) go(next, true);
    };

    switch (screen.name) {
      case 'settings':
        return (
          <Screens.SettingsScreen
            onBack={back}
            onOpenPrayerSetup={() => go({ name: 'prayerSetup', back: screen })}
          />
        );
      case 'qibla':
        return (
          <Screens.QiblaScreen
            onBack={back}
            onChoosePlace={() => go({ name: 'prayerSetup', back: screen })}
          />
        );
      case 'halal':
        return <Screens.HalalScreen onBack={back} />;
      case 'bookmarks':
        return (
          <Screens.BookmarksScreen
            onOpen={(surahNumber, ayahNumber) => go(lookAt(surahNumber, ayahNumber, screen))}
            onBack={back}
          />
        );
      case 'hadith':
        return (
          <Screens.HadithScreen
            collectionId={screen.collectionId}
            book={screen.book}
            focus={screen.focus}
            onOpenCollection={(id) => go({ ...screen, collectionId: id })}
            onOpenBook={(book) => go({ ...screen, book })}
            onStudy={(id) => study({ kind: 'item', id }, screen)}
            onOpenHadithAt={(collection, book, number) =>
              openHadithAt(screen, collection, book, number)
            }
            onAsk={(question) => go({ name: 'ask', question, back: screen })}
            onBack={back}
          />
        );
      case 'ask': {
        const asked = (question: string): Screen => ({ name: 'ask', question, back: screen.back });
        return (
          <Screens.AskScreen
            question={screen.question}
            from={screen.from}
            onBack={back}
            onOpenAyah={(surahNumber, ayahNumber, question) =>
              go(lookAt(surahNumber, ayahNumber, asked(question)))
            }
            onOpenHadith={(collection, book, number, question) =>
              openHadithAt(asked(question), collection, book, number)
            }
            onOpen={(room, question) => openRoom(room, asked(question))}
          />
        );
      }
      case 'search':
        return (
          <Screens.SearchScreen
            initial={screen.state}
            onOpenAyah={(surahNumber, ayahNumber, state) =>
              go(lookAt(surahNumber, ayahNumber, { name: 'search', state, back: screen.back }))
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
            onAsk={(question, state) =>
              go({ name: 'ask', question, back: { name: 'search', state, back: screen.back } })
            }
            onBack={back}
          />
        );
      case 'addText':
        return (
          <Screens.AddTextScreen
            editing={screen.editing}
            // Saved texts are found under "My texts" in memorization.
            onDone={() => go({ name: 'hifz', tab: 'texts', back: { name: 'tab', tab: 'learn' } })}
            onBack={back}
          />
        );
      case 'hifz':
        return hifz.isReady ? (
          <Screens.HifzScreen
            key={`${screen.surahNumber ?? ''}:${screen.fromAyah ?? ''}`}
            initialSurahNumber={screen.surahNumber}
            fromAyah={screen.fromAyah}
            progress={hifz.progress}
            onStudy={(request) => study(request, screen)}
            onOpenReader={(surahNumber, ayahNumber) => readFrom(screen, surahNumber, ayahNumber)}
            section={screen.tab}
            onAddText={() => go({ name: 'addText', back: screen })}
            onEditText={(text) => go({ name: 'addText', editing: text, back: screen })}
            onBack={back}
          />
        ) : null;
      case 'reader':
        return (
          <Screens.ReaderScreen
            // Remount on surah change so scroll position and selection do not carry over.
            key={screen.surahNumber}
            surahNumber={screen.surahNumber}
            initialAyahNumber={screen.initialAyahNumber}
            onAyahChange={(ayahNumber) => {
              if (movesPlace(screen, ayahNumber))
                updatePosition({ surahNumber: screen.surahNumber, ayahNumber });
            }}
            onMemorize={(ayahNumber) => memorizeFromReader(screen.surahNumber, ayahNumber)}
            onBack={back}
          />
        );
      case 'prayerSetup':
        return <Screens.PrayerSetupScreen onBack={back} />;
      case 'prayerGuide':
        return (
          <Screens.PrayerGuideScreen
            onBack={back}
            onPray={(request) => go({ name: 'guidedPrayer', ...request, back: screen })}
          />
        );
      case 'guidedPrayer':
        return (
          <Screens.GuidedPrayerScreen
            key={`${screen.kind}${screen.rakats}${screen.title}`}
            title={screen.title}
            kind={screen.kind}
            rakats={screen.rakats}
            women={screen.women}
            onBack={back}
            onOpenHadith={(collection, book, number) =>
              openHadithAt(screen, collection, book, number)
            }
            onOpenReader={(surahNumber, ayahNumber) => readFrom(screen, surahNumber, ayahNumber)}
          />
        );
      case 'course':
        return (
          <Screens.CourseScreen
            onOpenLesson={(lessonId) =>
              go({ name: 'lesson', lessonId, key: Date.now(), back: screen })
            }
            onBack={back}
          />
        );
      case 'lesson':
        return (
          <Screens.LessonScreen
            key={screen.key}
            lessonId={screen.lessonId}
            onNext={(lessonId) =>
              go({ name: 'lesson', lessonId, key: Date.now(), back: screen.back })
            }
            onClose={back}
          />
        );
      case 'study':
        return (
          <Screens.StudyScreen
            key={screen.key}
            request={screen.request}
            progress={hifz.progress}
            onRate={hifz.rate}
            onUndo={hifz.undo}
            onClose={back}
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
  const [fontsLoaded, fontError] = useFonts({
    AmiriQuran_400Regular,
    SourceSerif4_600SemiBold,
    SourceSerif4_700Bold,
    // The icons too: loaded by themselves, they came in after the first frame.
    ...Feather.font,
  });
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), FONT_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!fontsLoaded && !fontError && !waited) return null;

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <CrashBoundary>
          <ThemeProvider>
            <AppContent />
          </ThemeProvider>
        </CrashBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Pushed screens whose own sideways swipes would fight a swipe back. */
const NO_SWIPE_BACK = new Set<Screen['name']>(['reader', 'hifz']);

/**
 * Off on Android: the phone's own back gesture from the edge already does this,
 * and a swipe from anywhere fired by accident while scrolling — older readers
 * especially lost their place. iOS has no system gesture inside the app.
 */
const SWIPE_BACK_ANYWHERE = Platform.OS === 'ios';

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { display: 'none' },
});
