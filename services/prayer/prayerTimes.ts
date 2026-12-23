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

export interface DayMoment {
  /** The prayer the screen speaks of: the one whose time it is, else the one that comes next. */
  prayer: PrayerName;
  /** Is it this prayer's time right now? */
  isNow: boolean;
  /** The stretch we are in: this prayer's time, or the wait for the next one. */
  from: Date;
  to: Date;
  /** The prayer after it (the same one when we are only waiting for it). */
  next: { name: PrayerName; at: Date };
}

/** Now and what follows, said once for every screen, so the big name and the lit row never disagree. */
export function dayMoment(place: Place, now: Date, settings: PrayerSettings): DayMoment {
  const status = momentStatus(place, now, settings);
  const next = nextPrayer(place, now, settings);
  // The last of the day's times that has come (before Fajr: last night's Isha).
  let from = dayTimes(place, addDays(now, -1), settings).isha;
  const today = dayTimes(place, now, settings);
  for (const name of DAY_TIMES) if (today[name].getTime() <= now.getTime()) from = today[name];
  return status.kind === 'prayer'
    ? { prayer: status.prayer, isNow: true, from, to: status.endsAt, next }
    : { prayer: next.name, isNow: false, from, to: next.at, next };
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

// ——— When each prayer's time ends, and when not to pray ————————————————

/**
 * Minutes of the three times prayer is forbidden (Sahih Muslim 1929): from
 * sunrise until the sun has risen, at the zenith until it declines, and as it
 * sets. The hadith names the moments, not minutes; these are the common
 * estimates and are shown as approximate.
 */
export const FORBIDDEN_MINUTES = { sunrise: 20, zenith: 10, sunset: 20 } as const;
export type ForbiddenKind = keyof typeof FORBIDDEN_MINUTES;

export interface Span {
  start: Date;
  end: Date;
}

const minutes = (date: Date, delta: number) => new Date(date.getTime() + delta * 60_000);

/** Each prayer's time: from its start until the next one (Fajr until sunrise, Isha until tomorrow's Fajr). */
export function prayerWindows(
  place: Place,
  now: Date,
  settings: PrayerSettings,
): Record<PrayerName, Span> {
  const today = dayTimes(place, now, settings);
  const tomorrow = dayTimes(place, addDays(now, 1), settings);
  return {
    fajr: { start: today.fajr, end: today.sunrise },
    dhuhr: { start: today.dhuhr, end: today.asr },
    asr: { start: today.asr, end: today.maghrib },
    maghrib: { start: today.maghrib, end: today.isha },
    isha: { start: today.isha, end: tomorrow.fajr },
  };
}

export function forbiddenWindows(
  place: Place,
  now: Date,
  settings: PrayerSettings,
): (Span & { kind: ForbiddenKind })[] {
  const times = dayTimes(place, now, settings);
  return [
    {
      kind: 'sunrise',
      start: times.sunrise,
      end: minutes(times.sunrise, FORBIDDEN_MINUTES.sunrise),
    },
    { kind: 'zenith', start: minutes(times.dhuhr, -FORBIDDEN_MINUTES.zenith), end: times.dhuhr },
    {
      kind: 'sunset',
      start: minutes(times.maghrib, -FORBIDDEN_MINUTES.sunset),
      end: times.maghrib,
    },
  ];
}

export type MomentStatus =
  | { kind: 'forbidden'; window: ForbiddenKind; endsAt: Date }
  | { kind: 'prayer'; prayer: PrayerName; endsAt: Date }
  | { kind: 'between'; next: { name: PrayerName; at: Date } };

/** What this moment is: a forbidden time, the time of a prayer (and when it ends), or in between. */
export function momentStatus(place: Place, now: Date, settings: PrayerSettings): MomentStatus {
  const t = now.getTime();
  for (const window of forbiddenWindows(place, now, settings)) {
    if (t >= window.start.getTime() && t < window.end.getTime()) {
      return { kind: 'forbidden', window: window.kind, endsAt: window.end };
    }
  }
  // Before today's Fajr it is still last night's Isha.
  const today = dayTimes(place, now, settings);
  if (t < today.fajr.getTime()) return { kind: 'prayer', prayer: 'isha', endsAt: today.fajr };
  const windows = prayerWindows(place, now, settings);
  for (const name of PRAYERS) {
    const span = windows[name];
    if (t >= span.start.getTime() && t < span.end.getTime())
      return { kind: 'prayer', prayer: name, endsAt: span.end };
  }
  return { kind: 'between', next: nextPrayer(place, now, settings) };
}
