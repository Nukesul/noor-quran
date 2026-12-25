import type { PrayerKind } from '../services/prayerGuide/steps';
import type { AdhkarCategoryId } from '../constants/adhkar';
import type { HadithCollection } from '../constants/hadithCollections';
import type { SearchState } from '../features/search/SearchScreen';
import type { HifzTab } from '../features/hifz/HifzScreen';
import type { MemoText } from '../services/memo/texts';
import type { StudyRequest } from '../services/study/queue';

/**
 * Where the app is.
 *
 * Four tabs are the roots. Everything else is pushed on top of one and
 * carries the screen to return to, so back always lands where the person came
 * from — including Reader → memorize this ayah → back to the same place.
 */
/**
 * Four tabs, one question each: what is today (prayer times, the task of now,
 * where reading stopped), the Quran, what to say (adhkar, tasbih), and what to
 * learn (reading Arabic, memorizing, how to pray, hadith).
 */
export type Tab = 'today' | 'quran' | 'dhikr' | 'learn';

export const TABS: readonly Tab[] = ['today', 'quran', 'dhikr', 'learn'];

export type DhikrMode = 'tasbih' | 'adhkar';

export type Screen =
  | { name: 'tab'; tab: Tab }
  | { name: 'settings'; back: Screen }
  | { name: 'bookmarks'; back: Screen }
  | { name: 'qibla'; back: Screen }
  /** "Is it halal?": a product's ingredients, read against a list. */
  | { name: 'halal'; back: Screen }
  | {
      name: 'hadith';
      collectionId?: HadithCollection['id'];
      book?: number;
      /** Hadith to scroll to and mark, when opened from search, Home or adhkar. */
      focus?: number;
      /** Opened straight at a book from elsewhere: back returns there, not up a level. */
      direct?: boolean;
      back: Screen;
    }
  /** The one field on Today: ask for an ayah, a hadith, a prayer's time. */
  | { name: 'ask'; question?: string; from?: number; back: Screen }
  | { name: 'search'; state?: SearchState; back: Screen }
  /** The study screen, on its own: the tab bar steps aside so a thumb cannot miss. */
  | { name: 'study'; request: StudyRequest; key: number; back: Screen }
  /** The reading course: its map, and one lesson on top of it. */
  | { name: 'course'; back: Screen }
  /** The city and how the prayer times are counted. The times themselves are on Today. */
  | { name: 'prayerSetup'; back: Screen }
  /** How to pray (Hanafi): sections, and praying along step by step. */
  | { name: 'prayerGuide'; back: Screen }
  | {
      name: 'guidedPrayer';
      kind: PrayerKind;
      rakats: number;
      title: string;
      women: boolean;
      back: Screen;
    }
  | { name: 'lesson'; lessonId: string; key: number; back: Screen }
  | { name: 'addText'; editing?: MemoText; back: Screen }
  | {
      name: 'hifz';
      /** Surah to open on; the first of the list when absent. */
      surahNumber?: number;
      /** New ayahs start here, when opened from an ayah in the Reader. */
      fromAyah?: number;
      /** Which list opens: Quran, duas or own texts. */
      tab?: HifzTab;
      back: Screen;
    }
  | {
      name: 'reader';
      surahNumber: number;
      /** Where to open. 1 unless a saved position is being restored. */
      initialAyahNumber: number;
      /** When it was opened only to see one ayah: from a search, an answer, a bookmark. */
      lookedAt?: number;
      back: Screen;
    };

type ReaderScreen = Extract<Screen, { name: 'reader' }>;

/** The reader opened at one ayah somebody asked to see. */
export function lookAt(
  surahNumber: number,
  ayahNumber: number,
  back: Screen,
  now = Date.now(),
): ReaderScreen {
  return { name: 'reader', surahNumber, initialAyahNumber: ayahNumber, lookedAt: now, back };
}

const LOOK_MS = 60_000;
const LOOK_AYAHS = 3;

/**
 * Whether "Continue reading" follows what the reader shows now.
 *
 * Reading through the Quran keeps one place, and looking up an ayah must not
 * lose it. A look turns into reading when the person stays and reads on.
 */
export function movesPlace(
  { lookedAt, initialAyahNumber }: ReaderScreen,
  ayahNumber: number,
  now = Date.now(),
): boolean {
  if (lookedAt === undefined) return true;
  return now - lookedAt >= LOOK_MS && ayahNumber >= initialAyahNumber + LOOK_AYAHS;
}

export const HOME_TAB: Screen = { name: 'tab', tab: 'today' };

/** Requested state of the Dhikr tab when something opens it (Home's "Today", a reminder). */
export interface DhikrRequest {
  mode: DhikrMode;
  category?: AdhkarCategoryId;
}

/**
 * The screen Android's back leads to, or null to leave the app.
 * Inside a hadith collection back goes up one level: book → collection → tab.
 */
export function backFrom(screen: Screen): Screen | null {
  if (screen.name === 'tab') return screen.tab === 'today' ? null : HOME_TAB;
  // Hadith goes up one level at a time — book → collection → the list of
  // collections — unless it was opened straight at a hadith from elsewhere.
  if (screen.name === 'hadith' && !screen.direct) {
    if (screen.book !== undefined) return { ...screen, book: undefined };
    if (screen.collectionId !== undefined) {
      return { ...screen, collectionId: undefined, focus: undefined };
    }
  }
  return screen.back;
}
