/**
 * How a question is heard. People type Kyrgyz without its own letters (оозо,
 * тун, кыркан) and Russian without ё, so both sides are folded to plain
 * letters before they are compared. Nothing folded is ever shown.
 */

/** Latin letters that look like Cyrillic ones: a phone's keyboard is easily left on the other. */
const LOOKS: Record<string, string> = {
  a: 'а',
  c: 'с',
  e: 'е',
  h: 'н',
  k: 'к',
  m: 'м',
  o: 'о',
  p: 'р',
  t: 'т',
  x: 'х',
  y: 'у',
};

/** Lower case, ё → е, ү → у, ө → о, ң → н, "пайганбар" as "пайгамбар", everything else but letters and digits to spaces. */
export function fold(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[a-z]*[а-яёүөң][a-zа-яёүөң]*/g, (word) =>
      word.replace(/[acehkmoptxy]/g, (letter) => LOOKS[letter]),
    )
    .replace(/ё/g, 'е')
    .replace(/ү/g, 'у')
    .replace(/ө/g, 'о')
    .replace(/ң/g, 'н')
    .replace(/нб/g, 'мб')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Ways to say one thing, written plainly: "|" between them, "*" after the
 * start of a word for any ending, "…" for up to three words between.
 */
function ways(said: string): string {
  return said
    .split('|')
    .map((way) =>
      way
        .trim()
        .split(/\s+/)
        .map((word) => {
          if (word === '…') return '(?:[^ ]+ ){0,3}';
          const open = word.endsWith('*');
          return `${fold(open ? word.slice(0, -1) : word)}${open ? '[^ ]*' : ''} `;
        })
        .join(''),
    )
    .join('|');
}

/** Heard anywhere in a folded line that is padded with spaces. */
export const hear = (said: string): RegExp => new RegExp(` (?:${ways(said)})`);

/** The folded line says this and nothing else. */
export const only = (said: string): RegExp => new RegExp(`^ (?:${ways(said)})$`);
