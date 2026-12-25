/**
 * The two corrections applied to Quran text from AlQuran.cloud, live or
 * bundled. Kept in one place so the bundled text (data/quran) and the online
 * text are treated identically.
 */

/**
 * Strips a leading byte-order mark.
 *
 * The API returns a real U+FEFF at the start of 1:1 in `quran-uthmani` —
 * verified, not theoretical. It is an encoding artifact, not part of the
 * revealed text, and would otherwise sit in the string as an invisible
 * character. This is the ONLY transformation applied to Quran text: Tanzil's
 * terms permit verbatim copies only, so nothing else may be normalised,
 * re-spaced, or stripped.
 */
export function stripByteOrderMark(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * The Bismillah as this edition writes it — 38 characters.
 *
 * Compared only in NFC-normalised form, never raw. The API returns some
 * combining marks in non-canonical order (shadda before fatha, U+0651 U+064E),
 * while an editor writing the same glyphs will usually produce canonical order
 * (U+064E U+0651). The two are identical text and render identically, but a raw
 * `startsWith` between them fails — which it did, silently leaving the Bismillah
 * inside ayah 1.
 *
 * Normalising is safe for length here: Arabic diacritics have no precomposed
 * forms, so NFC only reorders marks and never changes character count. The
 * guard in `separateBismillah` enforces that assumption anyway.
 */
const BISMILLAH_UTHMANI_NFC = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'.normalize('NFC');

/** بِسْمِ · ٱللَّهِ · ٱلرَّحْمَٰنِ · ٱلرَّحِيمِ */
const BISMILLAH_WORD_COUNT = 4;

/**
 * Separates the Bismillah from the first ayah.
 *
 * This edition prepends the Bismillah to ayah 1 of every surah that opens with
 * one — verified for surahs 2, 112 and 114, and correctly absent for 1 and 9.
 * So the raw ayah 1 of Al-Ikhlas arrives as
 * "بِسْمِ ٱللَّهِ ... ٱلرَّحِيمِ قُلْ هُوَ ٱللَّهُ أَحَدٌ" rather than "قُلْ هُوَ ٱللَّهُ أَحَدٌ".
 *
 * Left alone this would be wrong twice over: the Bismillah would render both in
 * the header and inside ayah 1, and the Arabic would carry text its paired
 * translation does not (ru.kuliev returns ayah 1 without the Bismillah).
 * quran.com's independent `text_uthmani` confirms the correct boundary.
 *
 * No text is discarded — the Bismillah is still displayed, by the header. This
 * only restores the ayah boundary of the standard mushaf, which keeps us within
 * Tanzil's verbatim-copy terms.
 *
 * Deliberately conservative: if the prefix is not present exactly as expected,
 * the text is returned untouched. Rendering a Bismillah twice is a visible,
 * recoverable flaw; silently truncating an ayah is not.
 */
export function separateBismillah(text: string, expectsBismillahHeader: boolean): string {
  if (!expectsBismillahHeader) return text;

  // Locate the space that ends the Bismillah's fourth and final word, measured
  // on the ORIGINAL string. Comparing whole normalised strings and slicing by a
  // normalised index would be wrong: NFC composes hamza forms, so in surahs
  // like An-Naba (78) and Al-Kawthar (108) — "يَتَسَآءَلُونَ", "إِنَّآ" — the
  // normalised copy is shorter than the original and the indices no longer line
  // up. Finding the boundary first keeps every index in the original's own
  // coordinates.
  let spacesSeen = 0;
  let boundary = -1;

  for (let index = 0; index < text.length; index += 1) {
    if (text[index] !== ' ') continue;

    spacesSeen += 1;
    if (spacesSeen === BISMILLAH_WORD_COUNT) {
      boundary = index;
      break;
    }
  }

  if (boundary === -1) return text;

  // Normalise only for the equality test, never for what we return.
  if (text.slice(0, boundary).normalize('NFC') !== BISMILLAH_UTHMANI_NFC) return text;

  return text.slice(boundary + 1);
}

/** An ayah's own words, from the text as it is bundled. */
export function ayahText(raw: string, numberInSurah: number, opensWithBismillah: boolean): string {
  const text = stripByteOrderMark(raw);
  return numberInSurah === 1 ? separateBismillah(text, opensWithBismillah) : text;
}
