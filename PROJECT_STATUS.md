# Noor Quran

## Version

v0.4 Calm redesign (tabs, tasbih, adhkar, reminders)

---

## Current Phase

Foundation → Reader

---

## Completed

- [x] Expo project created
- [x] Git initialized
- [x] Documentation folder created
- [x] Design folder created
- [x] Figma created
- [x] Base theme tokens (color, spacing, typography)
- [x] Reader prototype — Al-Fatihah, verse selection, inline contextual toolbar
- [x] Quran data foundation — service + source abstraction, verified 114-surah
      index, AlQuran.cloud adapter (see docs/07_Data.md)
- [x] Dark mode — ThemeProvider with system/light/dark, persisted to
      AsyncStorage, StatusBar adapts, all 13 components migrated to useColors()
- [x] Surah list search — by number, transliteration, Arabic name, translated
      name
- [x] Settings — theme mode selector (System / Light / Dark)
- [x] Calm redesign (Dec 2026): bottom tabs Коран · Зикр · Хадисы · Заучивание;
      Arabic in Amiri Quran; tasbih (bead ring, tap/swipe down, swipe to change,
      hold to reset + undo); known dhikr as verified slices of their hadiths
      (`npm run verify:dhikr`); prophets' supplications from the Quran source;
      adhkar as a one-card pager; swipe-to-rate memorization with undo;
      local reminders (expo-notifications); hadith of the day.
      Unit tests: `npm test` (node:test). Spec and plan in docs/superpowers/.
- [x] One study screen (Dec 2026): ayahs, Quran duas, own texts, short hadiths
      (≤40 Arabic words) and adhkar (Learn button) share one flow — layers
      all → no translation → Arabic → hidden with peek; Listen for ayahs only;
      Remember / Again (swipe or buttons) with undo; "Again" keeps the item for
      today; long items learned in parts inside the same card. Ayah
      transliteration: Tanzil Latin (ara-quran-la), cached, "AA" shown as "ʿ".
- [x] app.json — userInterfaceStyle set to "automatic" for native dark mode

---

## Current Task

TBD — candidates: offline cache, custom Arabic font, screen transition
animations, verse toolbar wiring

---

## Next Task

TBD

---

## Parking Lot

- AI
- Widgets
- Community
- Cloud Sync
- Audio playback
- Bookmarking

---

## Rule

Never skip the roadmap.

Finish the current phase first.

## 2026-12-12 — Study: Listen → Recall → Say
- Listen (new ayahs only): Alafasy recording, each word lit as it sounds, tap a word to hear it alone. Word timings: quran-align (CC BY 4.0), used only when they cover exactly the same words as the text; otherwise the whole ayah plays.
- Recall: text hidden, first word given, choose the next word among 3 real words from the same surah/text; two misses reveal the word. Long new items: part by part, then whole.
- Say: first-letter cues (past the article ٱل), tap to open words; optional self-recording (stays on the phone) and the reciter side by side.
- The schedule is set by mistakes in the whole-text Recall: 0 → interval grows, 1–2 → tomorrow, ≥3 → back today. No "Помню" button.
- Duas: «Из Сунны» — qunut in witr (Abu Dawud 1425). Not added: Hanafi qunut (no verified source in data), Kyrgyz/Russian word-by-word (no licensed source).
