import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import {
  DEFAULT_PRAYER_SETTINGS,
  METHODS,
  PRAYERS,
  type Place,
  type PrayerName,
  type PrayerSettings,
} from './prayerTimes';

/**
 * Where the person is, how times are counted, and which prayers ring.
 * Kept on the phone only. Every screen that shows prayer times reads the same
 * state, so a change on one is seen on all.
 */
export interface PrayerState {
  place: Place | null;
  settings: PrayerSettings;
  /** Prayers with a notification at their time. All off until turned on. */
  notify: Record<PrayerName, boolean>;
  /** Today's times kept in the notification shade, like a status line. On by default. */
  pinned: boolean;
}

const KEY = 'noorquran.prayer.v1';
const OFF = Object.fromEntries(PRAYERS.map((name) => [name, false])) as Record<PrayerName, boolean>;
export const EMPTY_PRAYER_STATE: PrayerState = {
  place: null,
  settings: DEFAULT_PRAYER_SETTINGS,
  notify: OFF,
  pinned: true,
};

let current: PrayerState | null = null;
const listeners = new Set<(state: PrayerState) => void>();

function sanitize(raw: Partial<PrayerState> | null): PrayerState {
  const place =
    raw?.place && Number.isFinite(raw.place.latitude) && Number.isFinite(raw.place.longitude)
      ? {
          latitude: raw.place.latitude,
          longitude: raw.place.longitude,
          name: String(raw.place.name ?? ''),
        }
      : null;
  const method = METHODS.includes(raw?.settings?.method as never)
    ? (raw!.settings!.method as PrayerSettings['method'])
    : DEFAULT_PRAYER_SETTINGS.method;
  const asr = raw?.settings?.asr === 'standard' ? 'standard' : 'hanafi';
  const notify = { ...OFF };
  for (const name of PRAYERS) notify[name] = raw?.notify?.[name] === true;
  return { place, settings: { method, asr }, notify, pinned: raw?.pinned !== false };
}

let loading: Promise<PrayerState> | null = null;
export function loadPrayerState(): Promise<PrayerState> {
  if (current) return Promise.resolve(current);
  loading ??= AsyncStorage.getItem(KEY)
    .then((value) => sanitize(value ? (JSON.parse(value) as Partial<PrayerState>) : null))
    .catch(() => EMPTY_PRAYER_STATE)
    .then((state) => {
      current ??= state;
      listeners.forEach((listener) => listener(current!));
      return current;
    });
  return loading;
}

export function updatePrayerState(patch: (state: PrayerState) => PrayerState): PrayerState {
  const next = patch(current ?? EMPTY_PRAYER_STATE);
  current = next;
  listeners.forEach((listener) => listener(next));
  void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
  return next;
}

/** The shared prayer state; null until read from storage. */
export function usePrayerState(): PrayerState | null {
  const [state, setState] = useState<PrayerState | null>(current);
  useEffect(() => {
    listeners.add(setState);
    if (current) setState(current);
    else void loadPrayerState();
    return () => {
      listeners.delete(setState);
    };
  }, []);
  return state;
}

/**
 * The time, minute by minute: it changes together with the phone's own clock,
 * and at once when the app comes back from the background.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      clearTimeout(timer);
      const at = new Date();
      setNow(at);
      // A little past the turn, so the minute has surely changed.
      timer = setTimeout(tick, 60_050 - (at.getTime() % 60_000));
    };
    tick();
    const back = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearTimeout(timer);
      back.remove();
    };
  }, []);
  return now;
}
