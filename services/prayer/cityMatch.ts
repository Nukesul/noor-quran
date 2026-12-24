/**
 * Finding a city in the bundled list by any of its names, however it is
 * spelled: Жалал-Абад and Джалал-Абад, Маэбаси and Маебаси, Ōsaka and Osaka.
 *
 * Pure and import-free (the list is given in), so tests can load it directly.
 */
type City = readonly [string, string, string, string, number, number, string?];

export function foldCity(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u0305\u0307-\u036f]/g, '')
    .toLowerCase()
    .replace(/дж/g, 'ж')
    .replace(/[эё]/g, 'е')
    .replace(/[ыйі]/g, 'и')
    .replace(/ө/g, 'о')
    .replace(/ү/g, 'у')
    .replace(/ң/g, 'н')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

const LIMIT = 6;

/** Places in the list: names that begin with what was typed; the whole name first. */
export function matchCities(query: string, cities: readonly City[]): City[] {
  const wanted = foldCity(query);
  // One Japanese character is already a word; one letter is not.
  if (wanted.length < (/[\u3040-\u9fff]/.test(wanted) ? 1 : 2)) return [];
  const found: { city: City; whole: boolean }[] = [];
  for (const city of cities) {
    const names = [city[1], city[2], city[3], ...(city[6]?.split(' ') ?? [])].map(foldCity);
    if (names.some((name) => name.startsWith(wanted))) {
      found.push({ city, whole: names.includes(wanted) });
    }
  }
  return found
    .sort((a, b) => Number(b.whole) - Number(a.whole))
    .slice(0, LIMIT)
    .map((item) => item.city);
}
