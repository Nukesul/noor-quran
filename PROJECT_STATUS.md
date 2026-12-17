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

## 2026-12-12 — Reading course «Учимся читать»
- Entry: a line on Home and at the top of Заучивание (no new tab). Map → lessons; any lesson can be replayed.
- 140 lessons: letters in shape groups (7) → fatha/kasra/damma → sukun, shadda, tanwin → long vowels (madd, small alif, maddah) → hamzat al-wasl, sun lam, silent letters → Al-Fatiha → tajweed (ghunnah, idgham, ikhfa, iqlab, shafawi, qalqalah, madd munfasil/muttasil, lazim, at a stop) → Juz 'Amma from 114 to 78.
- Exercises, all checked by the app: which letter is “name”; which word has the letter/mark; hear a word → first letter; hear → which written word; tap where the rule is; read an ayah yourself, then hear Alafasy. Mistakes come back at the end of the lesson and as a warm-up of the next one.
- Data: Tanzil Uthmani 2017 lines (fetched by the `Course text` workflow, byte for byte) + quran-tajweed spans (CC BY 4.0, 1822 checked) + quran-align timings (572/572 ayahs). Basmala of ayah 1 (surahs after the first) is cut off and spans shifted.
- Not done: isolated letter recordings (Mendeley dataset is behind Cloudflare bot protection), all sound is Alafasy words. Rule explanations are mine — worth checking with a teacher.

## 2026-12-15 — Audio and adhkar
- Word clips start 120 ms early and end 120 ms late, fading in/out over 140 ms (services/audio/clipWindow.ts, tested); question audio waits 450 ms.
- Dhikr tab opens on Азкары (tasbih second).
- Hadith adhkar show only the words to say: Arabic, Cyrillic transliteration and meaning, each a verbatim slice of the hadith (Arabic and Russian texts), checked by `npm run verify:dhikr` (61 checks). The whole hadith is behind «Источник».
- Quran adhkar show Tanzil transliteration.
- Morning/evening: added «Субхана-Ллахи ва би-хамди-хи» ×100 (Muslim 6843).
- Not added: «Бисмилляхи-ллязи ля ядурру», «Амсайна…», «Бика асбахна», «‘Алималь-гайб», «ас’алюкаль-‘афия» — no Russian translation in the source; «Асбахту ушхидука» (Abu Dawud 5069) — weak isnad.

## 2026-12-15 — Prayer times
- adhan-js (MIT, Batoul Apps) on the phone; default Muslim World League + Hanafi Asr (matches 1Muslim in Maebashi: Dhuhr 11:40, Asr 14:51 on 15 Dec, tested). Method list and Asr choice on the prayer screen.
- City: expo-location (foreground, low accuracy, once on request; reverse geocode for the name on the phone; search by name on the phone). Saved on the device only.
- Home: card with the next prayer, countdown and the five times; tap → prayer screen (next prayer, six times, a bell per prayer, city, Asr, method).
- Notifications: dated, 5 days ahead, scheduled inside applyReminders (which clears all first), topped up at launch; default sound (no licensed adhan recording yet).
- Adhkar follow prayer times when the city is known: morning Fajr→Dhuhr, evening Asr→Isha, sleep Isha→Fajr.

## 2026-12-15 — Home: the day around the five prayers
- Home = next prayer card → «Сейчас» (one task, one button, ≈ minutes, «Пропуск ничего не сбрасывает») → the day's plan (5 prayers, their tasks with ✓/○/—/clock) → continue reading (slim).
- Tasks: morning adhkar (Fajr→Dhuhr), evening (Asr→Isha), sleep (Isha→Fajr) at Sunnah times; new ayahs after Fajr, reading lesson after Dhuhr, recent review after Maghrib, old review after Isha — movable in Settings → «План дня».
- «Сейчас»: first undone task of the current or earlier slot; else the next learning task, marked «можно уже сейчас». Adhkar past their time are shown as missed, never pushed.
- Study queue gained `new` (new ayahs only) and `review` (recent: stage ≤ 1, old: stage ≥ 2). Ayah progress keeps `firstDay`.
- Prayer notifications say what follows: «Потом: утренние азкары · новые аяты».
- Without a city the plan uses rough clock times marked «≈».
- Logic in services/day/dayPlan.ts with tests (tests/dayPlan.test.ts).

## 2026-12-15 — Sky of the day, day dial, forbidden times
- Home top = the sky now (services/prayer/sky.ts, tested): colour by phase (dawn, morning, noon, golden, sunset, dusk, night) from real prayer times; the sun (or moon at night) on its arc; brand and search/settings on the sky; status: «Сейчас время Асра · до 16:30», or a red pill in a forbidden time.
- Prayer screen: 24-hour dial (noon on top): night/twilight/day shading, red forbidden arcs, five prayers, the sun now; list shows each prayer's window (Fajr–sunrise, Dhuhr–Asr, …, Isha–next Fajr); «Когда не молятся» with the three times and Sahih Muslim 1929 linked.
- Forbidden minutes are estimates (20 after sunrise, 10 before Dhuhr, 20 before sunset), labelled as such; the hadith gives the moments only.
- Fonts: Source Serif 4 (headings). New packages: react-native-svg 15.15.4, @expo-google-fonts/source-serif-4 (user approved).

## 2026-12-15 — Pictures of real progress on the learning screens
- Reading course: letter map (28 letters, right to left): known ink, next lesson outlined, the rest pale, weak letters with an orange dot (services/course/letterMap.ts, tested). Tap a letter: its name and sound, and Alafasy reads a Quran word that starts with it. «Букв знаешь: N из 28» replaces «0 из 140»; each unit shows done / total.
- Memorization: the surah as a ring, one arc per ayah (groups when > 60): not started, learning, learned, due today in orange (services/hifz/ring.ts, tested). Tap an arc to open its ayah. Legend with counts. Serif headings.
- Spec: docs/superpowers/specs/2026-12-15-learning-pictures-design.md

