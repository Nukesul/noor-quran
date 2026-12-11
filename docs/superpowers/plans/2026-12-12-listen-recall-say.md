# Listen → Recall → Say Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** Replace self-rating ("Помню / Ещё раз") with a learning loop the app can check: hear every word, recall the next word, recite from first letters; the schedule follows recall mistakes.

**Architecture:** Pure logic in `services/study/words.ts` (tokenize, align timings, cues), `services/study/recall.ts` (recall state + distractors + rating). Word timings for Alafasy (quran-align, CC BY 4.0) converted to per-surah JSON in `data/timing/alafasy/` in this repo, fetched via jsDelivr/raw GitHub and cached. StudyScreen gets three steps; long items keep the part steps for Recall.

**Spec:** Conversation 2026-12-12 00:41–00:51 (method agreed: Listen → Recall → Say; "take the best"; Kyrgyz wbw if possible — none exists; Russian wbw license unconfirmed → not included; Qunut of al-Hasan, Abu Dawud 1425, added to duas list as hadith item).

## Global Constraints
- No invented text; distractors are real words of the same surah/text.
- Per-word timing used only when the app's word count equals the timing's word count for that ayah; otherwise whole-ayah audio.
- Per-word transliteration only when Tanzil word count equals Arabic word count.
- Attribution for quran-align (CC BY 4.0) in Settings.
- Recording: local only, never uploaded.

## Review Focus
1. Waqf marks as separate tokens must not shift word indices.
2. Distractors never equal the correct word (after normalizing diacritics).
3. A wrong tap twice at one position reveals the answer and still counts.
4. Offline: Listen without audio still lets you tap through; Recall and Say work.
5. Mic permission denied: Say works without recording.

## Tasks
1. Timing data: convert, commit `data/timing/alafasy/*.json` + LICENSE note; `services/quran/wordTiming.ts` loader with cache.
2. `services/study/words.ts` (TDD): `quranWords(text)`, `alignedTimings(words, segments)`, `firstLetterCue(word)`, `wordTranslits(translit, words)`.
3. `services/study/recall.ts` (TDD): `pickOptions(correct, pool, count, random)`, `createRecall(words, given)`, `chooseWord(state, word)`, `ratingFromMistakes(n)`.
4. `useAyahSequence` → play word ranges; StudyScreen steps Listen / Recall / Say; recording with expo-audio; automatic rating; "again" requeue when ≥3 mistakes.
5. Qunut: `QURAN_DUAS`-like hadith entry in Duas list (Abu Dawud 1425, book 8) — verify short (≤40 words) or learn by parts.
6. Settings attribution; tsc; tests; web build; screenshots; push; APK.
