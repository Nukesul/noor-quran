/**
 * The progress map with one ayah put back as it was before a rating:
 * its earlier entry, or no entry at all if that rating was its first.
 */
export function restoreEntry<T>(
  map: Record<string, T>,
  id: string,
  previous: T | undefined,
): Record<string, T> {
  const next = { ...map };
  if (previous === undefined) delete next[id];
  else next[id] = previous;
  return next;
}
