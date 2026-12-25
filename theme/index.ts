export { lightColors, nightColors, prayerColors, sepiaColors } from './colors';
export type { Colors } from './colors';

export { skyColors, type SkyColors } from './sky';

export { ThemeProvider, useTheme, useColors, type ThemeMode } from './ThemeProvider';

export { iconSize, pressedOpacity, touchTarget } from './controls';
export type { IconSize } from './controls';

export {
  arabicSize,
  ARABIC_SIZES,
  BOOK_ARABIC_SIZES,
  bookArabicSize,
  BOOK_CHUNK_SIZE,
  clampSizeStep,
  MAX_PROSE_WIDTH,
  MAX_READING_WIDTH,
  DEFAULT_READING_MODE,
  DEFAULT_SIZE_STEP,
  MAX_SIZE_STEP,
  MIN_SIZE_STEP,
  READING_MODES,
  translationSize,
  TRANSLATION_SIZES,
} from './reading';
export type { ReadingMode, TextSize } from './reading';

export { spacing, screenPadding } from './spacing';
export type { Spacing } from './spacing';

export {
  ARABIC_FONT,
  arabicRoom,
  SERIF_FONT,
  SERIF_SEMI,
  centeredArabic,
  tabular,
  type,
  typography,
} from './typography';
export type { Typography } from './typography';
