import { useCallback, useEffect, useRef, useState } from 'react';

import { useTranslation, type AppLanguage } from '../../locales';
import { think, type Reply } from '../../services/ask/answer';
import { languageOf } from '../../services/ask/spoken';
import { usePrayerState } from '../../services/prayer/prayerStore';

/** An answer takes a moment on purpose: long enough to be seen, never to be waited for. */
const SEEN_MS = 350;
const LOST: Reply = { answer: { kind: 'nothing', like: [] }, greeted: [] };

/** An answer, and the language it is given in: the one of the question. */
export type Said = Reply & { language: AppLanguage };

/** The question asked and the answer to it. */
export function useAnswer(readsKyrgyz: boolean, first?: string) {
  const { language } = useTranslation();
  const prayer = usePrayerState();
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState<Said | null>(null);
  const run = useRef(0);

  const ask = useCallback(
    async (text: string, now = false) => {
      const asked = text.trim();
      if (!asked) return;
      const mine = ++run.current;
      const spoken = languageOf(asked, language);
      setQuestion(asked);
      setReply(null);
      const [result] = await Promise.all([
        think(asked, {
          language: spoken,
          readsKyrgyz: spoken === language ? readsKyrgyz : spoken === 'ky',
          prayer,
          now: new Date(),
        }).catch(() => LOST),
        new Promise((resolve) => setTimeout(resolve, now ? 0 : SEEN_MS)),
      ]);
      // A newer question has been asked meanwhile.
      if (mine === run.current) setReply({ ...result, language: spoken });
    },
    [language, prayer, readsKyrgyz],
  );

  const clear = useCallback(() => {
    run.current++;
    setQuestion('');
    setReply(null);
  }, []);

  // Coming back from an ayah: the same answer, without the wait.
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current || !first || !prayer) return;
    begun.current = true;
    void ask(first, true);
  }, [ask, first, prayer]);

  return { question, reply, busy: question !== '' && reply === null, ask, clear };
}