## 2026-12-15 — Backup, prayer guide, first run, serif titles
- Backup (Settings → «Резервная копия»): all user data (noorquran.* without caches) to a JSON file in a folder the user picks (expo-file-system Directory.pickDirectoryAsync), restore via File.pickFileAsync, then reloadAppAsync. Web: download / file input. services/backup/backup.ts tested.
- Prayer guide (Hanafi, men; women later): opened from the prayer screen and Home («Намаз»), no new tab. Pray-along screen: one step at a time with a faceless figure (services/prayerGuide/poses.ts), what to do, what to say; rakat count. Sequence rules in services/prayerGuide/steps.ts (tested): surah only in rakats 1–2 of fard, first sitting after rakat 2, witr qunut in rakat 3. Rakats of each prayer, wudu, witr, what breaks the prayer, sajda sahw. Words of the prayer: verbatim slices of hadith (constants/prayerGuide/words.ts, checked by verify:dhikr — 97 checks). Qunut text not included (not in the checkable collections); 2:201 offered as the Hanafi fallback. Instructions after «Нур аль-Изах»; footnote asks to check with an imam.
- First run: «Ты умеешь читать по-арабски?» card on Home once (noorquran.welcome.v1), beginners go to the course.
- Screen titles in Source Serif everywhere (typography.surahName); ring arcs thicker with a 44 px touch area.
- 2026-12-17: study screen in the new style — numbered step pills (done ones ticked), the ayah in a card on Listen, Recall and Say, firmer progress bar, item kind as a pill. Behaviour unchanged.
- 2026-12-17: new style carried to lessons (firmer progress bar, «Новое» as a pill, serif questions), Dhikr cards, Hadith collections and section headings, Home «now» card, bookmarks, my texts, search topics. Behaviour unchanged; course, adhkar and day-plan web flows pass.
- 2026-12-17: Settings → «Проверка телефона»: reciter sound, microphone record/play back, a test notification in 5 s (sendTestReminder), location — each marked works / broken. Backup shows the date of the last copy (noorquran.backupAt.v1). Memorization tab: the duplicate stats row is gone; one line «В этой сессии: повторить N · новых M» with the new-per-session choice beside it. Removed unused features/home/HomeExtras.tsx.
- 2026-12-17: first-run introduction (features/onboarding): what the app holds (6 parts, one line each), «Ты умеешь читать по-арабски?», location for prayer times; skippable; shown once (noorquran.onboarding.v1), not to people who already answered the old card; again from Settings → «Знакомство с приложением». Home: the three small bottom links replaced by a «Разделы» grid (all surahs, learn to read, prayer times, how to pray, bookmarks, search).
- 2026-12-17: backup now also keeps language, theme, translation and reader settings (keys `noor-quran:*`, `@noorquran/*`; test added). Checked dark mode and Kyrgyz on intro, Home, sections, prayer screen: fixed the dial centre cutting «Фаджр 05:…», Kyrgyz tile titles and day-plan rows cut off.
- 2026-12-17: prayer dial redrawn for clarity (services/prayer/dial.ts, tested): the wide ring is the five prayer windows (current solid, next half, others pale) with labels at each window's middle, spread apart when close; red = not-to-pray times; thin inner ring = day/night with 12 and 24; a hand with sun/moon points at now; a legend under the dial. The list shows «ещё 1 ч 20 мин» and a progress line on the current prayer, «через …» on the next. Countdowns say «через 1 ч», not «1 ч 0 мин».
- 2026-12-17 (after the first real-phone screenshots): Home calmed — the sky is lower with the sun on a small dome to the right (no more overlap with the text); the «now» card speaks in a sentence, not capitals; the long day list became «day beads» (DayBeads): five prayers in a row, each ring fills as its tasks are done, only the chosen prayer's tasks shown; passed adhkar are not counted against the day. Memorization: review colour soft gold instead of alarm orange, ring centre «0 / 7 · Выучено» centred; a note when today's review includes other surahs; ky «Тексттерим». Course: letters centred in their cells on Android (no fixed line height, includeFontPadding off); next-lesson card with the letters on the right and a full-width «Начать урок · 4 мин».
- 2026-12-17: update check — CI bakes EXPO_PUBLIC_BUILD_NUMBER (run number) into the APK and publishes version.json beside it; on Android, Home shows «Вышла новая версия — Скачать / Позже» when the release is newer (services/update/update.ts, tested; works from the first APK built with it). Ayat al-Kursi (2:255) added to the Quran list in Memorize → Dua. Home «Сегодня» shows «N дн. подряд» from memorization days. Prayer guide's qunut note now points to the qunut already in the app (Abu Dawud 1425).
- 2026-12-17: crash screen (components/CrashScreen.tsx) — restart and a short report to share (services/errors/errorReport.ts, tested). Prayer guide for women (switch Мужчина/Женщина, robed figures FIGURES_WOMEN, STEP_HOW_WOMEN, WOMEN_NOTES). Offline pack in Settings (services/offline: Fatiha + 78–114, Alafasy 128 kbps files in the app's documents folder; texts, translit and timings preloaded into their caches; course, study and reader play local files first). Letter sounds: no openly licensed, complete and checkable recording of the 28 letters found (Mendeley set: 10 letters, behind Cloudflare; LDC: paid) — not added.
