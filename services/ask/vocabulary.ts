/**
 * The words the app itself is asked in: of its own answers, of the subjects and
 * the topics. When a question is not understood, a word nobody knows may be a
 * slip of one of these — "намас", "закет" — and questions that share words with
 * it may be the ones that were meant.
 */
import { isRight, slips } from '../search/typos';
import { AROUND, FACTS, type Fact } from './facts';
import { fold } from './fold';
import { SUBJECTS } from './subjects';

/** The words everyone asks in: even a short one, misspelt, is put right by these. */
const CORE =
  'намаз*|молитв*|молить*|омовени*|даарат*|фаджр*|зухр*|магриб*|багымдат*|бешим*|куптан*|азан*|кибл*|кыбла*|кыбыла*|ракат*|ракаат*|рекет*|рамадан*|рамазан*|' +
  'закят*|зекет*|садака*|хадж*|ажылык*|орозо*|халял*|халал*|харам*|терпени*|прощени*|покаяни*|сабыр*|тообо*|родител*|' +
  'ислам*|шайтан*|куран*|коран*|аллах*|пророк*|пайгамбар*|хадис*|шахад*|шаадат*|фатиха*|джинн*|ангел*|периште*|никах*|бейиш*|тозок*|курбан*|курман*|джаназ*|жаназа*|таравих*|тахаджуд*|хиджаб*|хижаб*|жоолук*|' +
  'prayer*|ramadan*|halal*|haram*';

interface Known {
  whole: Set<string>;
  /** Beginnings: any ending may follow. */
  starts: string[];
  /** The beginnings of the words above. */
  core: string[];
  /** Every word of the app's own questions. */
  said: Set<string>;
}

let known: Known | null = null;

function vocabulary(): Known {
  if (known) return known;
  const whole = new Set<string>();
  const starts = new Set<string>();
  const learn = (said: string) => {
    for (const raw of said.split(/[|\s]+/)) {
      const word = fold(raw);
      if (word.length < 4) continue;
      if (raw.endsWith('*')) starts.add(word);
      else whole.add(word);
    }
  };
  for (const { asked, not, whole: only } of FACTS)
    [asked, not, only].flat().forEach((said) => said && learn(said));
  for (const { asked } of SUBJECTS) if (asked) learn(asked);
  const core = CORE.split('|').map((word) => fold(word));
  const said = new Set(FACTS.flatMap(({ q }) => q).flatMap((line) => fold(line).split(/\s+/)));
  known = { whole, starts: [...core, ...starts], core, said };
  return known;
}

/** One of the words the app's own answers are asked with. */
export function isOwn(raw: string): boolean {
  const { whole, starts } = vocabulary();
  const word = fold(raw);
  return whole.has(word) || starts.some((start) => word.startsWith(start));
}

/** The Kyrgyz question mark in letters: "бузулабы", "арамбы". */
const ASKING = /[бп][ыиуү]$/;
/** Shorter words have too many neighbours to guess between; under LONG only the core ones are tried. */
const SHORTEST = 5;
const LONG = 7;
/**
 * How many letters may follow a beginning that was mended. More than an ending
 * is another word: "последователь" is not a slip of "пост" and what follows.
 */
const ENDING = 3;
const CORE_ENDING = 6;
/** First letters taken one for another: "амовение", "арозо". Any other makes another word. */
const FIRST = new Set(['ао', 'оа', 'еи', 'ие']);
/** Too short, or too far from the right spelling, to be guessed by their letters, and yet typed often. */
const TYPED: Record<string, string> = {
  алах: 'аллах',
  аллх: 'аллах',
  джиназа: 'джаназа',
  заакат: 'закят',
  заакят: 'закят',
  каран: 'коран',
  намз: 'намаз',
  намс: 'намаз',
  нмаз: 'намаз',
  садоко: 'садака',
  садако: 'садака',
};

/**
 * The question with the words nobody knows put right by the app's own ones.
 * `isKnown` says whether the books have a word; only the others are touched.
 */
