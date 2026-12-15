# Learning screens: pictures of real progress — short design

Approved by the user 2026-12-15 ("Ладно бро я с тобой согласен сделай").

## Intent
The prayer screen got a picture of the real day (sky, 24h dial). The learning screens
(«Учимся читать», «Заучивание») are still plain lists. Give each one picture that shows the
learner's own data, so opening it answers "where am I, what is weak" at a glance.
Anti-goal: decoration with no data behind it.

## Approaches
- A. Copy the sky/dial look onto learning screens — rejected: decoration, the sky means time.
- B. Picture of real progress per screen (chosen): letter map for the course, ayah ring for hifz.
- C. Only restyle (fonts, spacing) — too little; the user asked for the same kind of elements.

## Design
Course (CourseScreen):
- Serif title; line "Знаешь N букв из 28" instead of "0 из 140".
- Letter map: 28 letters, 7 per row, right to left, Amiri. Known (in a finished letters
  lesson) dark; letters of the next lesson outlined in accent; others pale; a weak letter
  (`letter:X` in progress.weak) gets an orange dot.
- Tap a letter: caption under the map with its name and sound (from content.ts) and Alafasy
  plays the first course word that starts with it (wordsWithLetter first:true). No TTS.
- Unit headings show "done of total" per unit.
Hifz (HifzScreen):
- Serif title. Surah card: ring with one arc per ayah (groups when > 60 ayahs), centre:
  Arabic name and "Выучено X из N". States: not started (grey), learning (light accent),
  learned = MASTERED_STAGE (accent), due today (orange; due wins). A group takes the most
  urgent state inside it (due > not started mixed counts as learning > learned only if all are).
- Tap an arc: opens the Reader at the first ayah of that arc.
- Legend under the ring with counts.

## Left to the builder
Exact sizes, colours within the theme, animation (none for now).
