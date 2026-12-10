# 1. Color System

## Philosophy

The color system must feel calm, warm and almost invisible.

Green is an accent, not the main color.

The Quran and typography must remain the visual focus.

---

## Light Theme

Background: `#F8F7F3` — warm, soft, low glare

Surface: same as background (no separate surface layer)

Primary Text: `#1C1C1C` — the only full-contrast ink

Secondary Text: `#6F6F6A` — translations, labels, metadata

Muted Text: `#6F6F6A` (same as secondary; no separate muted tier)

Divider: `#E8E6DF` — hairline separators, used sparingly

Accent Green: `#5B8062` — small marks only: verse numbers, icons, thin rules

Accent Green Soft: `#EAF1EB` — verse-number badge fill, never a full-width surface

Verse Selected: `#F1EEE5` — warm neutral, the page deepening under the verse

Error: TBD (no error states designed yet)

---

## Dark Theme

Background: `#16140F` — deep warm charcoal, not pure black

Surface: same as background

Primary Text: `#E8E4D9` — warm off-white, not pure white

Secondary Text: `#8E887C` — muted warm grey

Muted Text: `#8E887C` (same as secondary)

Divider: `#2A2720` — subtle, barely visible

Accent Green: `#7BAF84` — slightly brighter to read against the dark surface

Accent Green Soft: `#1E2D22` — darker badge fill for night reading

Verse Selected: `#211E17` — the page deepening further

Error: TBD

---

## Rules

1. Green is an accent, never a surface.
2. The Quran text is the only element allowed to carry full contrast.
3. A selected verse reads as the page deepening, not as a UI selection chip.
4. Both palettes share the same keys — consumers never branch on scheme.
5. The scheme is resolved: user choice → system preference → light default.
