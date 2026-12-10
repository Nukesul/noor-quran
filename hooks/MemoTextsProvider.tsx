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

import {
  loadMemoTexts,
  saveMemoTexts,
  type MemoText,
  type MemoTextDraft,
} from '../services/memo/texts';

export interface MemoTextsValue {
  /** Newest first. */
  texts: MemoText[];
  add: (draft: MemoTextDraft) => MemoText;
  update: (id: string, draft: MemoTextDraft) => void;
  remove: (id: string) => void;
}

const MemoTextsContext = createContext<MemoTextsValue | null>(null);

export function MemoTextsProvider({ children }: { children: ReactNode }) {
  const [texts, setTexts] = useState<MemoText[]>([]);
  const latest = useRef<MemoText[]>([]);

  useEffect(() => {
    let cancelled = false;
    void loadMemoTexts().then((stored) => {
      if (cancelled) return;
      const sorted = [...stored].sort((a, b) => b.createdAt - a.createdAt);
      latest.current = sorted;
      setTexts(sorted);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const commit = useCallback((next: MemoText[]) => {
    latest.current = next;
    setTexts(next);
    void saveMemoTexts(next);
  }, []);

  const add = useCallback(
    (draft: MemoTextDraft) => {
      const item: MemoText = {
        ...draft,
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      commit([item, ...latest.current]);
      return item;
    },
    [commit],
  );

  const update = useCallback(
    (id: string, draft: MemoTextDraft) => {
      commit(latest.current.map((item) => (item.id === id ? { ...item, ...draft } : item)));
    },
    [commit],
  );

  const remove = useCallback(
    (id: string) => commit(latest.current.filter((item) => item.id !== id)),
    [commit],
  );

  const value = useMemo(() => ({ texts, add, update, remove }), [texts, add, update, remove]);
  return <MemoTextsContext.Provider value={value}>{children}</MemoTextsContext.Provider>;
}

export function useMemoTexts(): MemoTextsValue {
  const value = useContext(MemoTextsContext);
  if (!value) throw new Error('useMemoTexts must be used inside a MemoTextsProvider');
  return value;
}
