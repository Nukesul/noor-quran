import type { TranslationKey } from '../../locales';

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
  return hours > 0
    ? t('prayer.inHours', { h: hours, m: rest })
    : t('prayer.inMinutes', { m: rest });
}
