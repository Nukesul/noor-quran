import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Bookmark {
  surahNumber: number;
  ayahNumber: number;
  /** When it was added, for ordering newest first. */
  addedAt: number;
}

const STORAGE_KEY = 'noorquran.bookmarks.v1';

function isBookmark(value: unknown): value is Bookmark {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<Bookmark>;
  return (
    Number.isInteger(item.surahNumber) &&
    Number.isInteger(item.ayahNumber) &&
    typeof item.addedAt === 'number'
  );
}

/** Never rejects: unreadable storage means no bookmarks yet. */
export async function loadBookmarks(): Promise<Bookmark[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isBookmark) : [];
  } catch {
    return [];
  }
}

export async function saveBookmarks(bookmarks: readonly Bookmark[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
  } catch {
    // A lost bookmark is better than a crash mid-reading.
  }
}
