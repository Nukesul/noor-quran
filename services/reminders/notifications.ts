import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { dailyHadithFor } from '../../constants/dailyHadiths';
import { loadHadith } from '../hadith/hadithService';
import { loadPrayerState } from '../prayer/prayerStore';
import { dayTimes, PRAYERS, type PrayerName } from '../prayer/prayerTimes';
import { FIXED, MOVABLE, type TaskId } from '../day/dayPlan';
import { loadAssignment } from '../day/planStore';
import { dayNumber } from '../hifz/schedule';
import { splitNarration } from '../text/presentation';
import type { ReminderId, ReminderSettings } from './reminderSettings';

/**
 * Local reminders, scheduled on the phone. No server, no account: the phone
 * fires them even with the app closed.
 *
 * Daily ones repeat on their own. The hadith of the day changes every day, so
 * it is scheduled a week ahead with that day's words and topped up every time
 * the app opens.
 */

export const remindersSupported = true;

const CHANNEL_ID = 'reminders';
const HADITH_DAYS_AHEAD = 7;
/** Prayer times move a minute or two a day, so each is a dated notification, topped up at launch. */
const PRAYER_DAYS_AHEAD = 5;
const BODY_LIMIT = 180;

/** Where a tapped reminder leads. */
export type ReminderTarget =
  | { screen: 'adhkar'; category: 'morning' | 'evening' }
  | { screen: 'hifz' }
  | { screen: 'hadith'; collection: 'bukhari'; book: number; number: number }
  | { screen: 'prayer' };

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureChannel(name: string): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/**
 * Asks once, when a reminder is first turned on. On Android 13+ the system
 * only shows the prompt after a channel exists, so the channel comes first.
 */
export async function requestReminderPermission(channelName: string): Promise<boolean> {
  try {
    await ensureChannel(channelName);
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/**
 * A notification in a few seconds, from the phone check in Settings: shows
 * whether this phone delivers the app's notifications at all.
 */
export async function sendTestReminder(
  channelName: string,
  title: string,
  body: string,
): Promise<boolean> {
  if (!(await requestReminderPermission(channelName))) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        channelId: CHANNEL_ID,
      },
    });
    return true;
  } catch {
    return false;
  }
}

export interface ReminderTexts {
  channel: string;
  title: (id: ReminderId) => string;
  body: (id: Exclude<ReminderId, 'hadith'>) => string;
  hadithFallback: string;
  language: 'rus' | 'eng';
  prayerTitle: (name: PrayerName) => string;
  /** The tasks that follow this prayer in the day plan, or the plain line when there are none. */
  prayerBody: (tasks: TaskId[]) => string;
}

function shorten(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= BODY_LIMIT) return flat;
  const cut = flat.slice(0, BODY_LIMIT);
  const space = cut.lastIndexOf(' ');
  return `${cut.slice(0, space > BODY_LIMIT * 0.6 ? space : BODY_LIMIT)}…`;
}

/**
 * Replaces every scheduled reminder with what `settings` asks for.
 * Everything scheduled belongs to this function, so clearing all first is safe.
 */
export async function applyReminders(settings: ReminderSettings, texts: ReminderTexts) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const prayer = await loadPrayerState();
    const prayersOn = !!prayer.place && PRAYERS.some((name) => prayer.notify[name]);
    const anyOn = prayersOn || Object.values(settings).some((item) => item.enabled);
    if (!anyOn) return;

    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;
    await ensureChannel(texts.channel);

    const daily: Exclude<ReminderId, 'hadith'>[] = ['morning', 'evening', 'hifz'];
    for (const id of daily) {
      const reminder = settings[id];
      if (!reminder.enabled) continue;
      const data: ReminderTarget =
        id === 'hifz' ? { screen: 'hifz' } : { screen: 'adhkar', category: id };
      await Notifications.scheduleNotificationAsync({
        content: { title: texts.title(id), body: texts.body(id), data },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: Math.floor(reminder.minutes / 60),
          minute: reminder.minutes % 60,
          channelId: CHANNEL_ID,
        },
      });
    }

    if (prayersOn && prayer.place) {
      const assignment = await loadAssignment();
      const tasksAfter = (name: PrayerName): TaskId[] => [
        ...(Object.keys(FIXED) as (keyof typeof FIXED)[]).filter((task) => FIXED[task] === name),
        ...MOVABLE.filter((task) => assignment[task] === name),
      ];
      const now = new Date();
      for (let ahead = 0; ahead < PRAYER_DAYS_AHEAD; ahead += 1) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead, 12);
        const times = dayTimes(prayer.place, day, prayer.settings);
        for (const name of PRAYERS) {
          if (!prayer.notify[name] || times[name].getTime() <= now.getTime()) continue;
          const data: ReminderTarget = { screen: 'prayer' };
          await Notifications.scheduleNotificationAsync({
            content: {
              title: texts.prayerTitle(name),
              body: texts.prayerBody(tasksAfter(name)),
              data,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: times[name],
              channelId: CHANNEL_ID,
            },
          });
        }
      }
    }

    if (settings.hadith.enabled) {
      const now = new Date();
      for (let ahead = 0; ahead < HADITH_DAYS_AHEAD; ahead += 1) {
        const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead);
        at.setHours(Math.floor(settings.hadith.minutes / 60), settings.hadith.minutes % 60, 0, 0);
        if (at.getTime() <= now.getTime()) continue;

        const ref = dailyHadithFor(dayNumber(at));
        let body = texts.hadithFallback;
        try {
          const hadith = await loadHadith('bukhari', ref.book, ref.number, texts.language);
          // The saying itself, as published; cut only for length, with an ellipsis.
          if (hadith) body = shorten(splitNarration(hadith.translation).body);
        } catch {
          // Offline: the reminder still comes and opens the hadith.
        }
        const data: ReminderTarget = { screen: 'hadith', collection: 'bukhari', ...ref };
        await Notifications.scheduleNotificationAsync({
          content: { title: texts.title('hadith'), body, data },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at,
            channelId: CHANNEL_ID,
          },
        });
      }
    }
  } catch {
    // A reminder that could not be scheduled is not worth stopping the app for.
  }
}

/** Calls `onOpen` when the person taps a reminder, including the one that launched the app. */
export function useReminderTaps(onOpen: (target: ReminderTarget) => void): void {
  const last = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!last) return;
    const data = last.notification.request.content.data as Partial<ReminderTarget> | undefined;
    if (data && typeof data.screen === 'string') onOpen(data as ReminderTarget);
    // Each response is handled once; `onOpen` changing must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last]);
}
