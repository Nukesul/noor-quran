import type { SkyPhase } from '../services/prayer/sky';

/**
 * The sky over Today, one for each part of the day: `top` stands behind the
 * clock of the phone, `low` on the horizon of the graph. The page under it
 * stays flat. Words lie on all three, so each is tested against the inks.
 */
export interface SkyColors {
  top: string;
  mid: string;
  low: string;
  /** The quiet words on it. */
  quiet: string;
  stars: boolean;
  /** The sun and the moon on their way. */
  sun: string;
  moon: string;
}

const day = (top: string, mid: string, low: string): SkyColors => ({
  top,
  mid,
  low,
  quiet: '#4A4D59',
  stars: false,
  sun: '#D97A08',
  moon: '#5A4FB0',
});
const night = (top: string, mid: string, low: string, stars = false): SkyColors => ({
  top,
  mid,
  low,
  quiet: '#C6BCA8',
  stars,
  sun: '#F5B948',
  moon: '#FFE7B3',
});

/** Under the light and the evening paper: dark ink. */
const LIGHT: Record<SkyPhase, SkyColors> = {
  dawn: day('#D9DBEA', '#EADFE6', '#F9DDCB'),
  morning: day('#CFE2EF', '#E2ECEE', '#FCEBC8'),
  noon: day('#C2DDF1', '#D8E8F1', '#EEF2EA'),
  golden: day('#E6DCC3', '#F2DFB4', '#FAD48F'),
  // A low sun is redder, and has to be seen on its own glow.
  sunset: { ...day('#E2D3CB', '#F1CFAE', '#F8B988'), sun: '#C24A10' },
  dusk: day('#D8D5E6', '#E8D8DE', '#F6CDB8'),
  night: day('#D3D4E7', '#DEDBE9', '#EBE1E4'),
};

/** Under the night page: light ink. */
const DARK: Record<SkyPhase, SkyColors> = {
  dawn: night('#161C36', '#292A49', '#573A4C'),
  morning: night('#14263A', '#1C3449', '#3A4650'),
  noon: night('#12273D', '#19344D', '#274559'),
  golden: night('#1E2433', '#33302F', '#5A4322'),
  sunset: night('#1D1E33', '#3A2A38', '#6B3B2A'),
  dusk: night('#1A1932', '#33243C', '#653629'),
  night: night('#0F1228', '#181A35', '#282647', true),
};

export function skyColors(phase: SkyPhase, isDark: boolean): SkyColors {
  return (isDark ? DARK : LIGHT)[phase];
}
