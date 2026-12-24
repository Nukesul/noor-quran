/**
 * Whether the phone's clock belongs to another part of the world than the
 * city: at noon there, it shows no midday. The times are printed by the
 * phone's clock, so the reader must be told — 02:35 for Dhuhr looks broken.
 *
 * The widest honest noon is Kashgar's 15:12; the earliest is about 11:00.
 */
export function foreignClock(noon: Date): boolean {
  const hour = noon.getHours() + noon.getMinutes() / 60;
  return hour < 10.75 || hour > 15.25;
}
