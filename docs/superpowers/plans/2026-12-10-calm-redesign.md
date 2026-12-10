# Calm Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bottom-tab navigation, a meditative tasbih with verified dhikr and prophets' supplications, one-card adhkar pager, swipe-to-rate memorization, calmer type and colour.

**Architecture:** App.tsx keeps state navigation; the four tab roots become `{ name: 'tab', tab }` and pushed screens keep `back`. Gestures are PanResponder + Animated in two shared components (`SwipeCard`, `useTapOrSwipe`). Dhikr data are references with a verbatim Arabic slice checked by a script against the hadith-api Arabic edition.

**Tech Stack:** Expo SDK 57, React Native 0.86, TypeScript, expo-font ~57.0.1, @expo-google-fonts/amiri-quran, AsyncStorage.

**Spec:** `docs/superpowers/specs/2026-12-10-calm-redesign-design.md`

## Global Constraints

- Read https://docs.expo.dev/versions/v57.0.0/ pages for any Expo API before using it (AGENTS.md).
- Native packages at the version in `node_modules/expo/bundledNativeModules.json`; after install, `expo-modules-autolinking resolve --platform android --json` must list no 58.x module.
- Quran and hadith text is never edited. A dhikr phrase shown offline must be an exact substring of its referenced hadith's Arabic text (checked by `scripts/verify_dhikr.py`).
- No new gesture/animation native library: PanResponder + Animated only.
- Visual direction (Nursultan): minimal + flat, light skeuomorphism only where it helps (tasbih beads, cards lifting under the finger). No shadows elsewhere, hairlines only.
- Every gesture has a visible tap equivalent. Reduce-motion respected.
- Web build must keep working; `npx tsc --noEmit` clean after every task.

## Review Focus

1. Vertical scroll inside an adhkar card or long ayah must not trigger a pager/rating swipe — horizontal intent only (|dx| > 1.5·|dy| and |dx| > 24).
2. Tasbih: fast taps (10/s) must all count; swipe-down near the top edge must not double count with tap.
3. Undo after a swipe rating restores both the count/progress and the card.
4. Switching tabs keeps each tab's state (reader position, tasbih count, adhkar card index).
5. Android hardware back: from a pushed screen → its `back`; from a non-Quran tab → Quran tab; from Quran tab → exit.

---

### Task 1: Fonts and calmer palette

**Files:** Modify `package.json`, `App.tsx`, `theme/typography.ts`, `theme/colors.ts`, `theme/index.ts`

**Produces:** `typography.arabic.fontFamily = 'AmiriQuran_400Regular'`; colour tokens `surface` (card fill), `surfaceSunken`, `onAccent` on every palette.

- [ ] Install `expo-font@<bundled>` and `@expo-google-fonts/amiri-quran`; autolinking check.
- [ ] `App` loads `AmiriQuran_400Regular` with `useFonts`; render waits (max 1.5 s, then system font).
- [ ] Add tokens; lower contrast of surfaces against background in all four palettes.
- [ ] Verify: tsc; web screenshot of Reader shows Amiri.

### Task 2: Tab bar and navigation

**Files:** Create `components/TabBar.tsx`; modify `App.tsx`

**Interfaces:** `type Tab = 'quran' | 'dhikr' | 'hadith' | 'hifz'`; `TabBar({ tab, onChange })`; Screen gains `{ name: 'tab'; tab: Tab }` replacing `home`. Tab roots stay mounted (hidden with `display: 'none'`) so state survives switching.

- [ ] TabBar: four items, Feather icons (book-open, circle, file-text, layers), label under icon, accent on active, hairline top border, safe-area bottom.
- [ ] Reminder taps, Home callbacks and back handling updated to tabs (Review Focus 4, 5).
- [ ] Verify: tsc, web: switch tabs, open Reader, back returns to Quran tab.

### Task 3: Quran tab (start)

**Files:** Modify `features/home/HomeScreen.tsx`, `features/home/HomeExtras.tsx`

- [ ] Top row: title + search and settings icons. Large continue card. One "Сегодня" line (adhkar for the hour) → opens Dhikr tab in Adhkar mode. Quiet link row "Все суры · Закладки". Hifz card and hadith card leave this screen.
- [ ] Verify: screenshot light/dark.

### Task 4: Dhikr data, verified

**Files:** Create `constants/tasbih.ts`, `scripts/verify_dhikr.py`; extend `constants/adhkar.ts` only if needed

