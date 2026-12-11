/**
 * Recall: the text is hidden and the next word is chosen from a few real words.
 * The app knows the order, so it judges without ever being wrong — and the
 * schedule follows the mistakes, not a "remember" button.
 */

/** Arabic letters only: the same word with other marks is the same word. */
function bare(word: string): string {
  return word.replace(/[ً-ٰٟۖ-ۭ࣓-ࣿ\s]/g, '').replace(/ٱ/g, 'ا');
}

/**
 * The right word and up to `count - 1` others from `pool` (words of the same
 * surah or text). Fewer options when there are not enough different words —
 * nothing is made up.
 */
export function pickOptions(
  correct: string,
  pool: readonly string[],
  count: number,
  random: () => number = Math.random,
): string[] {
  const seen = new Set([bare(correct)]);
  const others: string[] = [];
  for (const word of pool) {
    const key = bare(word);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    others.push(word);
  }
  // Shuffle the others, take what is needed, then shuffle the right one in.
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const options = [...others.slice(0, Math.max(0, count - 1)), correct];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

export interface RecallState {
  words: readonly string[];
  /** Index of the word being recalled; equals words.length when done. */
  position: number;
  mistakes: number;
  /** Misses at the current position. */
  missesHere: number;
  /** Positions whose word was shown after two misses. */
  revealed: number[];
  done: boolean;
}

/** Recall starts after `given` words shown as the cue. */
export function createRecall(words: readonly string[], given: number): RecallState {
  const position = Math.min(given, words.length);
  return {
    words,
    position,
    mistakes: 0,
    missesHere: 0,
    revealed: [],
    done: position >= words.length,
  };
}

export const MISSES_BEFORE_REVEAL = 2;

export function chooseWord(state: RecallState, word: string): RecallState {
  if (state.done) return state;
  const correct = state.words[state.position];
  if (bare(word) === bare(correct)) {
    const position = state.position + 1;
    return { ...state, position, missesHere: 0, done: position >= state.words.length };
  }
  const missesHere = state.missesHere + 1;
  const mistakes = state.mistakes + 1;
  if (missesHere < MISSES_BEFORE_REVEAL) return { ...state, mistakes, missesHere };
  const position = state.position + 1;
  return {
    ...state,
    position,
    mistakes,
    missesHere: 0,
    revealed: [...state.revealed, state.position],
    done: position >= state.words.length,
  };
}

/** No mistakes: the gap grows. One or two: it holds. Three or more: again today. */
export function ratingFromMistakes(mistakes: number): 'know' | 'unsure' | 'forgot' {
  if (mistakes === 0) return 'know';
  if (mistakes <= 2) return 'unsure';
  return 'forgot';
}
