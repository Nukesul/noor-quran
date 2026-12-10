import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { loadBookmarks, saveBookmarks, type Bookmark } from '../services/bookmarks/bookmarks';

export interface BookmarksValue {
  /** Newest first. */
  bookmarks: Bookmark[];
  isBookmarked: (surahNumber: number, ayahNumber: number) => boolean;
  /** Adds the ayah, or removes it if it is already there. Returns the new state. */
  toggle: (surahNumber: number, ayahNumber: number) => boolean;
  remove: (surahNumber: number, ayahNumber: number) => void;
}

const BookmarksContext = createContext<BookmarksValue | null>(null);

const keyOf = (surah: number, ayah: number) => `${surah}:${ayah}`;

export function BookmarksProvider({ children }: { children: ReactNode }) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const latest = useRef<Bookmark[]>([]);

  useEffect(() => {
    let cancelled = false;
    void loadBookmarks().then((stored) => {
      if (cancelled) return;
      const sorted = [...stored].sort((a, b) => b.addedAt - a.addedAt);
      latest.current = sorted;
      setBookmarks(sorted);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const commit = useCallback((next: Bookmark[]) => {
    latest.current = next;
    setBookmarks(next);
    void saveBookmarks(next);
  }, []);

  const keys = useMemo(
    () => new Set(bookmarks.map((item) => keyOf(item.surahNumber, item.ayahNumber))),
    [bookmarks],
  );

  const isBookmarked = useCallback(
    (surah: number, ayah: number) => keys.has(keyOf(surah, ayah)),
    [keys],
  );

  const remove = useCallback(
    (surah: number, ayah: number) => {
      commit(
        latest.current.filter((item) => !(item.surahNumber === surah && item.ayahNumber === ayah)),
      );
    },
    [commit],
  );

  const toggle = useCallback(
    (surah: number, ayah: number) => {
      const exists = latest.current.some(
        (item) => item.surahNumber === surah && item.ayahNumber === ayah,
      );
      if (exists) {
        remove(surah, ayah);
        return false;
      }
      commit([{ surahNumber: surah, ayahNumber: ayah, addedAt: Date.now() }, ...latest.current]);
      return true;
    },
    [commit, remove],
  );

  const value = useMemo(
    () => ({ bookmarks, isBookmarked, toggle, remove }),
    [bookmarks, isBookmarked, toggle, remove],
  );

  return <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks(): BookmarksValue {
  const value = useContext(BookmarksContext);
  if (!value) throw new Error('useBookmarks must be used inside a BookmarksProvider');
  return value;
}
