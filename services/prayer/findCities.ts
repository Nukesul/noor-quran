import { CITIES, COUNTRIES } from '../../constants/cities';
import type { AppLanguage } from '../../locales/types';
import { matchCities } from './cityMatch';
import type { Place } from './prayerTimes';

export interface CityChoice {
  place: Place;
  /** Region and country, to tell two cities of one name apart. */
  where: string;
}

const NAME = { en: 1, ru: 2, ky: 3 } as const;
const COUNTRY = { en: 0, ru: 1, ky: 2 } as const;

/** From the bundled list: at once, offline. */
export function knownCities(query: string, language: AppLanguage): CityChoice[] {
  return matchCities(query, CITIES).map((city) => ({
    place: { name: city[NAME[language]], latitude: city[4], longitude: city[5] },
    where: COUNTRIES[city[0]]?.[COUNTRY[language]] ?? '',
  }));
}

const TIMEOUT_MS = 10_000;

interface Raw {
  name?: string;
  latitude?: number;
  longitude?: number;
  admin1?: string;
  country?: string;
  feature_code?: string;
}

/**
 * Any other city, from Open-Meteo's open search over GeoNames. Only what was
 * typed is sent. The phone's own search is not used: it refuses to work
 * without the location permission, and this field is for those who said no.
 * Null: no answer.
 */
export async function searchCities(
  query: string,
  language: AppLanguage,
): Promise<CityChoice[] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?count=10&language=${language}&name=${encodeURIComponent(query.trim())}`,
      { signal: controller.signal },
    );
    if (!response.ok) return null;
    const { results = [] } = (await response.json()) as { results?: Raw[] };
    return results.flatMap(({ name, latitude, longitude, admin1, country, feature_code }) =>
      name &&
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      feature_code?.startsWith('PPL')
        ? [
            {
              place: { name, latitude, longitude },
              where: [admin1 === name ? undefined : admin1, country].filter(Boolean).join(', '),
            },
          ]
        : [],
    );
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
