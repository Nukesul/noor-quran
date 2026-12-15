# Learning pictures Implementation Plan

**Goal:** letter map on the reading course, ayah ring on memorization.
**Spec:** docs/superpowers/specs/2026-12-15-learning-pictures-design.md

## Global Constraints
- No new packages (react-native-svg already in). Arabic sliced from data, never typed (letters come from LETTERS).
- Tests: node:test, no runtime extensionless relative imports in tested modules.

## Review Focus
- Weak key that is not a letter (word:, mark:) must not mark any letter.
- Surah with 286 ayahs: ≤ 60 arcs, every ayah in exactly one arc.
- Ayah due and mastered at once → due.
- No course progress yet (null) → map shows all pale, no crash.

### Task 1: services/course/letterMap.ts
- `letterMap(progress: Progress, lessons: readonly Lesson[], letters: readonly string[]): {char; state:'known'|'next'|'new'; weak:boolean}[]`, `unitProgress(progress, lessons, unitCount): {done; total}[]`.
- Tests tests/letterMap.test.ts: known from done letters lessons; next = letters of the next lesson when it is a letters lesson; weak only from `letter:`; unit counts.
### Task 2: services/hifz/ring.ts
- `ringArcs(surah: number, total: number, progress: HifzProgressMap, today: number, max = 60): {from; to; state:'new'|'learning'|'learned'|'due'}[]`.
- Tests tests/ring.test.ts: 7 ayahs → 7 arcs; 286 → ≤60 arcs covering 1..286 once; due wins; mixed group → learning; all learned → learned.
### Task 3: UI — features/course/LetterMap.tsx in CourseScreen; features/hifz/SurahRing.tsx in HifzScreen; serif titles; locale keys ru/ky/en.
### Task 4: verify — tsc, npm test, web screenshots, commit, push, CI.
