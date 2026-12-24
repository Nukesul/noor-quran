import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';

import { clearOthers, downloadApk, installApk, isDownloaded } from './apkInstaller';
import { newerRelease, ownBuild, VERSION_URL, type Release } from './update';

export const OWN_BUILD = ownBuild(process.env.EXPO_PUBLIC_BUILD_NUMBER);
/** Only an APK made by CI can be compared with the published one. */
export const updatesSupported = Platform.OS === 'android' && OWN_BUILD !== null;

/** The build the person said «later» to: Home is quiet about it, the next one is offered. */
const DISMISSED_KEY = 'noorquran.updateDismissed.v1';
const RECHECK_MS = 3 * 60 * 60 * 1000;
const TIMEOUT_MS = 15_000;

export interface UpdateState {
  phase:
    'idle' | 'checking' | 'latest' | 'offline' | 'available' | 'downloading' | 'ready' | 'failed';
  /** The newer release, when there is one. */
  release: Release | null;
  /** 0…100 */
  percent: number;
  dismissed: boolean;
}

let state: UpdateState = { phase: 'idle', release: null, percent: 0, dismissed: false };
const listeners = new Set<() => void>();
let checkedAt = 0;
let checking = false;
let download: AbortController | null = null;

function set(change: Partial<UpdateState>) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUpdate(): UpdateState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

/** `asked`: by hand from Settings, so the answer is shown even when there is nothing new. */
export async function checkForUpdate(asked = false): Promise<void> {
  if (!updatesSupported || checking || state.phase === 'downloading') return;
  checking = true;
  if (asked && !state.release) set({ phase: 'checking' });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(VERSION_URL, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!response.ok) throw new Error(String(response.status));
    const release = newerRelease(OWN_BUILD, await response.json());
    checkedAt = Date.now();
    clearOthers(release?.build ?? null);
    const dismissed =
      release !== null &&
      (await AsyncStorage.getItem(DISMISSED_KEY).catch(() => null)) === String(release.build);
    set({
      release,
      dismissed,
      phase: release === null ? 'latest' : isDownloaded(release.build) ? 'ready' : 'available',
    });
  } catch {
    // No internet or no release right now. Unasked, that is nobody's worry.
    if (asked && !state.release) set({ phase: 'offline' });
  } finally {
    clearTimeout(timer);
    checking = false;
  }
}

export async function downloadUpdate(): Promise<void> {
  const { release, phase } = state;
  if (!release || phase === 'downloading') return;
  const controller = new AbortController();
  download = controller;
  set({ phase: 'downloading', percent: 0 });
  try {
    await downloadApk(
      release,
      (share) => {
        const percent = Math.floor(share * 100);
        if (percent !== state.percent) set({ percent });
      },
      controller.signal,
    );
  } catch {
    set({ phase: controller.signal.aborted ? 'available' : 'failed' });
    return;
  }
  set({ phase: 'ready' });
  // Off in another app: the installer waits for the person to come back and press the button.
  if (AppState.currentState === 'active') await installUpdate();
}

export function cancelDownload() {
  download?.abort();
}

export async function installUpdate(): Promise<void> {
  if (!state.release) return;
  if (!isDownloaded(state.release.build)) {
    // The system may have cleared the cache.
    set({ phase: 'available' });
    return;
  }
  try {
    await installApk(state.release.build);
  } catch {
    set({ phase: 'failed' });
  }
}

export function dismissUpdate() {
  if (!state.release) return;
  void AsyncStorage.setItem(DISMISSED_KEY, String(state.release.build)).catch(() => undefined);
  set({ dismissed: true });
}

/** Looks for a new version at launch and when the app is opened again hours later. */
export function useUpdateChecks() {
  useEffect(() => {
    void checkForUpdate();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active' && Date.now() - checkedAt > RECHECK_MS) void checkForUpdate();
    });
    return () => subscription.remove();
  }, []);
}
