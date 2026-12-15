import * as Location from 'expo-location';
import { Platform } from 'react-native';

import type { Place } from './prayerTimes';

export type LocateResult = { place: Place } | { error: 'denied' | 'unavailable' };

function coordsName(latitude: number, longitude: number): string {
  return `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
}

/** The city for a point, when the phone can tell (not in the browser). */
async function cityName(latitude: number, longitude: number): Promise<string> {
  if (Platform.OS === 'web') return coordsName(latitude, longitude);
  try {
    const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
    return (
      address?.city || address?.subregion || address?.region || coordsName(latitude, longitude)
    );
  } catch {
    return coordsName(latitude, longitude);
  }
}

/**
 * Where the phone is, roughly — a kilometre is plenty for prayer times.
 * Used once on request; the point is saved and nothing tracks the person.
 */
export async function locate(): Promise<LocateResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return { error: 'denied' };
    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: 60 * 60 * 1000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    const { latitude, longitude } = position.coords;
    return { place: { latitude, longitude, name: await cityName(latitude, longitude) } };
  } catch {
    return { error: 'unavailable' };
  }
}

/** Searching a city by name works on the phone only (the system geocoder). */
export const citySearchSupported = Platform.OS !== 'web';

export async function findCity(query: string): Promise<Place | null> {
  if (!citySearchSupported || !query.trim()) return null;
  try {
    const [found] = await Location.geocodeAsync(query.trim());
    if (!found) return null;
    const name = await cityName(found.latitude, found.longitude);
    return { latitude: found.latitude, longitude: found.longitude, name: name || query.trim() };
  } catch {
    return null;
  }
}
