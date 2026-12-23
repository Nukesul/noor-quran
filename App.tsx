import { AmiriQuran_400Regular } from '@expo-google-fonts/amiri-quran';
import { SourceSerif4_600SemiBold, SourceSerif4_700Bold } from '@expo-google-fonts/source-serif-4';
import { useFonts } from 'expo-font';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Scene } from './components/motion';
import { SwipeBack } from './components/SwipeBack';
import { TabBar, TabRootContext } from './components/TabBar';
import type { HadithCollection } from './constants/hadithCollections';
import { AskScreen } from './features/ask/AskScreen';
import { BookmarksScreen } from './features/bookmarks/BookmarksScreen';
import { DhikrScreen } from './features/dhikr/DhikrScreen';
import { HadithScreen } from './features/hadith/HadithScreen';
import { HifzScreen } from './features/hifz/HifzScreen';
import { HalalScreen } from './features/halal/HalalScreen';
import { HomeScreen } from './features/home/HomeScreen';
import { QiblaScreen } from './features/qibla/QiblaScreen';
import { QuranTabTop } from './features/home/QuranTabTop';
import { AddTextScreen } from './features/memo/AddTextScreen';
import { ReaderScreen } from './features/reader/ReaderScreen';
import { SearchScreen } from './features/search/SearchScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { StudyScreen } from './features/study/StudyScreen';
import { CourseScreen } from './features/course/CourseScreen';
import { GuidedPrayerScreen } from './features/prayerGuide/GuidedPrayerScreen';
import { PrayerGuideScreen } from './features/prayerGuide/PrayerGuideScreen';
import { CrashBoundary, noteScreen } from './components/CrashScreen';
import { OnboardingScreen } from './features/onboarding/OnboardingScreen';
import { useOnboardingVisible } from './features/onboarding/onboardingStore';
import { PrayerSetupScreen } from './features/prayer/PrayerSetupScreen';
import { LessonScreen } from './features/course/LessonScreen';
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
  HOME_TAB,
  TABS,
  type DhikrRequest,
  type Screen,
  type Tab,
} from './navigation/screens';
import { dayNumber, isDue } from './services/hifz/schedule';
import { verseId } from './services/hifz/queue';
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

/**
 * Surahs offered for memorization: Al-Fatihah and the short surahs at the end of
 * the Quran, where people usually start. Progress is stored per ayah, so more
 * surahs can be added here without touching storage.
 */
const HIFZ_SURAHS: readonly number[] = [1, 114, 113, 112, 111, 110, 109, 108, 107, 106, 105];