**Produces:**
```ts
interface TasbihDhikr { id: string; arabic: string; translitRu: string; meaningRu: string; meaningEn: string;
  target: number | null; ref: { collection: 'bukhari'|'muslim'; book: number; number: number } }
interface ProphetDua { id: string; prophetRu: string; prophetEn: string; surah: number; from: number; to: number }
export const TASBIH: readonly TasbihDhikr[]; export const PROPHET_DUAS: readonly ProphetDua[];
```
- [ ] Entries: subhanallah, alhamdulillah, allahu-akbar (Muslim 1352, 33 each), subhanallahi-wa-bihamdihi (Bukhari 6405, 100), tahlil (Bukhari 6403, 100), hawqala (Bukhari 6409, no target), istighfar (Bukhari 6307, "более 70" → no fixed target). `arabic`, `translitRu` and `meaningRu` are slices of the referenced hadith's Arabic/Russian text.
- [ ] Prophets: Adam 7:23, Nuh 71:28, Ibrahim 14:40–41, Musa 20:25–28, Musa 28:24, Yunus 21:87, Ayyub 21:83, Zakariya 21:89, Sulayman 27:19, Yusuf 12:101.
- [ ] `verify_dhikr.py` downloads the referenced sections and asserts each `arabic` occurs verbatim in the Arabic hadith and `translitRu` in the Russian one; checks each prophet range against the ayah count. Run: `python3 scripts/verify_dhikr.py` → `all N ok`.

### Task 5: Tasbih

**Files:** Create `features/dhikr/TasbihView.tsx`, `features/dhikr/BeadRing.tsx`, `features/dhikr/DhikrPicker.tsx`, `services/dhikr/tasbihStore.ts`, `features/dhikr/DhikrScreen.tsx`

**Interfaces:** `tasbihStore`: `load(): Promise<{ selected: string; counts: Record<string, { today: number; day: number; total: number }> }>`, `save(...)`. `BeadRing({ count, size })` draws 33 beads on a circle (Views, absolute), filled bead = `count % 33`; beads have soft radial-looking fill (two stacked circles) — the one skeuomorphic element.

- [ ] Whole area is the counter: tap or downward swipe (dy > 30) → +1, light haptic; at multiples of 33 and at target → success haptic and a short bead pulse.
- [ ] Horizontal swipe → previous/next dhikr (Review Focus 2: a gesture is one of tap / swipe-down / swipe-side, never two).
- [ ] Header: Arabic phrase (Amiri, large), translit + meaning small; tap → `DhikrPicker` bottom sheet: "Зикры" and "Мольбы пророков" (Arabic + translation loaded via `useDhikrContent`), source line each.
- [ ] Long-press number → reset with 4 s "Вернуть".
- [ ] `DhikrScreen`: quiet segmented text "Тасбих · Азкары" at top; remembers mode.
- [ ] Verify: Playwright — 40 rapid clicks → 40; swipe left changes phrase; reload keeps count.

### Task 6: Adhkar pager

**Files:** Create `components/SwipeCard.tsx`; rewrite `features/adhkar/AdhkarScreen.tsx` (keep `useDhikrContent`, `adhkarProgress`)

**Interfaces:** `SwipeCard({ onSwipeLeft?, onSwipeRight?, leftHint?, rightHint?, children })` — follows the finger horizontally only when horizontal intent (Review Focus 1), springs back under threshold (30 % width), slides out over it.

- [ ] Tabs: Утро · Вечер · Перед сном · Ещё (menu: пробуждение, после намаза, в течение дня).
- [ ] One card: title, ×N, content scrolls inside; tap on card → +1; reaching N marks done and advances after 400 ms. Swipe left/right = next/previous. Dots under the card show done/current.
- [ ] Section done → calm end state with "Начать заново".
- [ ] Verify: Playwright drag simulates swipe; tapping ×3 advances.

### Task 7: Swipe rating in memorization

**Files:** Modify `features/hifz/HifzSessionScreen.tsx`, `features/memo/ChainSessionScreen.tsx`; uses `SwipeCard`

- [ ] In the rate phase the card is a `SwipeCard`: right → know (green tint), left → forgot (grey tint), with hint labels appearing as it moves. "Не уверен" a small text link under the card. The three ActionButtons go.
- [ ] Translation hidden until the card is tapped (rate phase); existing recall steps unchanged.
- [ ] Undo for 4 s reverts the rating via a new `undoLast()` in `useHifzProgress` (stores previous entry) (Review Focus 3).
- [ ] Verify: tsc; Playwright drag right → next card, Undo restores.

### Task 8: Hadith tab

**Files:** Modify `features/hadith/HadithScreen.tsx` (collections level), move `DailyHadithCard` here

- [ ] Top: hadith of the day (quiet card). Then collections list. Then topic chips from `SEARCH_TOPICS` opening search with that topic.
- [ ] Verify: screenshot.

### Task 9: Finish

- [ ] tsc; web export; Playwright tour light + dark of all four tabs; contact sheet reviewed.
- [ ] Update `PROJECT_STATUS.md`; commit; push; wait for APK + web; report.
