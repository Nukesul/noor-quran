/**
 * Finding example words for the course in the source text.
 *
 * Self-contained (type-only imports) so node:test can load it directly.
 */
import type { MarkId, RuleId } from './content';

export interface CourseAyah {
  surah: number;
  ayah: number;
  text: string;
  words: string[];
  timings: [number, number][] | null;
  spans: { rule: string; start: number; end: number }[];
}

export interface CourseData {
  basmala: { text: string; words: string[]; timings: [number, number][] | null };
  ayahs: CourseAyah[];
}

export interface WordRef {
  surah: number;
  ayah: number;
  /** Word index in the ayah. */
  index: number;
  word: string;
}

const MARK_CHARS: Record<MarkId, string> = {
  fatha: 'َ',
  kasra: 'ِ',
  damma: 'ُ',
  sukun: 'ْ',
  shadda: 'ّ',
  fathatan: 'ً',
  kasratan: 'ٍ',
  dammatan: 'ٌ',
  smallAlif: 'ٰ',
  maddah: 'ٓ',
};

/** Every way alif is written in the text, read as alif. */
const ALIF_FORMS = new Set(['ا', 'أ', 'إ', 'آ', 'ٱ']);

/** Asked for thousands of times in a lesson, which took a phone seconds: worked out once. */
const spelled = new Map<string, readonly string[]>();

/** The letters of a word, without marks; alif forms become ا. */
export function baseLetters(word: string): readonly string[] {
  const known = spelled.get(word);
  if (known) return known;
  const letters: string[] = [];
  for (const char of word) {
    if (/\p{M}/u.test(char) || !/\p{L}/u.test(char)) continue;
    letters.push(ALIF_FORMS.has(char) ? 'ا' : char);
  }
  spelled.set(word, letters);
  return letters;
}

function eachWord(data: CourseData): WordRef[] {
  return data.ayahs.flatMap((ayah) =>
    ayah.words.map((word, index) => ({ surah: ayah.surah, ayah: ayah.ayah, index, word })),
  );
}

/** Distinct words (by spelling) — the same word twice is no extra example. */
function distinct(refs: WordRef[]): WordRef[] {
  const seen = new Set<string>();
  return refs.filter((ref) => (seen.has(ref.word) ? false : (seen.add(ref.word), true)));
}

/** The different words of the course, gathered once. */
const gathered = new WeakMap<CourseData, readonly WordRef[]>();

function allWords(data: CourseData): readonly WordRef[] {
  let words = gathered.get(data);
  if (!words) {
    words = distinct(eachWord(data));
    gathered.set(data, words);
  }
  return words;
}

export function wordsWithLetter(
  data: CourseData,
  letter: string,
  options: { first?: boolean } = {},
): WordRef[] {
  return allWords(data).filter((ref) => {
    const letters = baseLetters(ref.word);
    return options.first ? letters[0] === letter : letters.includes(letter);
  });
}

export function wordsWithMark(data: CourseData, mark: MarkId): WordRef[] {
  const char = MARK_CHARS[mark];
  return allWords(data).filter((ref) => ref.word.includes(char));
}

/** Start and end (in the ayah text) of each word. */
export function wordRanges(words: readonly string[]): [number, number][] {
  const ranges: [number, number][] = [];
  let at = 0;
  for (const word of words) {
    ranges.push([at, at + word.length]);
    at += word.length + 1;
  }
  return ranges;
}

/** Words of an ayah that a span touches. */
export function wordsOfSpan(ayah: CourseAyah, span: { start: number; end: number }): number[] {
  return wordRanges(ayah.words)
    .map(([start, end], index) => (span.start < end && span.end > start ? index : -1))
    .filter((index) => index >= 0);
}

/**
 * The words that one place of a rule takes up, first and last, at the word
 * tapped: what is to be heard for it. An ayah may have the rule again far off,
 * and all that lies between is not the answer.
 */
export function placeAt(ayah: CourseAyah, rule: string, index: number): [number, number] {
  const words = ayah.spans
    .filter((span) => span.rule === rule)
    .map((span) => wordsOfSpan(ayah, span))
    .filter((touched) => touched.includes(index))
    .flat();
  return words.length > 0 ? [Math.min(...words), Math.max(...words)] : [index, index];
}

