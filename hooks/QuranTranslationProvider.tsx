import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useTranslation, type AppLanguage } from '../locales';
import {
  defaultTranslationFor,
  loadTranslationId,
  saveTranslationId,
  translationOption,
  TRANSLATION_OPTIONS,
  type TranslationOption,
} from '../services/quran';
import type { EditionPair } from '../types/quran';

export interface QuranTranslationValue {
  /** Currently selected translation. */
  selected: TranslationOption;
  /** Everything a reader can choose between. */
  options: readonly TranslationOption[];
  /** What to hand to `useSurah`. */
  editions: EditionPair;
  selectTranslation: (id: string) => void;
}

const QuranTranslationContext = createContext<QuranTranslationValue | null>(null);

/**
 * Holds the selected Quran translation.
 *
 * Deliberately separate from `LanguageProvider`: interface language and Quran
 * translation are independent settings with independent storage, and changing
 * one must never move the other.
 */
export function QuranTranslationProvider({ children }: { children: ReactNode }) {
  const { language } = useTranslation();
  // null until the reader picks one; then the interface language decides.
  const [chosenId, setChosenId] = useState<string | null>(null);
  const translationId = chosenId ?? defaultTranslationFor(language);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isMounted = true;

    loadTranslationId()
      .then((stored) => {
        if (isMounted) setChosenId(stored);
      })
      // Whatever happened, the app has to become usable. loadTranslationId
      // already swallows its own errors; this is belt and braces.
      .finally(() => {
        if (isMounted) setIsReady(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const selectTranslation = useCallback((id: string) => {
    // State first so the choice shows immediately, then persist.
    // saveTranslationId never rejects and ignores ids we do not offer.
    setChosenId(id);
    void saveTranslationId(id);
  }, []);

  const value = useMemo<QuranTranslationValue>(() => {
    const selected = translationOption(translationId);

    return {
      selected,
      options: TRANSLATION_OPTIONS,
      editions: selected.editions,
      selectTranslation,
    };
  }, [translationId, selectTranslation]);

  // Held back while storage is read, so the Reader never requests Kuliev and
  // then swaps to the saved translation a frame later.
  if (!isReady) return null;

  return (
    <QuranTranslationContext.Provider value={value}>{children}</QuranTranslationContext.Provider>
  );
}

/**
 * What is inside quotes the Quran in `language`: an answer in Kyrgyz does not
 * quote in Russian. Null, or English, which is not on every phone, leaves the
 * reader's own choice.
 */
export function ReadingIn({
  language,
  children,
}: {
  language: AppLanguage | null;
  children: ReactNode;
}) {
  const own = useQuranTranslation();
  const value = useMemo(() => {
    if (!language || language === 'en') return own;
    if (language === own.selected.editions.translation.language) return own;
    const selected = translationOption(defaultTranslationFor(language));
    return { ...own, selected, editions: selected.editions };
  }, [language, own]);
  return (
    <QuranTranslationContext.Provider value={value}>{children}</QuranTranslationContext.Provider>
  );
}

export function useQuranTranslation(): QuranTranslationValue {
  const value = useContext(QuranTranslationContext);

  if (!value) {
    throw new Error('useQuranTranslation must be used inside a QuranTranslationProvider');
  }

  return value;
}