export function respell(question: string, isKnown: (word: string) => boolean): string {
  const { whole, starts, core, said } = vocabulary();
  return question
    .split(/\s+/)
    .map((raw) => {
      const word = fold(raw);
      if (word in TYPED) return TYPED[word];
      if (word.length < SHORTEST || word.includes(' ') || AROUND.has(word)) return raw;
      if (isOwn(word) || isRight(word)) return raw;
      if (isKnown(word) || isKnown(word.replace(ASKING, ''))) return raw;
      let best = '';
      for (const other of word.length >= LONG ? whole : []) {
        if (other[0] === word[0] && other.length >= SHORTEST && slips(word, other, 1) === 1) {
          best = other;
          break;
        }
      }
      if (best) return best;
      // The start of a word mended, its own ending kept: "намасты" is "намазты".
      // Of several the one that leaves the least over: "хадиз" is "хадис", not "хадж" and "из".
      let left = word.length;
      for (const start of word.length >= LONG ? starts : core) {
        const isCore = core.includes(start);
        if (start.length < (isCore ? SHORTEST - 1 : SHORTEST)) continue;
        if (start[0] !== word[0] && !(isCore && FIRST.has(start[0] + word[0]))) continue;
        if (word.length - start.length > (isCore ? CORE_ENDING : ENDING)) continue;
        for (const size of [start.length + 1, start.length, start.length - 1]) {
          const rest = word.length - size;
          if (rest < 0 || rest >= left || slips(word.slice(0, size), start, 1) !== 1) continue;
          // A letter missed or added inside it, not at its end: "джинсы" is not "джинн" with one missed.
          if (size !== start.length && word[size - 1] !== start.at(-1)) continue;
          const mended = start + word.slice(size);
          // Not "большой" into "больншой": it must be a word there is.
          if (!isCore && !said.has(mended) && !isKnown(mended)) continue;
          best = mended;
          left = rest;
        }
      }
      return best || raw;
    })
    .join(' ');
}

let answers: { fact: Fact; words: string }[] | null = null;

/** What is asked of anything: two questions are not alike because both say "may I wear". */
const DOING = new Set(
  fold(
    'можно нельзя ходить носить делать сделать держать иметь взять болобу болом болсо болсом алса алсам алган кылса кылсам берсе берсем эмне кантип',
  ).split(' '),
);
/** About where its ending begins. A short word that ends in no vowel has none: "карыз" is not "карындаш". */
const rootOf = (word: string) =>
  word.length === 5 && !/[аеёиоуыэюяөүaeiou]$/.test(word)
    ? word
    : word.slice(0, Math.max(4, Math.ceil(word.length * 0.7)));
/** The share of what was asked that another question must speak of, to be offered in its place. */
const ENOUGH = 0.45;

/** Questions that share the most telling words with one that was not understood. */
export function factsNear(question: string, limit: number): Fact[] {
  answers ??= FACTS.filter((fact) => !fact.call).map((fact) => ({
    fact,
    words: ` ${fold([...fact.q, ...[fact.asked ?? ''].flat(), fact.whole ?? ''].join(' '))}`,
  }));
  const stems = [
    ...new Set(
      fold(question)
        .split(' ')
        .filter((word) => word.length >= 4 && !AROUND.has(word) && !DOING.has(word))
        .map(rootOf),
    ),
  ];
  const weights = stems.map((stem) => {
    const times = answers!.filter(({ words }) => words.includes(` ${stem}`)).length;
    // A word of every second answer, like "намаз", tells little; one that no answer has, the most.
    return Math.log(answers!.length / Math.max(times, 0.5));
  });
  const asked = weights.reduce((sum, weight) => sum + weight, 0);
  return answers
    .map(({ fact, words }) => ({
      fact,
      score: stems.reduce((sum, stem, i) => sum + (words.includes(` ${stem}`) ? weights[i] : 0), 0),
    }))
    .filter(({ score }) => score > 0 && score >= asked * ENOUGH)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ fact }) => fact);
}