/** Words where a rule starts — the place to tap. */
export function wordsWithRule(data: CourseData, rule: RuleId): WordRef[] {
  const refs: WordRef[] = [];
  for (const ayah of data.ayahs) {
    for (const span of ayah.spans) {
      if (span.rule !== rule) continue;
      const index = wordsOfSpan(ayah, span)[0];
      if (index !== undefined)
        refs.push({ surah: ayah.surah, ayah: ayah.ayah, index, word: ayah.words[index] });
    }
  }
  return distinct(refs);
}

export function markChar(mark: MarkId): string {
  return MARK_CHARS[mark];
}

// ——— Exercises ———————————————————————————————————————————————————————

export type { Lesson } from './content';
import type { Lesson, Letter } from './content';

export interface Target {
  type: 'letter' | 'mark' | 'rule';
  id: string;
}

export type Exercise =
  /** A new letter, mark or rule: what it is, with examples to hear. Not scored. */
  | {
      kind: 'intro';
      key: string;
      target: Target;
      examples: WordRef[];
      ayah?: { surah: number; ayah: number };
    }
  /** A name is shown: tap its letter. */
  | { kind: 'letterName'; key: string; letter: string; options: string[]; answer: number }
  /** "Which word has X?" — one word does, the others do not. */
  | { kind: 'pickWord'; key: string; target: Target; options: WordRef[]; answer: number }
  /** A word sounds (not shown): which letter does it start with? */
  | { kind: 'hearFirstLetter'; key: string; word: WordRef; options: string[]; answer: number }
  /** A word sounds: which of the written words was it? */
  | { kind: 'hearPickWord'; key: string; word: WordRef; options: WordRef[]; answer: number }
  /** An ayah, words as buttons: tap a place where the rule is. Any touched word is right. */
  | {
      kind: 'spotRule';
      key: string;
      rule: RuleId;
      surah: number;
      ayah: number;
      options: WordRef[];
      answers: number[];
    }
  /** Read an ayah yourself, then hear the reciter. Not scored: the app cannot hear you. */
  | { kind: 'readThenHear'; key: string; surah: number; ayah: number; rules: RuleId[] };

export type Scored = Exclude<Exercise, { kind: 'intro' } | { kind: 'readThenHear' }>;

export function isScored(exercise: Exercise | undefined): exercise is Scored {
  return !!exercise && exercise.kind !== 'intro' && exercise.kind !== 'readThenHear';
}

export function rightAnswer(exercise: Scored, index: number): boolean {
  return exercise.kind === 'spotRule'
    ? exercise.answers.includes(index)
    : exercise.answer === index;
}

type Random = () => number;

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Signs a beginner does not hear: a longer length, a stop, the small letters. */
const UNHEARD = /[\u0653\u06D6-\u06DE\u06E2\u06E3\u06E5-\u06E8\u06EA-\u06ED]/g;
/** A first letter doubled only by the word before it. */
const DOUBLED_START = /^(\p{L}\p{M}*?)\u0651/u;

/** Words that sound alike to a beginner give the same string: بِهِۦ and بِهِۦٓ. */
export function soundOf(word: string): string {
  return word.replace(UNHEARD, '').replace(DOUBLED_START, '$1');
}

/** Of the words that sound alike, the first. */
function distinctBySound(refs: readonly WordRef[], heard: readonly string[] = []): WordRef[] {
  const seen = new Set(heard.map(soundOf));
  return refs.filter((ref) => {
    const sound = soundOf(ref.word);
    if (seen.has(sound)) return false;
    seen.add(sound);
    return true;
  });
}

/** Short words first, then a random few of them — beginners start with short words. */
function pickShort(refs: readonly WordRef[], count: number, random: Random): WordRef[] {
  const sorted = distinctBySound(refs).sort(
    (a, b) => baseLetters(a.word).length - baseLetters(b.word).length,
  );
  const pool = sorted.slice(0, Math.max(count * 4, 12));
  return shuffle(pool, random).slice(0, count);
}

/** The right option placed at a random index among the others. */
function withAnswer<T>(
  right: T,
  others: readonly T[],
  random: Random,
): { options: T[]; answer: number } {
  const options = shuffle([right, ...others], random);
  return { options, answer: options.indexOf(right) };
}

/** Words that do not have the target, to stand next to one that does. */
function wordsWithout(data: CourseData, has: (word: string) => boolean): WordRef[] {
  return allWords(data).filter((ref) => !has(ref.word));
}

