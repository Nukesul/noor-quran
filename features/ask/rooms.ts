import { Linking } from 'react-native';

import type { AppLanguage, TranslationKey } from '../../locales';
import type { Room } from '../../services/ask/facts';
import type { FeatherName } from './pieces';

/** The places that are screens of the app. */
export type Inside = Exclude<Room, 'map'>;

/** What a place in the app is called on the button that leads to it. */
const NAMES: Partial<Record<Room, TranslationKey>> = {
  prayerGuide: 'guide.title',
  settings: 'settings.title',
  bookmarks: 'bookmarks.title',
  hadith: 'hadith.title',
  search: 'home.tile.searchTitle',
  course: 'learn.letters',
  hifz: 'learn.surahs',
  learn: 'tabs.learn',
  quran: 'tabs.quran',
  tasbih: 'dhikr.tasbih',
  'adhkar.morning': 'adhkar.cat.morning',
  'adhkar.evening': 'adhkar.cat.evening',
  'adhkar.sleep': 'adhkar.cat.sleep',
  'adhkar.waking': 'adhkar.cat.waking',
  'adhkar.prayer': 'adhkar.cat.prayer',
  'adhkar.day': 'adhkar.cat.day',
};

/** Buttons that say more than a name. */
const WHOLE: Partial<Record<Room, TranslationKey>> = {
  qibla: 'ask.openQibla',
  halal: 'ask.openHalal',
  prayerSetup: 'ask.pickCity',
  map: 'ask.openMap',
};

const ICONS: Partial<Record<Room, FeatherName>> = {
  qibla: 'navigation',
  map: 'map-pin',
  prayerSetup: 'map-pin',
  settings: 'settings',
  bookmarks: 'bookmark',
  search: 'search',
};

export function roomButton(
  room: Room,
  t: (key: TranslationKey, values?: Record<string, string | number>) => string,
): { title: string; icon: FeatherName } {
  const whole = WHOLE[room];
  const name = NAMES[room];
  return {
    title: whole ? t(whole) : t('ask.openRoom', { name: name ? t(name) : '' }),
    icon: ICONS[room] ?? 'book-open',
  };
}

/** The phone's own map, asked for mosques nearby; without one, the map on the web. */
export function openMosques(language: AppLanguage): void {
  const word = encodeURIComponent(language === 'en' ? 'mosque' : 'мечеть');
  Linking.openURL(`geo:0,0?q=${word}`)
    .catch(() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${word}`))
    .catch(() => undefined);
}
