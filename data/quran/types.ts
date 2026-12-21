/**
 * One surah of bundled Quran text, exactly as the sources returned it.
 * Index i is ayah i + 1. `u` Tanzil Uthmani Arabic, `k` Kuliev (ru),
 * `h` Hakimov (ky), `f` Hakimov's footnotes ('' where there are none).
 */
export interface BundledSurahText {
  u: string[];
  k: string[];
  h: string[];
  f: string[];
}
