/**
 * Tanzil's transliteration writes the letter ʿayn as "AA" (alAAalameena).
 * Only on screen it becomes "ʿ"; the stored text stays exactly as published.
 */
export function displayTranslit(text: string): string {
  return text.replace(/AA/g, 'ʿ');
}
