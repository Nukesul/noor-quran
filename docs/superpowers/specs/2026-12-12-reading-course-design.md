# Reading course: from the alphabet to reading the Quran with tajweed

Date: 2026-12-12 · Status: draft for approval

## Intent

Nursultan cannot yet read Arabic. Memorization (Listen → Recall → Say) assumes
he can. He wants to learn from zero — letters, marks, joining, and the basic
tajweed rules — on the phone, in a way that is easy and actually works. He left
the choice of approach to me ("Выбери сам для тел").

Success: after the course he opens Al-Fatiha and the short surahs and reads
them himself, slowly but correctly, and knows what the coloured tajweed places
mean.

## Goals

- A course inside Noor Quran that starts at the alphabet and ends with reading
  short surahs with the main tajweed rules.
- Built for one hand on a phone: lessons of 3–5 minutes, one action per screen,
  everything by tapping, sound on every step.
- The app checks every answer itself (choose / tap), like Recall — no
  self-rating buttons.
- Every Quran word and ayah in the course comes from the source text, with the
  reciter's own voice (Alafasy, via quran-align word timings).

## Non-goals

- Arabic as a spoken language (grammar, vocabulary, conversation).
- Automatic checking of the learner's pronunciation (speech recognition).
- Writing letters by hand.
- Tajweed colouring in the main Quran reader (possible later; not now).
- Streaks, points, leaderboards.

## Anti-goals (a failure even if it works)

- Any Quran word, ayah, dua or hadith typed by hand or "fixed".
- Synthesized speech (TTS) anywhere.
- A rule explanation that is wrong. Explanations are short and stick to the
  standard Hafs rules; uncertain points are left out, not guessed.
