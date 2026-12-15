/**
 * Prayer times, worked out on the phone (adhan-js, MIT) — no network, and the
 * location never leaves the device.
 *
 * Self-contained apart from the adhan package, so node:test can load it.
 */
import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from 'adhan';

export interface Place {
  latitude: number;
  longitude: number;
  /** City name as found by the phone, or typed by the user. */
  name: string;
}

export const METHODS = [
  'MuslimWorldLeague',
  'MoonsightingCommittee',
  'Turkey',
  'Karachi',
  'Egyptian',
  'UmmAlQura',
  'Dubai',
  'NorthAmerica',
] as const;
export type MethodId = (typeof METHODS)[number];

export interface PrayerSettings {
  method: MethodId;
  /** Hanafi Asr is when a shadow is twice an object's length; standard, once. */
  asr: 'hanafi' | 'standard';
}

/** Muslim World League with Hanafi Asr: the same as 1Muslim gives in Maebashi. */
export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  method: 'MuslimWorldLeague',
  asr: 'hanafi',
};

export const DAY_TIMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type DayTime = (typeof DAY_TIMES)[number];
export type PrayerName = Exclude<DayTime, 'sunrise'>;
export const PRAYERS: readonly PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function compute(place: Place, date: Date, settings: PrayerSettings): PrayerTimes {
  const coordinates = new Coordinates(place.latitude, place.longitude);
  const params = CalculationMethod[settings.method]();
  params.madhab = settings.asr === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.recommended(coordinates);
  return new PrayerTimes(coordinates, date, params);
}

/** The six times of the day `date` falls on (in the phone's calendar). */
export function dayTimes(
  place: Place,
  date: Date,
  settings: PrayerSettings,
): Record<DayTime, Date> {
  const times = compute(place, date, settings);
  return {
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
  };
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** The next of the five prayers after `now` (sunrise is not a prayer). */
export function nextPrayer(
  place: Place,
  now: Date,
  settings: PrayerSettings,
): { name: PrayerName; at: Date } {
  for (const day of [now, addDays(now, 1)]) {
    const times = dayTimes(place, day, settings);
    for (const name of PRAYERS) {
      if (times[name].getTime() > now.getTime()) return { name, at: times[name] };
    }
  }
  // Unreachable: tomorrow always has a Fajr after now.
  return { name: 'fajr', at: dayTimes(place, addDays(now, 1), settings).fajr };
}

/** The current prayer: the last one whose time has come. */
export function currentPrayer(place: Place, now: Date, settings: PrayerSettings): PrayerName {
  const times = dayTimes(place, now, settings);
  let current: PrayerName = 'isha';
  for (const name of PRAYERS) if (times[name].getTime() <= now.getTime()) current = name;
  return current;
}

export type AdhkarPeriod = 'morning' | 'evening' | 'sleep' | 'day';

/** Which adhkar fit now: morning from Fajr to Dhuhr, evening from Asr to Isha, sleep from Isha to Fajr. */
export function adhkarPeriod(place: Place, now: Date, settings: PrayerSettings): AdhkarPeriod {
  const times = dayTimes(place, now, settings);
  const t = now.getTime();
  if (t < times.fajr.getTime() || t >= times.isha.getTime()) return 'sleep';
  if (t < times.dhuhr.getTime()) return 'morning';
  if (t >= times.asr.getTime()) return 'evening';
  return 'day';
}
