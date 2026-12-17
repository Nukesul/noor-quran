/**
 * Theme provider — gives every component the right color palette.
 *
 * The scheme is resolved in this order:
 * 1. The user's manual choice from Settings (persisted in AsyncStorage).
 * 2. The system preference (useColorScheme).
 * 3. Light, as the default.
 *
 * `colors` is passed through context, not imported statically, so that
 * switching the scheme re-renders every consumer with the new palette —
 * StyleSheet.create runs once at module load, so colors must arrive at render
 * time, not at import time.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { darkColors, lightColors, nightColors, sepiaColors, type Colors } from './colors';

export type ThemeMode = 'light' | 'dark' | 'system' | 'sepia' | 'night';

const STORAGE_KEY = '@noorquran/theme';

const VALID_MODES: ThemeMode[] = ['light', 'dark', 'system', 'sepia', 'night'];

interface ThemeContextValue {
  /** The resolved palette — already switched to light or dark. */
  colors: Colors;
  /** What the user chose: a specific scheme or "follow the system". */
  mode: ThemeMode;
  /** Whether dark colors are active right now. */
  isDark: boolean;
  /** Change the user's preference. Persists to AsyncStorage. */
  setMode: (mode: ThemeMode) => void;
  /** Cards are see-through glass over a picture (the sky), not paper. */
  glass?: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveColors(mode: ThemeMode, systemScheme: string | null): Colors {
  switch (mode) {
    case 'system':
      return systemScheme === 'dark' ? darkColors : lightColors;
    case 'dark':
      return darkColors;
    case 'sepia':
      return sepiaColors;
    case 'night':
      return nightColors;
    default:
      return lightColors;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();

  const [mode, setModeState] = useState<ThemeMode>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  // Load the saved preference once on mount.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored && VALID_MODES.includes(stored as ThemeMode)) {
          setModeState(stored as ThemeMode);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoaded(true));
  }, []);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  };

  const colors = resolveColors(mode, systemScheme);
  const isDark =
    mode === 'dark' || mode === 'night' || (mode === 'system' && systemScheme === 'dark');

  const value = useMemo<ThemeContextValue>(
    () => ({ colors, mode, isDark, setMode }),
    // `setMode` is stable enough (closure over setState). `colors` changes when
    // mode or systemScheme changes, which is exactly when consumers should
    // re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [colors, mode, isDark],
  );

  // Render children as soon as the saved preference is loaded (or the load
  // fails). The system scheme is available synchronously, so "system" mode
  // does not need to wait.
  if (!isLoaded) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * Access the current color palette and theme controls.
 *
 * Every component that uses colors must call this hook — importing `colors`
 * statically from `theme/colors` would freeze the palette at module load
 * and never switch.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}

/** Convenience: just the colors, for components that don't need mode/isDark. */
export function useColors(): Colors {
  return useTheme().colors;
}

/**
 * A part of the screen with its own palette — the sky on Home and the prayer
 * screen, where cards are glass over the picture. Everything inside asks
 * useColors() as usual and gets these colours.
 */
export function ColorsOverride({
  colors,
  isDark,
  children,
}: {
  colors: Colors;
  isDark: boolean;
  children: ReactNode;
}) {
  const context = useTheme();
  const value = useMemo<ThemeContextValue>(
    () => ({ ...context, colors, isDark, glass: true }),
    [context, colors, isDark],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
