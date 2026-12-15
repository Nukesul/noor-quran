import { categoryForHour, type AdhkarCategoryId } from '../../constants/adhkar';
import type { PrayerState } from '../../services/prayer/prayerStore';
import { adhkarPeriod } from '../../services/prayer/prayerTimes';

/**
 * The adhkar for this moment: by the real prayer times when the city is
 * known (morning from Fajr, evening from Asr, sleep from Isha), otherwise by
 * the clock.
 */
export function adhkarNow(state: PrayerState | null, now: Date): AdhkarCategoryId {
  if (state?.place) return adhkarPeriod(state.place, now, state.settings);
  return categoryForHour(now.getHours());
}
