/** Choices for how many never-learned ayahs one session adds after the reviews. */
export const NEW_PER_SESSION_OPTIONS = [3, 5, 10] as const;
export const DEFAULT_NEW_PER_SESSION = NEW_PER_SESSION_OPTIONS[0];

/** Canonical ayah id, e.g. "113:1". */
export function verseId(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`;
}
