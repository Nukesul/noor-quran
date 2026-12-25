/**
 * The words of a question as things to look for. A search field answers while
 * one types and cuts words short; a question is whole, so here a word only
 * loses its ending: "работа" is looked for as "работ", not as "рабо", which
 * would bring slaves; "деңизде" as "деңиз".
 *
 * Pure, so tests can load it directly.
 */
import { everydayArabic, hasArabic, normalize, type Term } from '../search/normalize';

/** ү, ө, ң as the letters they are typed with where the keyboard lacks them. */
export const plainKyrgyz = (text: string): string =>
  text.replace(/ү/g, 'у').replace(/ө/g, 'о').replace(/ң/g, 'н');

const list = (endings: string) => endings.split(' ').sort((a, b) => b.length - a.length);

const RUSSIAN = list(
  'иями ями ами иях ях ах ием иям ям ам ией ией ей ой ый ий ого его ому ему ыми ими ым им ом ем ов ев ых их ую юю ая яя ое ее ые ие ию ью ья ье ьи ия ии ' +
    'ешь ишь ете ите ают яют уют ют ут ят ат ает яет ует ет ит ать ять еть ить ться тся лся лась лись ал ял ел ил ла ли ло а я о е у ю ы и ь й',
);
const KYRGYZ = list(
  'лардын лердин лордун дардын дердин дордун тардын тердин тордун ларды лерди лорду ларга лерге лорго дарга дерге дорго тарга терге торго ларда лерде лордо ' +
    'лар лер лор дар дер дор тар тер тор нын нин нун дын дин дун тын тин тун га ге го ка ке ко ны ни ну ды ди ду ты ти ту да де до та те то ' +
    'дан ден дон тан тен тон нан нен нон ым им ум ын ин ун сы си су ыбыз ибиз убуз ыныз иниз унуз ган ген гон кан кен кон уу оо ып ип уп ы и у',
);

const VOWEL = /[аеиоуыэюяөү]/;

/** The word without its longest ending, as long as enough of it is left: "страх" is not "стр". */
function cut(word: string, endings: readonly string[]): string {
  const ending = endings.find(
    (one) =>
      word.endsWith(one) &&
      word.length - one.length >= (word.length <= 5 ? 3 : 4) &&
      VOWEL.test(word.slice(0, -one.length)),
  );
  return ending ? word.slice(0, -ending.length) : word;
}

function term(word: string, endings: readonly string[]): Term {
  if (hasArabic(word)) return { value: word, mode: 'contains' };
  // Two and three letters begin many other words: "ад" is in "адам".
  if (word.length <= 3) return { value: word, mode: 'near', tail: word.length - 1 };
  const value = cut(word, endings);
  if (value.length <= 3) return { value, mode: 'near', tail: 3 };
  // No ending of a Russian noun is longer than three letters: "пост" is not "поступил".
  // Verbs, whose stems end in a vowel, have longer ones, and Kyrgyz ones follow one another.
  if (value.length === 4 && endings === RUSSIAN && !VOWEL.test(value[3]))
    return { value, mode: 'near', tail: 3 };
  return { value, mode: 'prefix' };
}

export interface Terms {
  /** For the Kyrgyz translation, which is kept with plain letters. */
  ky: Term[];
  ru: Term[];
  ar: Term[];
}

/** Every word of a question, cut for each of the translations. */
export function termsOf(question: string): Terms {
  const words = normalize(everydayArabic(question))
    .trim()
    .split(' ')
    .filter((word) => word.length >= 2);
  return {
    ky: words.map((word) => term(plainKyrgyz(word), KYRGYZ)),
    ru: words.map((word) => term(word, RUSSIAN)),
    ar: words.map((word) => ({ value: word, mode: 'contains' as const })),
  };
}