function pickWordExercise(
  key: string,
  target: Target,
  right: WordRef,
  others: readonly WordRef[],
  random: Random,
): Exercise {
  const chosen = pickShort(
    others.filter((ref) => ref.word !== right.word),
    2,
    random,
  );
  return { kind: 'pickWord', key, target, ...withAnswer(right, chosen, random) };
}

function hearPickWordExercise(
  word: WordRef,
  pool: readonly WordRef[],
  random: Random,
): Exercise | null {
  // By ear alone, two words that sound the same cannot be told apart.
  const others = shuffle(distinctBySound(pool, [word.word]), random).slice(0, 2);
  if (others.length < 2) return null;
  return {
    kind: 'hearPickWord',
    key: `word:${word.word}`,
    word,
    ...withAnswer(word, others, random),
  };
}

/** Words starting with the letter as heard: not hamzat al-wasl, which is silent mid-ayah. */
function wordsStartingWith(data: CourseData, letter: string): WordRef[] {
  return wordsWithLetter(data, letter, { first: true }).filter((ref) => !ref.word.startsWith('ٱ'));
}

function letterExercises(
  letter: string,
  neighbours: readonly string[],
  data: CourseData,
  random: Random,
): { nameQ: Exercise; pick: Exercise; hear: Exercise | null } {
  const others = shuffle(
    neighbours.filter((char) => char !== letter),
    random,
  ).slice(0, 2);
  const nameQ: Exercise = {
    kind: 'letterName',
    key: `letter:${letter}`,
    letter,
    ...withAnswer(letter, others, random),
  };
  const right = pickShort(wordsWithLetter(data, letter), 1, random)[0];
  const pick = pickWordExercise(
    `letter:${letter}`,
    { type: 'letter', id: letter },
    right,
    wordsWithout(data, (word) => baseLetters(word).includes(letter)),
    random,
  );
  const starting = wordsStartingWith(data, letter);
  const heard = pickShort(starting, 1, random)[0];
  const hear: Exercise | null = heard
    ? {
        kind: 'hearFirstLetter',
        key: `letter:${letter}`,
        word: heard,
        ...withAnswer(letter, others, random),
      }
    : null;
  return { nameQ, pick, hear };
}

/** Ayahs short enough for a phone where a rule occurs, with the words it touches. */
function ayahsWithRule(data: CourseData, rule: RuleId): { ayah: CourseAyah; touched: number[] }[] {
  return data.ayahs
    .filter((ayah) => ayah.words.length <= 12)
    .map((ayah) => ({
      ayah,
      touched: [
        ...new Set(
          ayah.spans
            .filter((span) => span.rule === rule)
            .flatMap((span) => wordsOfSpan(ayah, span)),
        ),
      ].sort((a, b) => a - b),
    }))
    .filter(({ ayah, touched }) => touched.length > 0 && touched.length < ayah.words.length);
}

function refsOf(ayah: CourseAyah): WordRef[] {
  return ayah.words.map((word, index) => ({ surah: ayah.surah, ayah: ayah.ayah, index, word }));
}

/** As many as one lesson brings: what the end card promises to repeat is repeated. */
const WARM_UP = 5;

/** Where in the course a letter, a mark or a rule is first met; -1 when nowhere. */
function placeOf(key: string, lessons: readonly Lesson[]): number {
  return lessons.findIndex((lesson) => {
    if (lesson.kind === 'letters')
      return lesson.letters.some((letter) => key === `letter:${letter}`);
    if (lesson.kind === 'mark') return key === `mark:${lesson.mark}`;
    return lesson.kind === 'rule' && lesson.rules.some((rule) => key === `rule:${rule}`);
  });
}

/**
 * What a lesson begins with: things missed before, the newest last. Only what
 * the course has come to by then. Any lesson can be opened, and a rule tried far
 * ahead must not be asked of someone still learning the letters: it waits for
 * its time. Nor is anything asked that the lesson itself is about to show.
 */
export function toRepeat(
  weak: readonly string[],
  lesson: Lesson,
  lessons: readonly Lesson[],
): string[] {
  const here = lessons.findIndex((one) => one.id === lesson.id);
  return weak
    .filter((key) => {
      const at = placeOf(key, lessons);
      return at >= 0 && at < here;
    })
    .slice(-WARM_UP);
}