/** Opening a surah fresh always starts at its first ayah. */
const FIRST_AYAH = 1;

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
  const [move, setMove] = useState({ id: 0, back: false, dir: 0, still: false });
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
      go({ name: 'reader', surahNumber, initialAyahNumber: ayahNumber, back });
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

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => subscription.remove();
  }, [goBack]);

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
        onOpenSearch={() => go({ name: 'ask', back: tabScreen })}
        onOpenHadithAt={(collection, book, number) =>
          openHadithAt(tabScreen, collection, book, number)
        }
        onStudyItem={(id) => study({ kind: 'item', id }, tabScreen)}
        progress={hifz.progress}
        actions={{
          openAdhkar: (category) => openDhikr({ mode: 'adhkar', category }),
          study: (request) => study(request, tabScreen),
          openLesson: (lessonId) =>
            go({ name: 'lesson', lessonId, key: Date.now(), back: tabScreen }),
          openCourse: () => go({ name: 'course', back: tabScreen }),
        }}
      />
    ),
    quran: () => (
      <SurahListScreen
        onSelectSurah={(surahNumber) =>
          go({ name: 'reader', surahNumber, initialAyahNumber: FIRST_AYAH, back: tabScreen })
        }
        top={
          <QuranTabTop
            position={position}
            onContinue={continueReading}
            onOpenBookmarks={() => go({ name: 'bookmarks', back: tabScreen })}
            onOpenSearch={() => go({ name: 'search', back: tabScreen })}
          />
        }
      />
    ),
    dhikr: () => (
      <DhikrScreen
        request={dhikrRequest}
        onStudy={(id) => study({ kind: 'item', id }, tabScreen)}
        onOpenHadith={(collection, book, number) =>
          openHadithAt(tabScreen, collection, book, number)
        }
      />
    ),
    learn: () =>
      hifz.isReady ? (
        <HifzScreen
          surahNumbers={HIFZ_SURAHS}
          progress={hifz.progress}
          onStudy={(request) => study(request, tabScreen)}
          onOpenReader={(surahNumber, ayahNumber) => readFrom(tabScreen, surahNumber, ayahNumber)}
          onAddText={() => go({ name: 'addText', back: tabScreen })}
          onEditText={(text) => go({ name: 'addText', editing: text, back: tabScreen })}
          onOpenCourse={() => go({ name: 'course', back: tabScreen })}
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
                  <View style={styles.fill}>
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
                            veil={colors.background}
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
                        <Scene
                          id={`${screen.name}:${move.id}`}
                          back={move.back}
                          still={move.still}
                          veil={colors.background}
                        >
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
          <SettingsScreen
            onBack={back}
            onOpenPrayerSetup={() => go({ name: 'prayerSetup', back: screen })}
          />
        );
      case 'qibla':
        return (
          <QiblaScreen
            onBack={back}
            onChoosePlace={() => go({ name: 'prayerSetup', back: screen })}
          />
        );
      case 'halal':
        return <HalalScreen onBack={back} />;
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
            onStudy={(id) => study({ kind: 'item', id }, screen)}
            onOpenTopic={(topicId) =>
              go({ name: 'search', state: { query: '', topicId, scope: 'all' }, back: screen })
            }
            onBack={back}
          />
        );
      case 'ask': {
        const asked = (question: string): Screen => ({ name: 'ask', question, back: screen.back });
        return (
          <AskScreen
            question={screen.question}
            onBack={back}
            onOpenAyah={(surahNumber, ayahNumber, question) =>
              go({
                name: 'reader',
                surahNumber,
                initialAyahNumber: ayahNumber,
                back: asked(question),
              })
            }
            onOpenHadith={(collection, book, number, question) =>
              openHadithAt(asked(question), collection, book, number)
            }
            onOpenQibla={() => go({ name: 'qibla', back: screen })}
            onOpenHalal={() => go({ name: 'halal', back: screen })}
            onOpenSetup={() => go({ name: 'prayerSetup', back: screen })}
          />
        );
      }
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
            onDone={() => go({ name: 'hifz', tab: 'texts', back: { name: 'tab', tab: 'learn' } })}
            onBack={back}
          />
        );
      case 'hifz':
        return hifz.isReady ? (
          <HifzScreen
            key={`${screen.surahNumber ?? ''}:${screen.fromAyah ?? ''}`}
            surahNumbers={
              screen.surahNumber && !HIFZ_SURAHS.includes(screen.surahNumber)
                ? [screen.surahNumber, ...HIFZ_SURAHS]
                : HIFZ_SURAHS
            }
            initialSurahNumber={screen.surahNumber}
            fromAyah={screen.fromAyah}
            progress={hifz.progress}
            onStudy={(request) => study(request, screen)}
            onOpenReader={(surahNumber, ayahNumber) => readFrom(screen, surahNumber, ayahNumber)}
            initialTab={screen.tab}
            onAddText={() => go({ name: 'addText', back: screen })}
            onEditText={(text) => go({ name: 'addText', editing: text, back: screen })}
            onOpenCourse={() => go({ name: 'course', back: screen })}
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
      case 'prayerSetup':
        return <PrayerSetupScreen onBack={back} />;
      case 'prayerGuide':
        return (
          <PrayerGuideScreen
            onBack={back}
            onPray={(request) => go({ name: 'guidedPrayer', ...request, back: screen })}
          />
        );
      case 'guidedPrayer':
        return (
          <GuidedPrayerScreen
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
          <CourseScreen
            onOpenLesson={(lessonId) =>
              go({ name: 'lesson', lessonId, key: Date.now(), back: screen })
            }
            onBack={back}
          />
        );
      case 'lesson':
        return (
          <LessonScreen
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
          <StudyScreen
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
  });
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), FONT_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!fontsLoaded && !fontError && !waited) return null;

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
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
