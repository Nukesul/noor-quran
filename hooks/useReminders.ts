import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useTranslation, type TranslationKey } from '../locales';
import {
  applyReminders,
  remindersSupported,
  requestReminderPermission,
  type ReminderTexts,
} from '../services/reminders/notifications';
import {
  clampMinutes,
  DEFAULT_REMINDERS,
  loadReminderSettings,
  saveReminderSettings,
  type Reminder,
  type ReminderId,
  type ReminderSettings,
} from '../services/reminders/reminderSettings';

/** Reminder texts in the interface language, so a notification reads like the app. */
export function useReminderTexts(): ReminderTexts {
  const { t, language } = useTranslation();
  return useMemo(
    () => ({
      channel: t('reminders.title'),
      title: (id) =>
        id === 'morning'
          ? t('notify.morningTitle')
          : id === 'evening'
            ? t('notify.eveningTitle')
            : id === 'hifz'
              ? t('notify.hifzTitle')
              : t('notify.hadithTitle'),
      body: (id) =>
        id === 'morning'
          ? t('notify.morningBody')
          : id === 'evening'
            ? t('notify.eveningBody')
            : t('notify.hifzBody'),
      hadithFallback: t('notify.hadithFallback'),
      language: language === 'en' ? 'eng' : 'rus',
      prayerTitle: (name, time) =>
        t('prayer.notifyTitle', { name: t(`prayer.${name}` as const), time }),
      prayerChannel: t('prayer.channel'),
      timesChannel: t('prayer.timesChannel'),
      timesTitle: (place) =>
        place ? t('prayer.timesTitlePlace', { place }) : t('prayer.timesTitle'),
      dayTimeName: (name) => t(`prayer.${name}` as const),
      prayerBody: (tasks) =>
        tasks.length === 0
          ? t('prayer.notifyBody')
          : t('prayer.notifyBodyWith', {
              tasks: tasks
                .map((task) => t(`day.task.${task}` as TranslationKey).toLowerCase())
                .join(' · '),
            }),
    }),
    [t, language],
  );
}

/**
 * Re-schedules once at launch. The hadith reminders are a week of dated
 * notifications; opening the app tops them up with the coming days.
 */
export function useReminderRefresh(): void {
  const texts = useReminderTexts();
  const done = useRef(false);
  useEffect(() => {
    if (!remindersSupported || done.current) return;
    done.current = true;
    void loadReminderSettings().then((settings) => applyReminders(settings, texts));
  }, [texts]);
}

export interface UseRemindersResult {
  supported: boolean;
  settings: ReminderSettings;
  /** The system refused notifications; turning one on cannot work until it is allowed. */
  denied: boolean;
  setReminder: (id: ReminderId, patch: Partial<Reminder>) => void;
}

/** Reminder settings for the Settings screen. Every change is saved and re-scheduled. */
export function useReminders(): UseRemindersResult {
  const texts = useReminderTexts();
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDERS);
  const [denied, setDenied] = useState(false);
  const latest = useRef(settings);

  useEffect(() => {
    let alive = true;
    void loadReminderSettings().then((loaded) => {
      if (!alive) return;
      latest.current = loaded;
      setSettings(loaded);
    });
    return () => {
      alive = false;
    };
  }, []);

  const commit = useCallback(
    (next: ReminderSettings) => {
      latest.current = next;
      setSettings(next);
      void saveReminderSettings(next);
      void applyReminders(next, texts);
    },
    [texts],
  );

  const setReminder = useCallback(
    (id: ReminderId, patch: Partial<Reminder>) => {
      const current = latest.current;
      const entry = { ...current[id], ...patch };
      if (patch.minutes !== undefined) entry.minutes = clampMinutes(patch.minutes);
      const next = { ...current, [id]: entry };

      if (patch.enabled && !current[id].enabled) {
        void requestReminderPermission(texts.channel).then((granted) => {
          setDenied(!granted);
          if (granted) commit(next);
        });
        return;
      }
      commit(next);
    },
    [commit, texts.channel],
  );

  return { supported: remindersSupported, settings, denied, setReminder };
}

/** Re-schedules everything after a prayer setting changed (a bell, the city, the method). */
export function useRescheduleReminders(): () => void {
  const texts = useReminderTexts();
  return useCallback(() => {
    if (!remindersSupported) return;
    void loadReminderSettings().then((settings) => applyReminders(settings, texts));
  }, [texts]);
}

/** Asks for notifications when a prayer bell is first turned on. */
export async function askNotificationPermission(channel: string): Promise<boolean> {
  return remindersSupported ? requestReminderPermission(channel) : false;
}
