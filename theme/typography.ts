import type { TextStyle } from 'react-native';

/**
 * Type scale.
 *
 * Arabic runs at a generous size and line height — Arabic diacritics need
 * vertical room, and cramped leading is the fastest way to make a Quran app
 * feel like a generic list view.
 *
 * Arabic is set in Amiri Quran (SIL Open Font License), loaded in App with
 * expo-font. Until it is loaded the system Arabic face is used.
 */
export const ARABIC_FONT = 'AmiriQuran_400Regular';

/** Headings: Source Serif 4 (Adobe, OFL). Body text stays in the system font. */
export const SERIF_FONT = 'SourceSerif4_700Bold';
export const SERIF_SEMI = 'SourceSerif4_600SemiBold';

export const typography = {
  surahLabel: { fontSize: 13, lineHeight: 18 },
  surahName: { fontSize: 32, lineHeight: 38, fontFamily: SERIF_FONT },
  surahMeta: { fontSize: 15, lineHeight: 20 },

  bismillah: { fontSize: 34, lineHeight: 66, fontFamily: ARABIC_FONT },
  arabic: { fontSize: 31, lineHeight: 60, fontFamily: ARABIC_FONT },
  translation: { fontSize: 17, lineHeight: 28 },

  // Slightly heavier than its size suggests: Arabic-Indic digits are visually
  // lighter than Latin ones, so 13/600 is needed to read as clearly as 12/400
  // would in Latin — while still staying quieter than the translation.
  verseNumber: { fontSize: 15, lineHeight: 19, fontWeight: '600' },
} satisfies Record<string, TextStyle>;

export type Typography = typeof typography;

/**
 * Amiri Quran's own line: ascent 1.815 em and descent 0.634 em (hhea and typo
 * agree), so its baseline sits at three quarters of a 2.45 em line. A letter
 * centred by its line therefore lands low in a box, and its tail is clipped —
 * the bug in the course's letter map.
 *
 * This sets the line to exactly that natural height (so Android and the web
 * place the baseline in the same spot), collapses the box to what the glyphs
 * really need, and moves the glyphs up so their middle is the box's middle.
 *
 * Only for a single line: a letter, a word, a short chip. Ayah text keeps its
 * own generous line height.
 */
const AMIRI_ASCENT = 1.815;
const AMIRI_LINE = 2.449;
/**
 * Where the middle of each bare letter sits over the baseline, in em, measured
 * from the glyph outlines of Amiri Quran (isolated forms). With it a lone letter
 * is centred by its own shape: ث with its dots above, ج with its tail below.
 */
const LETTER_MIDDLE: Record<string, number> = {
  ا: 0.35,
  ب: 0.06,
  ت: 0.25,
  ث: 0.3,
  ج: -0.13,
  ح: -0.13,
  خ: -0.01,
  د: 0.19,
  ذ: 0.32,
  ر: 0.03,
  ز: 0.18,
  س: 0.07,
  ش: 0.23,
  ص: 0.08,
  ض: 0.19,
  ط: 0.35,
  ظ: 0.35,
  ع: 0,
  غ: 0.1,
  ف: 0.36,
  ق: 0.22,
  ك: 0.4,
  ل: 0.34,
  م: -0.1,
  ن: 0.27,
  ه: 0.15,
  و: 0.03,
  ى: 0.1,
  ي: -0.02,
  ء: 0.15,
};

/**
 * How far the marks of Amiri Quran really reach, in em — measured on every word
 * of the bundled Quran text (20 028 of them), not taken from the font's header:
 * under the baseline 0.95 (the small meem of عَظِيمٌۭ), over it 1.82 (ۗ). All but
 * one word in a hundred stay within 0.74 underneath.
 */
const MARKS_BELOW = 0.95;
const MARKS_BELOW_USUAL = 0.74;
const MARKS_ABOVE = 1.82;
/** Past the first and last letter of a line, at most (أَلِيمٌۢ): the box ends there too. */
const MARKS_BESIDE = 0.24;

