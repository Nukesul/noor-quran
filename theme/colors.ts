/**
 * Noor Quran — color tokens.
 *
 * Three lights for the whole app, the same three as the reader's papers:
 * day (warm paper), evening (sepia) and night. The page under words is always
 * flat; every ink below is at least 4.5:1 on every fill it is used on.
 *
 * All palettes share the same keys so consumers never branch on scheme —
 * they ask for `colors.background` and get the right one.
 */

export interface Colors {
  /** Page background. */
  background: string;
  /** Fill of cards and quiet controls. */
  surface: string;
  /** The one thing lifted off the page: the prayer of now, the search field. */
  raised: string;
  /** Text and icons on the accent. */
  onAccent: string;
  /** Quran text and surah name — the only full-contrast ink. */
  textPrimary: string;
  /** Translation, labels, metadata. */
  textSecondary: string;
  /** Hairline separators. */
  divider: string;
  /** The accent: buttons, icons, links. */
  accent: string;
  /** The accent, thinned: badges and chosen things. */
  accentSoft: string;
  /** Selected verse background. */
  verseSelected: string;
  /** Background of the ayah being recited. */
  recitingTint: string;
  /** Shadow colour for floating panels. */
  shadow: string;
  /** "Now": the current prayer and the task of this moment. */
  highlight: string;
  /** The times no prayer is made; errors. */
  danger: string;
}

/** Day, from sunrise to Asr: warm paper, dark ink, bronze. */
const lightColors: Colors = {
  background: '#F6F1E8',
  surface: '#EFE6D5',
  raised: '#FFFDF8',
  onAccent: '#FFFFFF',
  textPrimary: '#24212C',
  textSecondary: '#5A5E6B',
  divider: '#E6DAC3',
  accent: '#7A4E12',
  accentSoft: '#EADFC8',
  verseSelected: '#EFE6D5',
  recitingTint: '#F1E9DA',
  shadow: '#5A3F18',
  highlight: '#80590F',
  danger: '#B23A2C',
};

/** Evening, from Asr to Maghrib: the paper under a low sun. */
const sepiaColors: Colors = {
  background: '#F0E4CC',
  surface: '#E6D7B8',
  raised: '#FBF4E4',
  onAccent: '#FFFFFF',
  textPrimary: '#24212C',
  textSecondary: '#574D3E',
  divider: '#DCCBA8',
  accent: '#7A4E12',
  accentSoft: '#E0CFA8',
  verseSelected: '#E6D7B8',
  recitingTint: '#EADCBF',
  shadow: '#5A3F18',
  highlight: '#7A4E12',
  danger: '#A93326',
};

/** Night, from Maghrib to sunrise: near black but warm, gold for the accent. */
const nightColors: Colors = {
  background: '#1C1A16',
  surface: '#26231E',
  raised: '#26231E',
  onAccent: '#1C1A16',
  textPrimary: '#E8DECA',
  textSecondary: '#B0A692',
  divider: '#3A352C',
  accent: '#D2AE6B',
  accentSoft: '#3A3222',
  verseSelected: '#2B2720',
  recitingTint: '#2A2519',
  shadow: '#000000',
  highlight: '#D2AE6B',
  danger: '#EE8A7C',
};

/** The colour of each prayer: for its dot, its bar and its arc. Never for a page or for words. */
export function prayerColors(isDark: boolean) {
  return {
    fajr: '#C98AA6',
    sunrise: '#E2B26B',
    dhuhr: '#5C8FCB',
    asr: '#D2A03C',
    maghrib: '#D06F4A',
    // Violet is lost on the dark page: a lighter one there.
    isha: isDark ? '#8B80DC' : '#5A4FB0',
  } as const;
}

export { lightColors, sepiaColors, nightColors };
