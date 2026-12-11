# Reading Course Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A course inside Noor Quran that takes a learner from the Arabic alphabet to reading Al-Fatiha and Juz 'Amma with the main tajweed rules, on the phone.

**Architecture:** Course data is built by a Node script from the committed Tanzil 2017 lines + quran-tajweed spans + quran-align timings into `data/course/ayahs.json` (bundled). Pure modules (`services/course/*`) hold the letters, the lesson list, exercise generation and progress; they are tested with node:test. Two pushed screens (`course`, `lesson`) render it; entry from Home and the Hifz tab. All audio is Alafasy (word clips via timings) — the letter dataset is behind Cloudflare bot protection and is not used (design fallback, approach 2).

**Tech Stack:** Expo SDK 57, RN 0.86, TypeScript, expo-audio, AsyncStorage, node:test.

**Spec:** docs/superpowers/specs/2026-12-12-reading-course-design.md

## Global Constraints

- No Quran text typed by hand: every Arabic word/ayah in the course is sliced from `data/course/tanzil-uthmani-2017.txt`; tests resolve every reference.
- No TTS. No new bottom tab.
- Basmala: in ayah 1 of surahs other than 1 it is the first 4 words; it is cut off (and span offsets shifted) so word timings align — verified 572/572.
- Tajweed spans used only when they land inside the ayah (verified: 0 out of range).
- UI strings ru / ky / en in `locales/*/common.ts` + `locales/types.ts`.
- Tested modules must not have runtime extensionless relative imports (node strip-types).
- Settings → Sources credits quran-tajweed (CC BY 4.0) and the Tanzil text.

## Review Focus

1. A word reference whose word does not contain the letter/mark the exercise asks about → test resolves all lesson examples and checks containment.
2. Letters with no Quran example word in the course text (e.g. rare ظ at word start) → examples are searched anywhere in the word, test asserts ≥3 examples per letter.
3. Per-letter tapping inside a joined word → not used; "which word contains X" among 3 words instead (decided now, not as a fallback).
4. A lesson replayed after finishing must not reset later progress → progress test.
5. Audio unreachable (offline) → exercises still answerable; sound button shows "Нет звука".

---

### Task 1: Course data build

**Files:** Create `scripts/course/build.ts`, `data/course/ayahs.json`, `tests/courseData.test.ts`; Modify `package.json` (script `build:course`).

**Produces:** `ayahs.json`: `{ surah, ayah, text, words: string[], timings: [number,number][] | null, spans: { rule: string, start: number, end: number }[] }[]` for the 572 course ayahs; `text` without the basmala for ayah 1 of surahs ≠ 1; `basmala` stored once as `{ text, words, timings }` from 1:1.

- [ ] Test: every entry has words.length === timings.length (when timings), every span `0 <= start < end <= text.length`, 572 entries, 112:1 text starts with "قُلْ" token sliced from the source (compare with source words[4]).
- [ ] Script reads `data/course/tanzil-uthmani-2017.txt`, `/tmp/tj/tajweed.json` copied to `data/course/tajweed-source.json` (course ayahs only), `data/timing/alafasy/*.json`.
- [ ] Run, commit.

### Task 2: Letters, lessons, examples

**Files:** Create `services/course/letters.ts`, `services/course/lessons.ts`, `services/course/examples.ts`, `tests/course.test.ts`.

**Produces:**
- `LETTERS: { char: string; name: Record<'ru'|'ky'|'en', string>; joinsForward: boolean }[]` (28).
- `LESSONS: Lesson[]`, `Lesson = { id: string; unit: number; kind: 'letters'|'mark'|'rule'|'read'; letters?: string[]; mark?: MarkId; rule?: RuleId; surah?: number }`.
- `wordsWith(target, ayahs): WordRef[]`, `WordRef = { surah, ayah, index }`.
- [ ] Tests: 28 letters, distinct; each letter has ≥3 example words in the course text; each mark (fatha, kasra, damma, sukun, shadda, tanwin×3, madd letters) has ≥3; each rule lesson has ≥3 ayahs with that rule.

### Task 3: Exercises and progress

**Files:** Create `services/course/exercises.ts`, `services/course/progress.ts`, `tests/courseExercises.test.ts`.

**Produces:** `buildLesson(lesson, ayahs, random, repeat: string[]): Exercise[]` with kinds `intro | hearPickLetter | pickWordWithLetter | sameOrDifferent | readThenHear | spotRule`; `answerExercise(state, choice)`; `progress` reducer `{ done: string[]; weak: string[] }` with `finishLesson(progress, id, mistakesBy: string[])`.
- [ ] Tests: options are distinct and contain exactly one right answer; a lesson has 8–12 scored exercises; wrong answers requeue the item at the end once; replaying a finished lesson keeps later ones done; weak items appear first in the next lesson.

### Task 4: Screens and entry

**Files:** Create `features/course/CourseScreen.tsx`, `features/course/LessonScreen.tsx`, `features/course/useCourseProgress.ts`, `features/course/useWordClip.ts`; Modify `navigation/screens.ts`, `App.tsx`, `features/home/HomeScreen.tsx`, `features/hifz/HifzScreen.tsx`, locales.

- [ ] `useWordClip(surah, ayah)` plays one word or a span using `timedRecordingUrl` + timings (same mechanics as useWordRecitation; extract shared code).
- [ ] Lesson UI: top progress line, exercise, answers in the lower half, haptics, end card.
- [ ] Tajweed rendering: coloured spans in the ayah; tap → play the words the span covers.
- [ ] Web build + Playwright through lesson 1 and a tajweed lesson.

### Task 5: Attribution, verify, push

- [ ] Settings sources line for quran-tajweed + Tanzil text.
- [ ] tsc, npm test, verify:dhikr, web build, push, CI green, report.
