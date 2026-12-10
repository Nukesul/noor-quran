import { useCallback, useEffect, useState } from 'react';

import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import {
  loadHadithCorpus,
  loadQuranCorpus,
  type CorpusLanguage,
  type HadithEntry,
  type QuranEntry,
} from '../../services/search/corpus';

export type CorpusState = 'missing' | 'loading' | 'ready' | 'error';

type CollectionId = HadithCollection['id'];

// Parsed corpora survive leaving the search screen, so coming back is instant.
const cache = {
  quran: new Map<CorpusLanguage, QuranEntry[]>(),
  hadith: new Map<string, HadithEntry[]>(),
};

export interface SearchCorpus {
  quran: QuranEntry[] | null;
  quranState: CorpusState;
  hadith: Partial<Record<CollectionId, HadithEntry[]>>;
  hadithState: Record<CollectionId, CorpusState>;
  downloadQuran: () => void;
  downloadHadith: (id: CollectionId) => void;
}

/**
 * The search texts: whatever is already on the phone opens by itself; the
 * rest waits for a tap, since each is a download of a few megabytes.
 */
export function useSearchCorpus(
  quranLanguage: CorpusLanguage,
  hadithLanguage: CorpusLanguage,
): SearchCorpus {
  const [quran, setQuran] = useState<QuranEntry[] | null>(cache.quran.get(quranLanguage) ?? null);
  const [quranState, setQuranState] = useState<CorpusState>(quran ? 'ready' : 'loading');

  const initialHadith: Partial<Record<CollectionId, HadithEntry[]>> = {};
  const initialStates = {} as Record<CollectionId, CorpusState>;
  for (const { id } of HADITH_COLLECTIONS) {
    const entries = cache.hadith.get(`${hadithLanguage}:${id}`);
    if (entries) initialHadith[id] = entries;
    initialStates[id] = entries ? 'ready' : 'loading';
  }
  const [hadith, setHadith] = useState(initialHadith);
  const [hadithState, setHadithState] = useState(initialStates);

  const loadQuran = useCallback(
    async (allowDownload: boolean) => {
      setQuranState('loading');
      try {
        const entries = await loadQuranCorpus(quranLanguage, allowDownload);
        if (entries) {
          cache.quran.set(quranLanguage, entries);
          setQuran(entries);
          setQuranState('ready');
        } else {
          setQuranState('missing');
        }
      } catch {
        setQuranState('error');
      }
    },
    [quranLanguage],
  );

  const loadHadith = useCallback(
    async (id: CollectionId, allowDownload: boolean) => {
      setHadithState((current) => ({ ...current, [id]: 'loading' }));
      try {
        const entries = await loadHadithCorpus(id, hadithLanguage, allowDownload);
        if (entries) {
          cache.hadith.set(`${hadithLanguage}:${id}`, entries);
          setHadith((current) => ({ ...current, [id]: entries }));
        }
        setHadithState((current) => ({ ...current, [id]: entries ? 'ready' : 'missing' }));
      } catch {
        setHadithState((current) => ({ ...current, [id]: 'error' }));
      }
    },
    [hadithLanguage],
  );

  // Open what is already stored, without downloading anything.
  useEffect(() => {
    if (!cache.quran.get(quranLanguage)) void loadQuran(false);
    for (const { id } of HADITH_COLLECTIONS) {
      if (!cache.hadith.get(`${hadithLanguage}:${id}`)) void loadHadith(id, false);
    }
  }, [quranLanguage, hadithLanguage, loadQuran, loadHadith]);

  return {
    quran,
    quranState,
    hadith,
    hadithState,
    downloadQuran: () => void loadQuran(true),
    downloadHadith: (id) => void loadHadith(id, true),
  };
}