- A new bottom tab (the user's standing rule: "Новых вкладок нет").
- A course that feels like homework: walls of text, long lessons.

## Constraints

- Expo SDK 57 (read versioned docs before code), RN 0.86, TypeScript; tests via
  `node --test --experimental-strip-types`.
- UI languages ru / ky / en (existing locale system).
- Sandbox network: GitHub raw/releases and npm only. Anything else is fetched
  by a GitHub Actions workflow in Nukesul/noor-quran and committed as data.
- Attribution for every dataset in Settings → Sources.

## Data sources (verified so far)

| What | Source | Licence | Status |
|---|---|---|---|
| Tajweed rule spans | cpfair/quran-tajweed `tajweed.hafs.uthmani-pause-sajdah.json` (6236 ayahs, 18 rules) | CC BY 4.0 | downloaded here |
| Text the spans index into | Tanzil Uthmani, the 2017 copy linked from that README | Tanzil terms | not reachable here → fetch in CI |
| Word timings | cpfair/quran-align, Alafasy_128kbps | CC BY 4.0 | already in the app |
| Reciter audio | everyayah Alafasy_128kbps | as used now | already in the app |
| Isolated letter sounds | Mendeley "Hijaiyah Letter Pronunciation Audio Dataset" (r5fy2dd98g v1): 28 letters + variants × fatha/kasra/damma, "correct" subset, 20 speakers | CC BY 4.0 | not downloaded; size unknown (~1 GB+) |

## Approaches considered

1. **Classic primer (Qaida)** with the letter dataset for all sound. Orderly,
   but the voices are ordinary speakers, not a qari, I cannot listen to them,
   and the dataset has no sukun, tanwin or long vowels.
2. **Only through the Quran**: every letter and mark is met inside real words
   of short surahs, sound only from Alafasy. Fully verified, motivating; but no
   isolated letter sound.
3. **Mixed (chosen)**: the first contact with a letter uses one short clip from
   the dataset (letter with a/i/u); everything after that — sukun, shadda,
   tanwin, long vowels, joining, tajweed — is taught on real Quran words and
   ayahs with Alafasy. Gets a clean "this is the sound of ب" moment while
   keeping almost all audio from the reciter.

Why 3 for the phone: a beginner needs the bare sound first, or the word is
noise; but the dataset is only good for that bare sound, so it is used for
nothing else. If the dataset turns out unusable (cannot be fetched, poor
clips), the course still works as approach 2 — the letter clip is a layer, not
the backbone.

## The course

Units, in order. Each unit is 3–8 lessons; each lesson ~8–12 exercises.

1. **Letters** in shape groups: ا · ب ت ث · ج ح خ · د ذ · ر ز · س ش · ص ض ·
   ط ظ · ع غ · ف ق · ك ل م ن · ه و ي. Dots are the point: same body, different
   dots.
2. **Short vowels**: fatha, kasra, damma on letters.
3. **Sukun and shadda.**
4. **Tanwin.**
5. **Long vowels** (madd letters ا و ي) and the small alif/ya/waw of the
   Uthmani script.
6. **Joining**: the same letter at the start, middle and end of a word;
   letters that do not join forward (ا د ذ ر ز و).
7. **The article**: hamzat al-wasl, moon and sun letters.
8. **Reading Al-Fatiha word by word.**
9. **Tajweed** on real ayahs, one rule per lesson: qalqalah · ghunnah ·
   nun sakinah/tanwin (izhar, idgham with/without ghunnah, ikhfa, iqlab) ·
   meem sakinah (ikhfa/idgham shafawi) · madd (2, munfasil, muttasil, 6) ·
   stop marks (ۖ ۗ ۚ ۛ ۘ ۙ).
10. **Short surahs**: 112, 113, 114, 108, 103, then the rest of Juz 'Amma as
    "reading practice" lessons.

### Exercise types (all checked by the app)

- **Hear → choose the letter** (3–4 big letters).
- **See → choose the sound** (3 play buttons; for letters only).
- **Find it in the word**: a real Quran word is shown, tap the letter / mark
  asked for. Fallback if per-letter tapping inside a joined word misbehaves on a
  platform: "which word contains ب?" among 3 words.
- **Same or different**: two letters that look alike (ب/ت, ح/خ) — are they the
  same?
- **Read, then hear**: a word or a short ayah is shown; you read it aloud,
  then tap to hear Alafasy. Not scored (the app cannot hear you) and there is
  no "I read it right" button; the scored exercises around it do the checking.
- **Spot the rule** (tajweed units): an ayah with one rule coloured; tap the
  coloured place → hear that piece of the recitation; then "where is the
  ghunnah in this ayah?" → tap.

Mistakes in a lesson bring that letter/rule back at the end of the lesson and
in the warm-up of the next one. A lesson is "done" when finished; nothing is
locked behind a score.

### Screens

- **Entry**: a card on Home ("Учимся читать" with the current lesson) and the
  same entry at the top of the Заучивание tab. No new tab.
- **Course map**: units as a vertical list; the current lesson highlighted;
  finished lessons ticked; any finished lesson can be replayed.
- **Lesson**: progress line at the top, one exercise, big answer targets in the
  lower half of the screen (thumb zone), haptics on right/wrong, short
  explanation card only when a new thing is introduced (one sentence + one
  example word with sound).
- **Lesson end**: what was learned (the letters/rule), what to repeat, "Дальше".

### Where texts come from

- Letter names, shapes, mark names: alphabet facts; written in the course data.
- Example words: references (surah, ayah, word index) only; the Arabic is
  sliced from the source text at build time, and a test checks every
  reference resolves and contains the letter/mark it is meant to show.
- Rule explanations: short ru/ky/en sentences written by me — educational
  description, not religious text. Marked in the doc as "worth checking with a
  teacher".
- Tajweed spans: from quran-tajweed, applied to the 2017 Tanzil copy; a CI
  script verifies each span lands on the expected characters before it is
  bundled. Only the ayahs the course uses are bundled.

### Data pipeline (GitHub Actions, `course-data.yml`, manual trigger)

1. Download the 2017 Tanzil Uthmani copy and the tajweed JSON; verify spans
   (start/end within text, rule-specific character checks where the rule
   trees allow); write `data/course/ayahs.json` for the course ayahs (text +
   spans + Alafasy word timings where counts match).
2. Download the letter dataset, take the "correct" subset, pick one male
   speaker by objective checks (all 28×3 files present, no clipping, level
   within range), trim silence, normalise, encode small AAC/MP3 →
   `assets/letters/<letter>_<vowel>.m4a`. Commit only these (~84 files).
3. The workflow opens a PR / commits to main (current practice: main).

## What is left to the builder

- Exact lesson contents (which words for which letter) — chosen from the
  course surahs by a script, reviewed in the plan.
- Visual details within the existing calm/flat style.
- Storage keys and the shape of progress data.

## Risks and honest gaps

- I cannot listen to audio. Letter clips are chosen by objective checks only
  (my call: one male speaker). There is no backend for reports; if a sound is
  bad, the user tells me in chat and I swap the speaker.
- Alafasy audio and word playback are still unverified on a real device.
- Per-letter tapping inside a joined Arabic word may break shaping on some
  platform; the fallback exercise is defined above.
- The Mendeley download may need a link the CI cannot reach; then the course
  ships as approach 2 and I say so.
