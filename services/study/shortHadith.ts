import { hadithMatn } from '../hadith/hadithService';
import { SHORT_HADITH_WORDS, wordCount } from './shortHadithCount';

/** Short enough to learn: the saying itself, without the chain, within the word limit. */
export function isShortHadith(arabic: string | undefined): boolean {
  if (!arabic) return false;
  const words = wordCount(hadithMatn(arabic));
  return words > 0 && words <= SHORT_HADITH_WORDS;
}
