/**
 * Every screen but Home, each read when it is first opened.
 *
 * Reading the code of all of them at launch was a third of the work done before
 * anything was drawn (230 ms against 154 on the emulator). `warmUp` reads them
 * one at a time once Home stands, in the moments the phone is idle, so opening
 * one later does not wait either.
 */
export const Screens = {
  get SurahListScreen() {
    return (
      require('../features/surahList/SurahListScreen') as typeof import('../features/surahList/SurahListScreen')
    ).SurahListScreen;
  },
  get QuranTabTop() {
    return (
      require('../features/home/QuranTabTop') as typeof import('../features/home/QuranTabTop')
    ).QuranTabTop;
  },
  get ReaderScreen() {
    return (
      require('../features/reader/ReaderScreen') as typeof import('../features/reader/ReaderScreen')
    ).ReaderScreen;
  },
  get DhikrScreen() {
    return (
      require('../features/dhikr/DhikrScreen') as typeof import('../features/dhikr/DhikrScreen')
    ).DhikrScreen;
  },
  get LearnScreen() {
    return (
      require('../features/learn/LearnScreen') as typeof import('../features/learn/LearnScreen')
    ).LearnScreen;
  },
  get AskScreen() {
    return (require('../features/ask/AskScreen') as typeof import('../features/ask/AskScreen'))
      .AskScreen;
  },
  get HalalScreen() {
    return (
      require('../features/halal/HalalScreen') as typeof import('../features/halal/HalalScreen')
    ).HalalScreen;
  },
  get PrayerGuideScreen() {
    return (
      require('../features/prayerGuide/PrayerGuideScreen') as typeof import('../features/prayerGuide/PrayerGuideScreen')
    ).PrayerGuideScreen;
  },
  get GuidedPrayerScreen() {
    return (
      require('../features/prayerGuide/GuidedPrayerScreen') as typeof import('../features/prayerGuide/GuidedPrayerScreen')
    ).GuidedPrayerScreen;
  },
  get CourseScreen() {
    return (
      require('../features/course/CourseScreen') as typeof import('../features/course/CourseScreen')
    ).CourseScreen;
  },
  get LessonScreen() {
    return (
      require('../features/course/LessonScreen') as typeof import('../features/course/LessonScreen')
    ).LessonScreen;
  },
  get StudyScreen() {
    return (
      require('../features/study/StudyScreen') as typeof import('../features/study/StudyScreen')
    ).StudyScreen;
  },
  get HifzScreen() {
    return (require('../features/hifz/HifzScreen') as typeof import('../features/hifz/HifzScreen'))
      .HifzScreen;
  },
  get AddTextScreen() {
    return (
      require('../features/memo/AddTextScreen') as typeof import('../features/memo/AddTextScreen')
    ).AddTextScreen;
  },
  get HadithScreen() {
    return (
      require('../features/hadith/HadithScreen') as typeof import('../features/hadith/HadithScreen')
    ).HadithScreen;
  },
  get SearchScreen() {
    return (
      require('../features/search/SearchScreen') as typeof import('../features/search/SearchScreen')
    ).SearchScreen;
  },
  get BookmarksScreen() {
    return (
      require('../features/bookmarks/BookmarksScreen') as typeof import('../features/bookmarks/BookmarksScreen')
    ).BookmarksScreen;
  },
  get QiblaScreen() {
    return (
      require('../features/qibla/QiblaScreen') as typeof import('../features/qibla/QiblaScreen')
    ).QiblaScreen;
  },
  get SettingsScreen() {
    return (
      require('../features/settings/SettingsScreen') as typeof import('../features/settings/SettingsScreen')
    ).SettingsScreen;
  },
  get PrayerSetupScreen() {
    return (
      require('../features/prayer/PrayerSetupScreen') as typeof import('../features/prayer/PrayerSetupScreen')
    ).PrayerSetupScreen;
  },
};

/** Home first: it asks for its data and draws before anything else is read. */
const REST_MS = 1500;

/** Returns what stops it. */
export function warmUp(): () => void {
  const names = Object.keys(Screens) as (keyof typeof Screens)[];
  let idle: number | undefined;
  const next = () => {
    const name = names.shift();
    if (!name) return;
    void Screens[name];
    idle = requestIdleCallback(next);
  };
  const timer = setTimeout(next, REST_MS);
  return () => {
    clearTimeout(timer);
    if (idle !== undefined) cancelIdleCallback(idle);
  };
}
