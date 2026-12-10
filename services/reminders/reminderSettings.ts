import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Which reminders are on and when. Times are minutes after midnight on the
 * phone's clock. Everything starts off: a reminder is something the person
 * turns on, not something the app decides for them.
 */
export type ReminderId = 'morning' | 'evening' | 'hifz' | 'hadith';

export const REMINDER_IDS: readonly ReminderId[] = ['morning', 'evening', 'hadith', 'hifz'];

export interface Reminder {
  enabled: boolean;
  minutes: number;
}

export type ReminderSettings = Record<ReminderId, Reminder>;

export const DEFAULT_REMINDERS: ReminderSettings = {
  morning: { enabled: false, minutes: 6 * 60 + 30 },
  evening: { enabled: false, minutes: 18 * 60 },
  hadith: { enabled: false, minutes: 9 * 60 },
  hifz: { enabled: false, minutes: 20 * 60 },
};

const STORAGE_KEY = 'noorquran.reminders.v1';

export async function loadReminderSettings(): Promise<ReminderSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDERS;
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    const result = { ...DEFAULT_REMINDERS };
    for (const id of REMINDER_IDS) {
      const entry = parsed[id];
      if (entry && typeof entry.enabled === 'boolean' && Number.isFinite(entry.minutes)) {
        result[id] = { enabled: entry.enabled, minutes: clampMinutes(entry.minutes) };
      }
    }
    return result;
  } catch {
    return DEFAULT_REMINDERS;
  }
}

export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // The schedule itself is already set; only the remembered choice is lost.
  }
}

export function clampMinutes(minutes: number): number {
  const day = 24 * 60;
  return ((Math.round(minutes) % day) + day) % day;
}

/** "06:30" — 24-hour, as Russian and Kyrgyz readers expect. */
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}
