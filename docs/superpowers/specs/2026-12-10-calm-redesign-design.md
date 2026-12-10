# Calm redesign: bottom navigation, tasbih, gestures

Status: approved by Nursultan (2026-12-10), with visual direction: minimalism + flat design, light skeuomorphism only where it is thought through (calm, not overdone).

## Intent

The app works, but moving around it is "pages and buttons". Nursultan wants it to
feel light, adult and calm: one main thing per screen, a lot of air, nothing added
for decoration, and getting anywhere in one move. He also wants an electronic
tasbih, the well-known dhikr and the supplications of the prophets.

Success: a person opens the app, sees one thing to do, does it with a tap or a
natural gesture, and never wonders where something is.

Anti-goals: hidden features that only a swipe reveals; decoration; any religious
text typed in by hand.

## Approach (chosen)

Bottom tab bar: **Коран · Зикр · Хадисы · Заучивание**. Swipes are shortcuts
where the gesture is natural; every gesture also has a visible tap.

Considered and dropped: keeping Home with live cards (pages stay), one long
"Today" feed (busier screen).

## Screens

### Коран (start tab)
- One large card "Продолжить чтение" (surah, ayah, progress line).
- One quiet line "Сегодня": the adhkar for this hour, `Утро · 2 из 5`. Tap → adhkar.
- Small icons at the top: search, settings. A quiet link row: Все суры · Закладки.
- Hadith of the day moves to the Hadith tab.

### Зикр
Two modes at the top, quiet segmented text: **Тасбих · Азкары**.

**Тасбих**
- Big number in the centre, thin ring of 33 beads around it; the current bead fills.
- Tap anywhere or swipe down → +1, light haptic. Stronger haptic at 33 and at the target.
- Swipe left/right → previous/next dhikr.
- The dhikr name at the top (Arabic large, transliteration small) is a button: opens
  the list of known dhikr and supplications of the prophets.
- Reset: long press on the number → count goes to 0, with a 4-second "Вернуть".
- Counts are kept per dhikr (today and total).
- Known dhikr, each with a verified hadith reference (as in adhkar): SubhanAllah,
  Alhamdulillah, Allahu akbar (Muslim 1352), SubhanAllahi wa bihamdihi (Bukhari 6405),
  La ilaha illa-llah… (Bukhari 6403), Astaghfirullah, salawat — included only where
  the reference is found in the Russian edition and checked.
- Supplications of the prophets: Quran ayahs from the Reader's source — Adam 7:23,
  Nuh 71:28, Ibrahim 14:40–41, Musa 20:25–28 and 28:24, Yunus 21:87, Ayyub 21:83,
  Zakariya 21:89, Sulayman 27:19, Yusuf 12:101. Final list checked against the text.

**Азкары**
- Quiet tabs: Утро / Вечер / Перед сном (+ «Ещё»: пробуждение, после намаза, день).
- One large card per screen.
- Tap on the card → +1. When the count is reached the card marks itself done and the
  next one slides in.
- Swipe left/right → next/previous card (a pager). Long text scrolls inside the card.
- Deviation from Grok's draft: "swipe up = next" is dropped because Ayat al-Kursi and
  long hadiths need vertical scrolling; "swipe right = done" is dropped because many
  adhkar are ×3 or ×100 and must be counted.

### Хадисы
- Hadith of the day at the top, then the collections as a plain list, then topics.
- Reading screen unchanged in content (chain folded, notes quiet).

### Заучивание
- One large ayah card. Words hidden for recall as now; translation shows on tap.
- Swipe right → «знаю», left → «не помню». The card follows the finger and tints
  green/grey past the threshold, so the gesture is visible before it is committed.
- «Не уверен» stays as one small text link under the card (the schedule needs it).
- Every rating can be undone for 4 seconds.
- Duas and own texts stay as tabs inside this section.

## Visual

- Arabic: Amiri Quran (OFL) via @expo-google-fonts/amiri-quran and expo-font ~57.0.1,
  larger than now. Russian: system font, regular weight, generous line height.
- Colours: existing soft palettes (light, sepia, dark, night) with lower contrast
  between surfaces; one accent green; no shadows, hairlines only.
- Skeuomorphism, lightly: tasbih beads with a soft rounded fill, a card that lifts and
  tilts slightly under the finger. Everything else flat.
- Swiping between tabs is dropped: it would fight the tasbih and rating gestures. Tabs
  change by tap.
- Icons: Feather, one stroke weight, used only where they carry meaning.
- Motion: short (150–250 ms) and calm; respects reduce motion.

## Constraints

- Expo SDK 57 docs read before code (AGENTS.md). Native deps at the versions in
  bundledNativeModules.json; check autolinking for a 58.x leak.
- Gestures with PanResponder + Animated (no new native gesture library).
- Arabic text never changed; every dhikr is a reference.
- Web build keeps working (reminders already stubbed there).

## Left to the builder

Exact spacing, animation curves, icon choice per tab, wording of short labels.
