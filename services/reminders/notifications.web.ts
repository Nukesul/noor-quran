import type { ReminderId, ReminderSettings } from './reminderSettings';

/**
 * The browser build has no local notifications: reminders are a phone feature.
 * Same exports as the native module, doing nothing, so screens need no checks
 * beyond `remindersSupported`.
 */

export const remindersSupported = false;

export type ReminderTarget =
  | { screen: 'adhkar'; category: 'morning' | 'evening' }
  | { screen: 'hifz' }
  | { screen: 'hadith'; collection: 'bukhari'; book: number; number: number }
  | { screen: 'prayer' };

export interface ReminderTexts {
  channel: string;
  title: (id: ReminderId) => string;
  body: (id: Exclude<ReminderId, 'hadith'>) => string;
  hadithFallback: string;
  language: 'rus' | 'eng';
  prayerTitle: (name: import('../prayer/prayerTimes').PrayerName) => string;
  prayerBody: (tasks: import('../day/dayPlan').TaskId[]) => string;
}

export async function sendTestReminder(
  _channelName: string,
  _title: string,
  _body: string,
): Promise<boolean> {
  return false;
}

export async function requestReminderPermission(_channelName: string): Promise<boolean> {
  return false;
}

export async function applyReminders(
  _settings: ReminderSettings,
  _texts: ReminderTexts,
): Promise<void> {}

export function useReminderTaps(_onOpen: (target: ReminderTarget) => void): void {}
