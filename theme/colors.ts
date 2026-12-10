/**
 * Noor Quran — color tokens.
 *
 * Green is an accent, never a surface. The Quran text is the only element
 * allowed to carry full contrast; everything else recedes.
 *
 * Both palettes share the same keys so consumers never branch on scheme —
 * they ask for `colors.background` and get the right one.
 */

/** Light palette — warm, soft, low glare. */
const lightColors = {
  /** Page background — warm, soft, low glare. */
  background: '#F8F7F3',
  /** Fill of cards and quiet controls: one step off the page, never a contrast. */
  surface: '#F0EEE7',
  /** Text and icons on the accent. */
  onAccent: '#FBFAF6',

  /** Quran text and surah name. The only full-contrast ink in the app. */
  textPrimary: '#1C1C1C',
  /** Translation, labels, metadata. */
  textSecondary: '#6F6F6A',

  /** Hairline separators. Used sparingly. */
  divider: '#E8E6DF',

  /** Accent green — small marks only: verse numbers, icons, thin rules. */
  accent: '#5B8062',
  /** Soft green — the verse-number badge fill. Never a full-width surface. */
  accentSoft: '#EAF1EB',

  /**
   * Selected verse background.
   * Deliberately a warmer neutral rather than the green accent: a large green
   * block would pull attention away from the Quran text. This reads as the
   * page slightly deepening under the verse, not as a UI selection chip.
   */
  verseSelected: '#F1EEE5',

  /** The ayah being recited. A whisper of the accent, quieter than selection. */
  recitingTint: '#F2F5F0',

  /** Shadow colour for floating panels (ReadingControls). */
  shadow: '#1C1C1C',
} as const;

/** Dark palette — deep, calm, easy on the eyes in low light. */
const darkColors = {
  /** Page background — deep warm charcoal, not pure black. */
  background: '#16140F',
  /** Fill of cards and quiet controls: one step off the page, never a contrast. */
  surface: '#1F1C16',
  /** Text and icons on the accent. */
  onAccent: '#16140F',

  /** Quran text — warm off-white, not pure white (pure white burns at night). */
  textPrimary: '#E8E4D9',
  /** Translation, labels, metadata — muted warm grey. */
  textSecondary: '#8E887C',

  /** Hairline separators — subtle, barely visible. */
  divider: '#2A2720',

  /** Accent green — slightly brighter to read against the dark surface. */
  accent: '#7BAF84',
  /** Soft green — the verse-number badge fill, darker for night reading. */
  accentSoft: '#1E2D22',

  /** Selected verse — a warm dark tone, the page deepening further. */
  verseSelected: '#211E17',
  recitingTint: '#1B211B',

  /** Shadow colour — darker and more opaque for dark mode depth. */
  shadow: '#000000',
} as const;

export interface Colors {
  /** Page background. */
  background: string;
  /** Fill of cards and quiet controls. */
  surface: string;
  /** Text and icons on the accent. */
  onAccent: string;
  /** Quran text and surah name — the only full-contrast ink. */
  textPrimary: string;
  /** Translation, labels, metadata. */
  textSecondary: string;
  /** Hairline separators. */
  divider: string;
  /** Accent green — small marks only. */
  accent: string;
  /** Soft green — verse-number badge fill. */
  accentSoft: string;
  /** Selected verse background. */
  verseSelected: string;
  /** Background of the ayah being recited. */
  recitingTint: string;
  /** Shadow colour for floating panels. */
  shadow: string;
}

/**
 * Sepia — warm paper for long reading by daylight or lamp. Lower contrast than
 * white, ink brown rather than black; the accent shifts towards olive so it
 * still reads as green on a yellowish page.
 */
const sepiaColors: Colors = {
  background: '#F4ECD8',
  /** Fill of cards and quiet controls: one step off the page, never a contrast. */
  surface: '#EDE3CA',
  /** Text and icons on the accent. */
  onAccent: '#FAF5E8',
  textPrimary: '#33291D',
  textSecondary: '#7A6A55',
  divider: '#E2D5B8',
  accent: '#5E7A4C',
  accentSoft: '#E5E3C6',
  verseSelected: '#EBDFC3',
  recitingTint: '#EEE7CF',
  shadow: '#33291D',
};

/**
 * Night — for reading in the dark. True black (pixels off on OLED, no glow
 * around the phone), text dimmed so nothing glares, accent quieter still.
 */
const nightColors: Colors = {
  background: '#000000',
  /** Fill of cards and quiet controls: one step off the page, never a contrast. */
  surface: '#0E0D0B',
  /** Text and icons on the accent. */
  onAccent: '#000000',
  textPrimary: '#CBC4B4',
  textSecondary: '#7B7568',
  divider: '#1D1B17',
  accent: '#6A9871',
  accentSoft: '#13201A',
  verseSelected: '#121110',
  recitingTint: '#0E1510',
  shadow: '#000000',
};

export { lightColors, darkColors, sepiaColors, nightColors };
