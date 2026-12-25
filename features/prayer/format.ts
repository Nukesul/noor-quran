import type { AppLanguage, TranslationKey } from '../../locales';
import type { HijriDate } from '../../services/prayer/hijri';

/** "05:15" on the phone's clock, 24-hour. */
export function clock(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** A line of its own begins with a capital: «Через 1 ч 56 мин». */
export const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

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

const KY_DAYS = ['жекшемби', 'дүйшөмбү', 'шейшемби', 'шаршемби', 'бейшемби', 'жума', 'ишемби'];

/** "жума" / "пятница" / "Friday". */
export function weekday(date: Date, language: AppLanguage): string {
  if (language === 'ky') return KY_DAYS[date.getDay()];
  return date.toLocaleDateString(language, { weekday: 'long' });
}

/** "23-декабрь" / "23 декабря" / "December 23". */
export function dayLabel(now: Date, language: AppLanguage): string {
  if (language === 'ky') return `${now.getDate()}-${KY_MONTHS[now.getMonth()]}`;
  return now.toLocaleDateString(language, { day: 'numeric', month: 'long' });
}

const HIJRI_MONTHS: Record<AppLanguage, string> = {
  ru: 'мухаррама|сафара|раби аль-авваля|раби ас-сани|джумада аль-уля|джумада ас-сани|раджаба|шаабана|рамадана|шавваля|зуль-каада|зуль-хиджжа',
  ky: 'Мухаррам|Сафар|Рабиул-аввал|Рабиул-ахир|Жумадал-аввал|Жумадал-ахир|Ражаб|Шаабан|Рамазан|Шаввал|Зулкада|Зулхижжа',
  en: 'Muharram|Safar|Rabi al-Awwal|Rabi al-Thani|Jumada al-Ula|Jumada al-Akhirah|Rajab|Shaban|Ramadan|Shawwal|Dhul Qadah|Dhul Hijjah',
};

/** "16 раджаба" / "16-Ражаб" / "16 Rajab". */
export function hijriLabel({ day, month }: HijriDate, language: AppLanguage): string {
  const name = HIJRI_MONTHS[language].split('|')[month - 1];
  return language === 'ky' ? `${day}-${name}` : `${day} ${name}`;
}

/** "1 день", "3 дня", "45 дней". */
export function days(n: number, language: AppLanguage): string {
  if (language === 'ky') return `${n} күн`;
  if (language === 'en') return n === 1 ? '1 day' : `${n} days`;
  const ten = n % 100 > 10 && n % 100 < 20 ? 0 : n % 10;
  return `${n} ${ten === 1 ? 'день' : ten >= 2 && ten <= 4 ? 'дня' : 'дней'}`;
}