/** A question on each thing to repeat. */
function warmUp(
  repeat: readonly string[],
  data: CourseData,
  letters: readonly Letter[],
  random: Random,
): Exercise[] {
  const exercises: Exercise[] = [];
  for (const key of repeat) {
    const [type, id] = key.split(/:(.*)/s);
    if (type === 'letter') {
      // Options only among letters met by then, never ones still ahead.
      const order = letters.map((l) => l.char);
      const known = order.slice(0, Math.max(order.indexOf(id) + 1, 4));
      const { hear, pick } = letterExercises(id, known, data, random);
      exercises.push(hear ?? pick);
    } else if (type === 'mark') {
      const right = pickShort(wordsWithMark(data, id as MarkId), 1, random)[0];
      if (right) {
        exercises.push(
          pickWordExercise(
            key,
            { type: 'mark', id },
            right,
            wordsWithout(data, (w) => w.includes(markChar(id as MarkId))),
            random,
          ),
        );
      }
    } else if (type === 'rule') {
      const found = shuffle(ayahsWithRule(data, id as RuleId), random)[0];
      if (found) {
        exercises.push({
          kind: 'spotRule',
          key,
          rule: id as RuleId,
          surah: found.ayah.surah,
          ayah: found.ayah.ayah,
          options: refsOf(found.ayah),
          answers: found.touched,
        });
      }
    }
  }
  return exercises;
}

/**
 * The exercises of one lesson. `repeat` are keys missed before (letter:ب,
 * mark:sukun, rule:ikhfa), as `toRepeat` gives them: they come first, as a
 * warm-up. `letters` is the alphabet in course order.
 */
export function buildLesson(
  lesson: Lesson,
  data: CourseData,
  random: Random,
  repeat: readonly string[],
  letters: readonly Letter[],
): Exercise[] {
  const exercises: Exercise[] = warmUp(repeat, data, letters, random);

  if (lesson.kind === 'letters') {
    const order = letters.map((letter) => letter.char);
    const upTo = Math.max(...lesson.letters.map((char) => order.indexOf(char)));
    // Options come from this lesson's letters and those learned before.
    const known = order.slice(0, upTo + 1);
    const review: Exercise[] = [];
    for (const letter of lesson.letters) {
      const examples = pickShort(wordsStartingWith(data, letter), 2, random);
      const more = pickShort(
        distinctBySound(
          wordsWithLetter(data, letter),
          examples.map((ref) => ref.word),
        ),
        3 - examples.length,
        random,
      );
      exercises.push({
        kind: 'intro',
        key: `letter:${letter}`,
        target: { type: 'letter', id: letter },
        examples: [...examples, ...more],
      });
      const { nameQ, pick, hear } = letterExercises(letter, known, data, random);
      exercises.push(nameQ, pick);
      if (hear) review.push(hear);
    }
    exercises.push(...shuffle(review, random));
    return exercises;
  }

  if (lesson.kind === 'mark') {
    const key = `mark:${lesson.mark}`;
    const target: Target = { type: 'mark', id: lesson.mark };
    const withMark = wordsWithMark(data, lesson.mark);
    const without = wordsWithout(data, (word) => word.includes(markChar(lesson.mark)));
    const chosen = pickShort(withMark, 8, random);
    exercises.push({ kind: 'intro', key, target, examples: chosen.slice(0, 3) });
    for (const right of chosen.slice(0, 4))
      exercises.push(pickWordExercise(key, target, right, without, random));
    for (const word of chosen.slice(4, 8)) {
      const exercise = hearPickWordExercise(
        word,
        withMark.filter((ref) => ref.word.length <= word.word.length + 4),
        random,
      );
      if (exercise) exercises.push(exercise);
    }
    return exercises;
  }

  if (lesson.kind === 'rule') {
    for (const rule of lesson.rules) {
      const key = `rule:${rule}`;
      const found = shuffle(ayahsWithRule(data, rule), random);
      const shown = found[0];
      exercises.push({
        kind: 'intro',
        key,
        target: { type: 'rule', id: rule },
        examples: shown ? shown.touched.map((index) => refsOf(shown.ayah)[index]) : [],
        ayah: shown ? { surah: shown.ayah.surah, ayah: shown.ayah.ayah } : undefined,
      });
      if (shown)
        exercises.push({
          kind: 'readThenHear',
          key,
          surah: shown.ayah.surah,
          ayah: shown.ayah.ayah,
          rules: [rule],
        });
      for (const { ayah, touched } of found.slice(1, 5)) {
        exercises.push({
          kind: 'spotRule',
          key,
          rule,
          surah: ayah.surah,
          ayah: ayah.ayah,
          options: refsOf(ayah),
          answers: touched,
        });
      }
      let heard = 0;
      for (const { ayah, touched } of found.slice(1)) {
        if (heard === 3) break;
        const refs = refsOf(ayah);
        const exercise = hearPickWordExercise(refs[touched[0]], refs, random);
        if (exercise) {
          exercises.push(exercise);
          heard++;
        }
      }
    }
    return exercises;
  }

  // Reading: each ayah read, then words recognised by ear.
  const ayahs = data.ayahs.filter(
    (a) => a.surah === lesson.surah && a.ayah >= lesson.from && a.ayah <= lesson.to,
  );
  for (const ayah of ayahs) {
    exercises.push({
      kind: 'readThenHear',
      key: `ayah:${ayah.surah}:${ayah.ayah}`,
      surah: ayah.surah,
      ayah: ayah.ayah,
      rules: [],
    });
  }
  const pool = distinct(ayahs.flatMap(refsOf));
  for (const word of shuffle(pool, random).slice(0, 8)) {
    const exercise = hearPickWordExercise(word, pool, random);
    if (exercise) exercises.push(exercise);
  }
  return exercises;
}

