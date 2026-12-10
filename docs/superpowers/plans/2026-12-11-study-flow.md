# One Study Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** One study screen for ayahs, Quran duas, own texts, short hadiths and (last) adhkar: layers, peek, listen (ayahs only), Remember / Again with swipe and undo, calm end screen.

**Architecture:** A pushed screen `{ name: 'study', request, back }` (tab bar hidden). Pure session logic in `services/study/session.ts`; queue building in `services/study/queue.ts` (global due + new of the request); content per item via `useStudyItem(ref)`. Tanzil Latin transliteration from the hadith-api sibling dataset `fawazahmed0/quran-api` edition `ara-quran-la`, cached per surah.

**Tech Stack:** Expo SDK 57, RN 0.86, TypeScript, expo-audio, AsyncStorage, node:test.

**Spec:** Nursultan's message of 2026-12-11 02:01 (pasted order) plus the earlier pasted brief; decisions sent to him before coding (duas = ayahs → Tanzil; "Again" = today; global due queue; own texts move to the same screen; ladder continues 14/30).

## Global Constraints

- No text invented or rephrased. Arabic, translation, source only from connected data. Transliteration: Tanzil Latin for ayahs ("AA" shown as "ʿ", stored as published); verified Russian strings only for tasbih/adhkar phrases. No rule-generated Cyrillic.
- Listen only where an ayah recording exists. No TTS.
- Binary rating in UI: Remember / Again. No SRS words, no streaks, no confetti.
- One animation: element change, 200–250 ms slide+fade, no springs.
- No new tabs; tasbih untouched; reader keeps transliteration off unless turned on.

## Review Focus

1. "Again" on the last element of a session must not end the session (it comes back).
2. Undo after "Again" removes the re-queued copy too.
3. An item due today rated "Again" and then left unfinished is still due today.
4. Offline with cached text: studying works, Listen says why it is silent.
5. Long ayah: a part rating never writes progress; only the whole does.

---

### Task 1: Schedule — Again means today
Files: `services/hifz/schedule.ts`, `tests/schedule.test.ts`
- [ ] Test: `nextProgress(prev,'forgot',100).dueDay === 100`; `isDue({dueDay:100,lastRatedDay:100,stage:0},100) === true`; know keeps 1/3/7/14/30.
- [ ] Implement; `npm test`.

### Task 2: Session logic
Files: `services/study/session.ts`, `tests/studySession.test.ts`
Produces: `createSession(ids: string[]): Session`; `answer(s, 'remember'|'again'): Session`; `current(s): string|null`; `isFinished(s)`; `summary(s): { seen: number; again: number }`.
- [ ] Tests for Review Focus 1, 2 (undo = keep previous Session value).

### Task 3: Queue across kinds
Files: `services/study/refs.ts`, `services/study/queue.ts`, `tests/studyQueue.test.ts`
Produces: `type StudyRef = {kind:'ayahs';id;surah;from;to} | {kind:'hadith';id;collection;book;number} | {kind:'text';id;textId}`; `refFromId(id, texts): StudyRef|null`; `buildStudyQueue(progress, request, today, texts): StudyRef[]` (due of every kind first, oldest first; then the request's new items, de-duplicated).

### Task 4: Transliteration service
Files: `services/quran/transliteration.ts`
Produces: `loadTransliteration(surah, signal): Promise<string[]>` (index = ayah-1), cache `noorquran.translit.v1.<surah>`; `displayTranslit(s)` replaces "AA" with "ʿ" (tested).

### Task 5: Study screen
Files: `features/study/StudyScreen.tsx`, `features/study/useStudyItem.ts`, `features/study/useAyahSequence.ts`, `features/study/StudyText.tsx`, `navigation/screens.ts`, `App.tsx`, locales
- Layers cycle all → no translation → Arabic only → hidden; peek 1 s; Listen (ayahs) with per-ayah highlight; Remember/Again buttons + SwipeCard; undo 4 s; thin progress bar; close (confirm if answered ≥1); end screen (count, what tomorrow, "Ещё немного", "Закрыть"); long ayah parts (chain, part ratings do not write).
- Hifz tab: "Начать" opens study (surah); duas and own texts open study for that item. Old HifzSessionScreen and ChainSessionScreen removed when unused.
- Verify with Playwright (Fatiha bundled, mocked API for others).

### Task 6: Short hadith "Учить"
Files: `features/hadith/HadithScreen.tsx`, `features/hadith/DailyHadithCard.tsx`
- Button only when Arabic matn ≤ 40 words. Opens study `{kind:'hadith'}`.

### Task 7: Adhkar "Учить" (last)
Only for adhkar whose text is ready (Quran ayahs and short hadith); otherwise no button.

### Task 8: Finish
tsc, tests, web build, light/dark screenshots, push, APK, report.
