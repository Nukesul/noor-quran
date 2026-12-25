import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { dailyHadithFor } from '../../constants/dailyHadiths';
import { loadHadith } from '../hadith/hadithService';
import { reportOf } from '../hadith/narration';
import { loadPrayerState } from '../prayer/prayerStore';
import { DAY_TIMES, dayTimes, PRAYERS, type DayTime, type PrayerName } from '../prayer/prayerTimes';
import { FIXED, MOVABLE, type TaskId } from '../day/dayPlan';
import { loadAssignment } from '../day/planStore';
import { dayNumber } from '../hifz/schedule';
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
/** Prayer times come loud and on top: their own channel, so the phone's sound settings can tell them apart. */
const PRAYER_CHANNEL_ID = 'prayer-v2';
/** The quiet line with today's times in the notification shade. */
const TIMES_CHANNEL_ID = 'prayer-times';
const TIMES_PREFIX = 'prayer-times-';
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
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannel(
  name: string,
  names?: { prayer: string; times: string },
): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name,
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });
  if (!names) return;
  await Notifications.setNotificationChannelAsync(PRAYER_CHANNEL_ID, {
    name: names.prayer,
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 300, 200, 300],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationChannelAsync(TIMES_CHANNEL_ID, {
    name: names.times,
    importance: Notifications.AndroidImportance.LOW,
    showBadge: false,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

const hhmm = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
const dateKey = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

/** Removes yesterday's line of times from the shade before today's goes up. */
async function clearTimesLines(): Promise<void> {
  try {
    const shown = await Notifications.getPresentedNotificationsAsync();
    for (const item of shown)
      if (item.request.identifier.startsWith(TIMES_PREFIX))
        await Notifications.dismissNotificationAsync(item.request.identifier);
  } catch {
    // Nothing shown, or the list is not available: the new line simply joins.
  }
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
  prayerTitle: (name: PrayerName, time: string) => string;
  /** Names for the two prayer channels in the phone's notification settings. */
  prayerChannel: string;
  timesChannel: string;
  timesTitle: (place: string) => string;
  dayTimeName: (name: DayTime) => string;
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
    const pinnedOn = !!prayer.place && prayer.pinned;
    const anyOn = prayersOn || pinnedOn || Object.values(settings).some((item) => item.enabled);
    await clearTimesLines();
    if (!anyOn) return;

    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;
    await ensureChannel(texts.channel, { prayer: texts.prayerChannel, times: texts.timesChannel });

    // Today's times in the shade, and each next day's at a few minutes past midnight.
    if (pinnedOn && prayer.place) {
      const place = prayer.place;
      const now = new Date();
      for (let ahead = 0; ahead < PRAYER_DAYS_AHEAD; ahead += 1) {
        const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead, 12);
        const times = dayTimes(place, day, prayer.settings);
        const content = {
          title: texts.timesTitle(place.name),
          body: DAY_TIMES.map((name) => `${texts.dayTimeName(name)} ${hhmm(times[name])}`).join(
            ' · ',
          ),
          data: { screen: 'prayer' } satisfies ReminderTarget,
          sticky: true,
          autoDismiss: false,
        };
        const identifier = `${TIMES_PREFIX}${dateKey(day)}`;
        if (ahead === 0) {
          await Notifications.scheduleNotificationAsync({
            identifier,
            content,
            trigger: { channelId: TIMES_CHANNEL_ID },
          });
        } else {
          const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 5);
          await Notifications.scheduleNotificationAsync({
            identifier,
            content,
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: at,
              channelId: TIMES_CHANNEL_ID,
            },
          });
        }
      }
    }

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
              title: texts.prayerTitle(name, hhmm(times[name])),
              body: texts.prayerBody(tasksAfter(name)),
              data,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: times[name],
              channelId: PRAYER_CHANNEL_ID,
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
          // The hadith as published, without who passed it on; cut only for length, with an ellipsis.
          if (hadith) body = shorten(reportOf(hadith.translation));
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
