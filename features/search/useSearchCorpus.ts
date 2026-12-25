import { useCallback, useEffect, useState } from 'react';

import { HADITH_COLLECTIONS, type HadithCollection } from '../../constants/hadithCollections';
import { prepareQuran } from '../../services/ask/quranIndex';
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
  /** Both end when the text is on the phone or could not be had. */
  downloadQuran: () => Promise<void>;
  downloadHadith: (id: CollectionId) => Promise<void>;
}

/**
 * The search texts: whatever is already on the phone opens by itself; the
 * rest waits for a tap, since each is a download of a few megabytes.
 */
export function useSearchCorpus(
  /** Null where the ayahs are not looked for here. */
  quranLanguage: CorpusLanguage | null,
  hadithLanguage: CorpusLanguage,
  /** The collections to open; all of them unless told. */
  only?: readonly CollectionId[],
): SearchCorpus {
  const [quran, setQuran] = useState<QuranEntry[] | null>(
    (quranLanguage && cache.quran.get(quranLanguage)) || null,
  );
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
      if (!quranLanguage) return;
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

  // Open what is already stored, without downloading anything. One after another, the
  // ayahs before all: the first are there soon, and none come in above what is being read.
  useEffect(() => {
    let left = false;
    void (async () => {
      if (!quranLanguage) await prepareQuran();
      else if (!cache.quran.get(quranLanguage)) await loadQuran(false);
      for (const { id } of HADITH_COLLECTIONS) {
        if (left) return;
        if (only && !only.includes(id)) continue;
        if (!cache.hadith.get(`${hadithLanguage}:${id}`)) await loadHadith(id, false);
      }
    })();
    return () => {
      left = true;
    };
  }, [quranLanguage, hadithLanguage, only, loadQuran, loadHadith]);

  return {
    quran,
    quranState,
    hadith,
    hadithState,
    downloadQuran: () => loadQuran(true),
    downloadHadith: (id) => loadHadith(id, true),
  };
}
