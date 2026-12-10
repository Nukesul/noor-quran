# Hifz prototype implementation plan

> For agentic workers: implement natively, task by task.

**Goal:** A working memorization (hifz) mode for Surah Al-Falaq (113) inside Noor Quran, built on the approved-in-conversation design.

**Architecture:** Pure scheduling logic and storage in `services/hifz`, one audio hook, three screens in `features/hifz`, wired into the existing state-based navigation in `App.tsx`. Text comes from the existing `quranService` (verbatim). Animations use the built-in `Animated` API.

**Tech Stack:** Expo 57, React Native 0.86, TypeScript, AsyncStorage, `expo-audio ~57.0.3`.

**Spec:** `docs/superpowers/specs/2026-12-10-hifz-prototype-design.md`

## Global Constraints

- Arabic text is never modified; words are only split on spaces for display.
- No new dependency except `expo-audio`; no gesture or animation libraries.
- Animations only functional, no infinite loops, off under reduce-motion.
- Review ladder: 1, 3, 7, 14, 30 days. Forgot -> stage 0, unsure -> same stage, know -> next stage.
- Three equal-weight rating buttons, available only after "Check".
- Text >= 18, buttons >= 56 high.
- Audio source: `https://verses.quran.com/Alafasy/mp3/<SSS><AAA>.mp3` (reciter and licence to be confirmed before any public release).

## Review Focus

- Offline with the surah not yet cached: error with a Retry button, no crash.
- Audio fails to load: the card must still be completable.
- Ayah with 1-2 words: something must still be hidden in "Recall".
- Closing mid-session: nothing is rated, nothing is lost.
- Same day twice: an ayah already rated today is not offered again.

## Tasks

1. `services/hifz/schedule.ts` - pure: `LADDER_DAYS`, `Rating`, `AyahProgress`, `dayNumber(date)`, `nextProgress(prev, rating, today)`, `isDue(p, today)`, `wordsToHide(wordCount)`; verified with a throwaway node script (project has no test runner).
2. `services/hifz/hifzStorage.ts` + `hooks/useHifzProgress.ts` - load/save validated map keyed `"113:1"` under `noorquran.hifz.v1`.
3. `features/hifz/useAyahAudio.ts` - one player, `load(surah, ayah)`, `playRepeated(times, gapMs)`, `stop()`, state `{ isPlaying, finishedOnce, failed }`.
4. `features/hifz/HifzTodayScreen.tsx` - counts of new and due ayahs, Start button, loading/error with Retry.
5. `features/hifz/HifzSessionScreen.tsx` + `AyahCard.tsx` - vertical paged cards, scrolling locked until rated, steps Listen / Recite / Recall.
6. Wire-in: Home row, `App.tsx` screens, locale keys (ru, ky, en).
7. Verify: `tsc`, prettier, schedule script; push; Actions builds APK.
