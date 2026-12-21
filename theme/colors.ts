/**
 * Noor Quran — color tokens.
 *
 * Green is an accent, never a surface. The Quran text is the only element
 * allowed to carry full contrast; everything else recedes.
 *
 * Both palettes share the same keys so consumers never branch on scheme —
 * they ask for `colors.background` and get the right one.
 */

/** Light palette — the sky's own light: blue-white page, deep navy ink, one green. */
const lightColors = {
  /** Page background — warm, soft, low glare. */
  background: '#F3F6FA',
  /** Fill of cards and quiet controls: one step off the page, never a contrast. */
  surface: '#E6ECF4',
  /** Text and icons on the accent. */
  onAccent: '#FFFFFF',

  /** Quran text and surah name. The only full-contrast ink in the app. */
  textPrimary: '#162041',
  /** Translation, labels, metadata. */
  textSecondary: '#535C7A',

  /** Hairline separators. Used sparingly. */
  divider: '#DCE3EE',

  /** Accent green — small marks only: verse numbers, icons, thin rules. */
  accent: '#1E7A52',
  /** Soft green — the verse-number badge fill. Never a full-width surface. */
  accentSoft: '#DDEFE5',

  /**
   * Selected verse background.
   * Deliberately a warmer neutral rather than the green accent: a large green
   * block would pull attention away from the Quran text. This reads as the
   * page slightly deepening under the verse, not as a UI selection chip.
   */
  verseSelected: '#E8EEF6',

  /** The ayah being recited. A whisper of the accent, quieter than selection. */
  recitingTint: '#EAF3EE',

  /** Shadow colour for floating panels (ReadingControls). */
  shadow: '#162041',
  /** "Now": the prayer whose time it is, the task of this moment. Dark gold on a light page. */
  highlight: '#9A5A00',
  /** The times no prayer is made. */
  danger: '#C2412F',
} as const;

/** Dark palette — the night sky: warm indigo, warm white ink, the moon's gold for "now". */
const darkColors = {
  /** Page background — deep warm charcoal, not pure black. */
  background: '#12112F',
  /** Fill of cards and quiet controls: one step off the page, never a contrast. */
  surface: '#1D1C46',
  /** Text and icons on the accent. */
  onAccent: '#0B1A14',

  /** Quran text — warm off-white, not pure white (pure white burns at night). */
  textPrimary: '#F6F1E7',
  /** Translation, labels, metadata — muted warm grey. */
  textSecondary: '#BDB8D6',

  /** Hairline separators — subtle, barely visible. */
  divider: '#2A2858',

  /** Accent green — deep enough to be calm (not mint), still ≥ 4.8:1 for text on every night fill. */
  accent: '#45B886',
  /** Soft green — the verse-number badge fill, darker for night reading. */
  accentSoft: '#1E3A44',

  /** Selected verse — a warm dark tone, the page deepening further. */
  verseSelected: '#1D1C46',
  recitingTint: '#182A3A',

  /** Shadow colour — darker and more opaque for dark mode depth. */
  shadow: '#000000',
  /** "Now" at night: the moon's gold. */
  highlight: '#F3C46A',
  danger: '#FF8F80',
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
  /** "Now": the current prayer and the task of this moment. */
  highlight: string;
  /** The times no prayer is made; errors. */
  danger: string;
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
  highlight: '#8A5A14',
  danger: '#B4442E',
};

/**
 * Night — for reading in the dark: the night sky's indigo taken almost to
 * black, warm dimmed ink so nothing glares, accent quieter still.
 */
const nightColors: Colors = {
  background: '#0C0B24',
  /** Fill of cards and quiet controls: one step off the page, never a contrast. */
  surface: '#15143A',
  /** Text and icons on the accent. */
  onAccent: '#0C0B24',
  textPrimary: '#E4DED2',
  textSecondary: '#9A96B8',
  divider: '#1E1D45',
  accent: '#6FCF9F',
  accentSoft: '#163029',
  verseSelected: '#15143A',
  recitingTint: '#122220',
  shadow: '#000000',
  highlight: '#D9AE5A',
  danger: '#E8857A',
};

export { lightColors, darkColors, sepiaColors, nightColors };
