/**
 * A slip of the finger in a search: "тирпение" is looked for as "терпение". A
 * word is changed only when the texts do not have it, and only to one they do. What was changed is always shown.
 *
 * Pure and import-free, so tests can load it directly.
 */

/** Letters written one for another because they sound alike. */
const SOUNDS =
  'аоөеэиыяюуү бпв вф гкх дт жшщч зсц нң ьъ ий aeiouy bpv vwf gkcq dt sczx mn jy'.split(' ');
/** The rows of the keyboard: a finger lands on the next key. */
const ROWS = 'йцукенгшщзхъ фывапролджэ ячсмитьбю qwertyuiop asdfghjkl zxcvbnm'.split(' ');

const alike = new Set([
  ...SOUNDS.flatMap((group) => [...group].flatMap((a) => [...group].map((b) => a + b))),
  ...ROWS.flatMap((row) => [...row].slice(1).flatMap((key, i) => [row[i] + key, key + row[i]])),
]);

export const areAlike = (a: string, b: string): boolean => alike.has(a + b);

/**
 * How many slips apart two words are — a letter missed, added, or two swapped,
 * or one written for another like it. A letter unlike it makes another word:
 * "длинный" is not "джинны" with a slip in it.
 */
export function slips(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let older: number[] = [];
  let old = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : areAlike(a[i - 1], b[j - 1]) ? 1 : 2;
      let value = Math.min(row[j - 1] + 1, old[j] + 1, old[j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, older[j - 2] + 1);
      }
      row.push(value);
    }
    if (Math.min(...row) > limit) return limit + 1;
    older = old;
    old = row;
  }
  return old[b.length];
}

/**
 * Shorter words have too many neighbours to guess between, and most of them are
 * no slips at all, only words the texts do not have: "курить" is not "купить".
 */
const SHORTEST = 7;
const LONG = 9;
/** What a word is mended to may be a little shorter. */
const SHORTEST_KNOWN = 4;

/**
 * Everyday words that stand one letter from a word of ours and are no slips of
 * it: "продавать" is not "подавать", "закат" is not "закят". By their beginnings;
 * found by running the words of the hadiths, and six hundred of today's, through the search.
 */
const RIGHT = new RegExp(
  '^(?:' +
    'бежим|бледн|больши|большей|бросаю|вводи|взойд|включ|выбира|влажн|девоч|девуш|достига|зависе|закат|запрет|захрип|издева|' +
    'коротк|корен|корнях|коршун|купани|курайш|моливш|намного|наступа|никаки|обтира|оказыва|оправ|оскорб|отвлек|откаж|отказ|отнес|' +
    'палатк|передава|перечисл|повтор|повыси|погиб|подавай|поднима|поедающ|поклоня|полива|положен|порок|порыва|поясн|появ|' +
    'предава|предостав|представл|прилож|примир|принос|приступ|причита|проведа|провод|продава|произнес|пронос|пропад|простят|проступк|проход|прочита|прочтен|пусти|пыта|' +
    'развед|раздел|размер|разниц|разреш|рассел|расскаж|расстел|ровн|рудник|сабр|сбрива|светать|сдал|седла|склон|случил|собира|соверша|столб|стира|' +
    'автобус|англи|колбас|корон|магазин|самол[её]т|торт|кылба|көрүн|корун|' +
    'торгов|поведени|уничтож|хадидж|халиф|характер|храм|храп|хиджам|хиджаз|джаннат)',
);
export const isRight = (word: string): boolean => RIGHT.test(word);

function correctWord(
  word: string,
  known: ReadonlyMap<string, number>,
  stem: (word: string) => string,
  spelled?: (word: string) => string | undefined,
): string {
  if (!/^\p{L}+$/u.test(word) || /[\u0600-\u06ff]/.test(word)) return word;
  if (known.has(word) || isRight(word)) return word;
  const own = spelled?.(word);
  if (own) return own;
  if (word.length < SHORTEST) return word;
  const start = stem(word);
  let begun = false;
  for (const other of known.keys()) {
    if (other.startsWith(start)) {
      begun = true;
      break;
    }
  }
  // Something begins like it: then only a long word one slip away (милостиня).
  if (begun && word.length < LONG) return word;
  // Another ending is no slip, "нравится" and "нравятся" neither: the search cuts endings off by itself.
  const trunk = word.replace(/с[ья]$/, '').slice(0, -2);
  let best = word;
  let times = 0;
  for (const [other, count] of known) {
    if (count <= times || other[0] !== word[0] || other.length < SHORTEST_KNOWN) continue;
    if (other.startsWith(trunk) || slips(word, other, 1) > 1) continue;
    best = other;
    times = count;
  }
  return best;
}

/** The query with its slips mended; the same string when there are none. */
export function mend(
  query: string,
  known: ReadonlyMap<string, number>,
  /** How the search itself shortens a word. */
  stem: (word: string) => string,
  /** The same word written with its own letters, if the texts have it: коншу → коңшу. */
  spelled?: (word: string) => string | undefined,
): string {
  return query
    .split(/\s+/)
    .map((raw) => {
      const word = raw.toLowerCase().replace(/ё/g, 'е');
      const mended = correctWord(word, known, stem, spelled);
      return mended === word ? raw : mended;
    })
    .join(' ');
}
