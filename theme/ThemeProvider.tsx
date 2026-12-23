/**
 * Theme provider — gives every component the right color palette.
 *
 * The scheme is resolved in this order:
 * 1. The user's manual choice from Settings (persisted in AsyncStorage).
 * 2. By default, the sun outside: day, evening, night.
 *
 * `colors` is passed through context, not imported statically, so that
 * switching the scheme re-renders every consumer with the new palette —
 * StyleSheet.create runs once at module load, so colors must arrive at render
 * time, not at import time.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReactNode } from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import { lightOf, useSkyNow, type Light } from '../services/prayer/useSkyNow';
import { lightColors, nightColors, sepiaColors, type Colors } from './colors';

/**
 * `sky` (the default) follows the sun: day until Asr, evening until Maghrib,
 * then night until sunrise. The others keep one light always.
 */
export type ThemeMode = 'sky' | 'light' | 'sepia' | 'night' | 'system';

const STORAGE_KEY = '@noorquran/theme';

const VALID_MODES: ThemeMode[] = ['sky', 'light', 'sepia', 'night', 'system'];

interface ThemeContextValue {
  /** The resolved palette — already switched to light or dark. */
  colors: Colors;
  /** What the user chose: a specific scheme or "follow the system". */
  mode: ThemeMode;
  /** Whether dark colors are active right now. */
  isDark: boolean;
  /** Change the user's preference. Persists to AsyncStorage. */
  setMode: (mode: ThemeMode) => void;
  /** While someone reads, the light does not change under their eyes. */
  holdLight: (hold: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveColors(mode: ThemeMode, systemScheme: string | null, light: Light): Colors {
  switch (mode) {
    case 'sky':
      return light === 'night' ? nightColors : light === 'evening' ? sepiaColors : lightColors;
    case 'system':
      return systemScheme === 'dark' ? nightColors : lightColors;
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

  const [mode, setModeState] = useState<ThemeMode>('sky');
  const outside = lightOf(useSkyNow().sky);
  const [held, setHeld] = useState<Light | null>(null);
  const light = held ?? outside;
  const latest = useRef(outside);
  latest.current = outside;
  const holdLight = useCallback((hold: boolean) => setHeld(hold ? latest.current : null), []);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load the saved preference once on mount.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        // "Dark" and "night" were two themes; there is one night now.
        if (stored === 'dark') setModeState('night');
        else if (stored && VALID_MODES.includes(stored as ThemeMode)) {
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

  const colors = resolveColors(mode, systemScheme, light);
  const isDark =
    mode === 'night' ||
    (mode === 'system' && systemScheme === 'dark') ||
    (mode === 'sky' && light === 'night');

  const value = useMemo<ThemeContextValue>(
    () => ({ colors, mode, isDark, setMode, holdLight }),
    // `setMode` is stable enough (closure over setState). `colors` changes when
    // mode or systemScheme changes, which is exactly when consumers should
    // re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [colors, mode, isDark, holdLight],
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