/**
 * The room a text needs beyond its own lines so that no mark is cut.
 *
 * A line of `lineHeight` takes half the difference from the font's natural line
 * off the top and half off the bottom; Android draws nothing outside the first
 * line's top and the last line's bottom, nor past its sides. `rare` is the part of `bottom` only the
 * deepest marks use: it may overlap the gap before whatever comes next.
 */
export function arabicRoom(
  fontSize: number,
  lineHeight: number,
): { top: number; bottom: number; side: number; rare: number } {
  const trimmed = (AMIRI_LINE * fontSize - lineHeight) / 2;
  const below = (AMIRI_LINE - AMIRI_ASCENT) * fontSize - trimmed;
  const above = AMIRI_ASCENT * fontSize - trimmed;
  const bottom = Math.max(0, Math.ceil(MARKS_BELOW * fontSize - below));
  const usual = Math.max(0, Math.ceil(MARKS_BELOW_USUAL * fontSize - below));
  return {
    top: Math.max(0, Math.ceil(MARKS_ABOVE * fontSize - above)),
    bottom,
    side: Math.ceil(MARKS_BESIDE * fontSize),
    rare: bottom - usual,
  };
}

/**
 * How far to the right of the middle of its line a letter's shape stands, em:
 * these reach past their own width, to the right or, below zero, to the left.
 */
const LETTER_ASIDE: Record<string, number> = {
  ج: 0.13,
  ح: 0.13,
  خ: 0.13,
  ع: 0.13,
  غ: 0.13,
  ر: -0.07,
  ز: -0.07,
  و: -0.07,
};

export function centeredArabic(
  fontSize: number,
  kind: 'letter' | 'word' = 'letter',
  /** The letter itself, when the box holds one bare letter: centres it exactly. */
  char?: string,
) {
  // Letters reach about 0.5 em under and 0.7 em over the baseline; words also
  // carry their marks, roughly 0.6 em under and 1.1 em over.
  const box = kind === 'letter' ? 1.4 : 1.9;
  const own = char === undefined ? undefined : LETTER_MIDDLE[char];
  const middle = own ?? (kind === 'letter' ? 0.16 : 0.25);
  const aside = char === undefined ? 0 : (LETTER_ASIDE[char] ?? 0);
  const lineHeight = Math.round(fontSize * AMIRI_LINE);
  const height = Math.round(fontSize * box);
  return {
    fontFamily: ARABIC_FONT,
    fontSize,
    lineHeight,
    marginVertical: (height - lineHeight) / 2,
    includeFontPadding: false,
    // ع ج ح خ ر ز و reach past their own width, up to a fifth of the size, and
    // Android cuts whatever lies outside the line, padding or not. So a letter
    // gets a line as wide as the place it stands in, and stands in its middle.
    ...(kind === 'letter' && { alignSelf: 'stretch' as const, textAlign: 'center' as const }),
    transform: [
      { translateY: Math.round((middle + lineHeight / 2 / fontSize - AMIRI_ASCENT) * fontSize) },
      { translateX: Math.round(-aside * fontSize) },
    ],
  } satisfies TextStyle;
}

/**
 * The type scale: six sizes, two weights. Every screen takes its text from
 * here, so sizes cannot drift apart again (there were 32 of them).
 *
 * Serif only for what names a screen or a thing — the prayer on the sky, a
 * surah, a screen's title. Everything else is the system face.
 */
export const type = {
  /** The one big thing on the sky: the next prayer on Home. */
  hero: { fontFamily: SERIF_FONT, fontSize: 64, lineHeight: 72 },
  /** A screen's title; the prayer in the middle of the ring. */
  title: { fontFamily: SERIF_FONT, fontSize: 32, lineHeight: 38 },
  /** A block: the task of now, a group. */
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  /** Reading text, rows, times. */
  body: { fontSize: 17, lineHeight: 24 },
  /** Under a row or a block: one short line. */
  small: { fontSize: 15, lineHeight: 20 },
  /** Tab labels and the marks around the ring — nothing else is this small. */
  caption: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
} satisfies Record<string, TextStyle>;

/** Times in a column: every digit the same width, so the column never jumps. */
export const tabular = { fontVariant: ['tabular-nums'] } satisfies TextStyle;
