import type { AppLanguage, TranslationKey } from '../../locales';

/** "05:15" on the phone's clock, 24-hour. */
export function clock(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** "через 1 ч 56 мин" / "через 12 мин". */
export function countdown(
  from: Date,
  to: Date,
  t: (key: TranslationKey, values?: Record<string, string | number>) => string,
): string {
  const minutes = Math.max(0, Math.ceil((to.getTime() - from.getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours > 0 && rest === 0) return t('prayer.inWholeHours', { h: hours });
  return hours > 0
    ? t('prayer.inHours', { h: hours, m: rest })
    : t('prayer.inMinutes', { m: rest });
}

/** A plain length of time, «1 ч 20 мин», for what is left of a prayer's time. */
export function duration(
  from: Date,
  to: Date,
  t: (key: TranslationKey, values?: Record<string, string | number>) => string,
): string {
  const minutes = Math.max(0, Math.ceil((to.getTime() - from.getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours > 0 && rest === 0) return t('dial.h', { h: hours });
  return hours > 0 ? t('dial.hm', { h: hours, m: rest }) : t('dial.m', { m: rest });
}

/** Phones do not know Kyrgyz month names and fall back to English, so they are written here. */
const KY_MONTHS = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];

/** "23-декабрь" / "23 декабря" / "December 23". */
export function dayLabel(now: Date, language: AppLanguage): string {
  if (language === 'ky') return `${now.getDate()}-${KY_MONTHS[now.getMonth()]}`;
  return now.toLocaleDateString(language, { day: 'numeric', month: 'long' });
}
