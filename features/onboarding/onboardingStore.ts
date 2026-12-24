import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const DONE_KEY = 'noorquran.onboarding.v1';
/** Answered by the older first-run card: such a person has already met the app. */
const WELCOME_KEY = 'noorquran.welcome.v1';

let visible: boolean | null = null;
const listeners = new Set<(value: boolean) => void>();

function set(value: boolean) {
  visible = value;
  listeners.forEach((listener) => listener(value));
}

async function load() {
  try {
    const [done, welcome] = await AsyncStorage.multiGet([DONE_KEY, WELCOME_KEY]);
    set(done[1] === null && welcome[1] === null);
  } catch {
    set(false);
  }
}

/** Whether the first-run introduction is showing: once on a new phone, and again from Settings. */
export function useOnboardingVisible(): boolean | null {
  const [value, setValue] = useState(visible);
  useEffect(() => {
    listeners.add(setValue);
    if (visible === null) void load();
    else setValue(visible);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}

/** Opened by hand from Settings, not on a first run. */
let again = false;

export function openedAgain(): boolean {
  return again;
}

export function openOnboarding() {
  again = true;
  set(true);
}

export function finishOnboarding() {
  again = false;
  set(false);
  void AsyncStorage.setItem(DONE_KEY, new Date().toISOString()).catch(() => undefined);
}

export function saveReadingAnswer(answer: 'beginner' | 'slow' | 'reader') {
  void AsyncStorage.setItem(WELCOME_KEY, answer).catch(() => undefined);
}

/** What the person said about reading Arabic at the start, if anything. */
export async function loadReadingAnswer(): Promise<'beginner' | 'slow' | 'reader' | null> {
  try {
    const value = await AsyncStorage.getItem(WELCOME_KEY);
    return value === 'beginner' || value === 'slow' || value === 'reader' ? value : null;
  } catch {
    return null;
  }
}
