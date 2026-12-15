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
  surahName: { fontSize: 30, lineHeight: 38, fontFamily: SERIF_FONT },
  surahMeta: { fontSize: 13, lineHeight: 18 },

  bismillah: { fontSize: 34, lineHeight: 66, fontFamily: ARABIC_FONT },
  arabic: { fontSize: 31, lineHeight: 60, fontFamily: ARABIC_FONT },
  translation: { fontSize: 16, lineHeight: 27 },

  // Slightly heavier than its size suggests: Arabic-Indic digits are visually
  // lighter than Latin ones, so 13/600 is needed to read as clearly as 12/400
  // would in Latin — while still staying quieter than the translation.
  verseNumber: { fontSize: 13, lineHeight: 17, fontWeight: '600' },
} satisfies Record<string, TextStyle>;

export type Typography = typeof typography;