// ——— A lesson in progress ———————————————————————————————————————————

export interface Run {
  queue: Exercise[];
  position: number;
  wrong: string[];
  right: string[];
}

export function createRun(exercises: Exercise[]): Run {
  return { queue: exercises, position: 0, wrong: [], right: [] };
}

/** Moves on. A missed exercise comes back once, at the end. */
export function answerExercise(run: Run, correct: boolean): Run {
  const exercise = run.queue[run.position];
  if (!exercise) return run;
  if (!isScored(exercise)) return { ...run, position: run.position + 1 };
  if (correct) return { ...run, position: run.position + 1, right: [...run.right, exercise.key] };
  const seenTwice = run.queue.indexOf(exercise) !== run.queue.lastIndexOf(exercise);
  return {
    ...run,
    position: run.position + 1,
    wrong: [...run.wrong, exercise.key],
    queue: seenTwice ? run.queue : [...run.queue, exercise],
  };
}

/** Too many slips to build on: a third of the answers or more. */
export function worthRepeating(run: Run): boolean {
  const answers = run.wrong.length + run.right.length;
  return answers > 0 && run.wrong.length / answers >= 1 / 3;
}

export function runFinished(run: Run): boolean {
  return run.position >= run.queue.length;
}

// ——— Progress across lessons ——————————————————————————————————————————

export interface Progress {
  done: string[];
  /** Keys missed and not yet answered right since, newest last. */
  weak: string[];
}

const WEAK_LIMIT = 6;

export function finishLesson(
  progress: Progress,
  id: string,
  result: { wrong: string[]; right: string[] },
): Progress {
  const done = progress.done.includes(id) ? progress.done : [...progress.done, id];
  const stillWeak = progress.weak.filter(
    (key) => !result.right.includes(key) || result.wrong.includes(key),
  );
  const weak = [
    ...new Set([...stillWeak.filter((key) => !result.wrong.includes(key)), ...result.wrong]),
  ].slice(-WEAK_LIMIT);
  return { done, weak };
}

export function nextLesson<T extends { id: string }>(
  progress: Progress,
  lessons: readonly T[],
): T | null {
  return lessons.find((lesson) => !progress.done.includes(lesson.id)) ?? null;
}

// ——— Highlighting inside a word ————————————————————————————————————————

/** Letter clusters of a word: a letter and the marks after it. [start, end) in the string. */
function clusters(word: string): [number, number][] {
  const result: [number, number][] = [];
  for (let i = 0; i < word.length; i++) {
    if (/\p{M}/u.test(word[i]) && result.length > 0) result[result.length - 1][1] = i + 1;
    else result.push([i, i + 1]);
  }
  return result;
}

/** Where a letter or mark is in a word, to colour it. */
export function highlight(word: string, target: Target): [number, number][] {
  return clusters(word).filter(([start, end]) => {
    const letter = word[start];
    if (target.type === 'letter') {
      return (ALIF_FORMS.has(letter) ? 'ا' : letter) === target.id;
    }
    if (target.type === 'mark')
      return word.slice(start + 1, end).includes(markChar(target.id as MarkId));
    return false;
  });
}
