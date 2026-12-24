/**
 * When no ayah has every word of a question: the ayahs that have the most of
 * them. A rare word says more than a common one, and a story goes on from ayah
 * to ayah, so a word in the one before or after counts too, for less.
 *
 * Pure and import-free, so tests can load it directly.
 */
export interface Row {
  surah: number;
  /** Which words of the question this ayah has. */
  has: readonly boolean[];
  length: number;
}

/** How much of the question must be answered. */
const ENOUGH = 0.45;
const BESIDE = 0.4;
const LIMIT = 12;

/** Places in `rows`, the nearest first. */
export function nearest(rows: readonly Row[]): number[] {
  const count = rows[0]?.has.length ?? 0;
  const weights = Array.from({ length: count }, (_, i) => {
    const n = rows.reduce((sum, row) => sum + (row.has[i] ? 1 : 0), 0);
    return n === 0 ? 0 : Math.log(1 + rows.length / n);
  });
  const known = weights.reduce((sum, weight) => sum + weight, 0);
  if (known === 0) return [];
  const beside = (at: number, i: number) =>
    [rows[at - 1], rows[at + 1]].some((row) => row?.surah === rows[at].surah && row.has[i]);
  return rows
    .map((row, at) => ({
      at,
      length: row.length,
      share: row.has.some(Boolean)
        ? weights.reduce(
            (sum, weight, i) => sum + (row.has[i] ? weight : beside(at, i) ? weight * BESIDE : 0),
            0,
          ) / known
        : 0,
    }))
    .filter((item) => item.share >= ENOUGH)
    .sort((a, b) => b.share - a.share || a.length - b.length)
    .slice(0, LIMIT)
    .map((item) => item.at);
}

/**
 * A short word without its ending: "море" is also "морю", "Муса" also "Мусе".
 * Only for this loose search; a plain one would find too much.
 */
export function looser(value: string): string {
  return /^[а-я]{4,5}$/.test(value) ? value.replace(/[аеиоуыэюяйь]$/, '') : value;
}
