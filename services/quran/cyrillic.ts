/**
 * How an ayah sounds, in Cyrillic letters: "Алхамду лиллаахи раббил-аалямиин".
 * For those who do not read Arabic yet; Latin letters are of no help to them.
 *
 * It is made from the vowelled Uthmani text by the rules of recitation, not
 * from another transliteration: the article joins the word before it and takes
 * the sun letter, tanwin and nun give way to the letter after them, and at the
 * end of an ayah the last vowel falls silent. Cyrillic has no letters for ح, ع,
 * ق and their like, so this is a help beside the reciter's voice, never instead
 * of it — and the screen says so.
 *
 * Self-contained so node:test can check it on every ayah.
 */

type Vowel = '' | 'a' | 'i' | 'u' | 'e';

interface Sound {
  /** The consonant, by its Arabic letter; hamza is ء whatever carries it. */
  c: string;
  twice: boolean;
  v: Vowel;
  long: boolean;
  /** Ends in a tanwin. */
  n: boolean;
  /** Long only because a small waw or yeh follows a pronoun: silent at a stop. */
  link: boolean;
}

interface Spoken {
  sounds: Sound[];
  /** Where the article begins after a prefix ("bi-l-…"): a hyphen makes it readable. */
  article?: number;
  /** Begins with an alif that is only said when nothing is said before it. */
  wasl: boolean;
  /** Letters disconnected at the head of a surah: said by their names. */
  letters?: string;
}

const HAMZA = new Set(['ء', 'أ', 'إ', 'ؤ', 'ئ']);
const VOWELS: Record<string, [Vowel, boolean]> = {
  '\u064e': ['a', false],
  '\u064f': ['u', false],
  '\u0650': ['i', false],
  '\u064b': ['a', true],
  '\u064c': ['u', true],
  '\u064d': ['i', true],
};
const SHADDA = '\u0651';
const SUKUN = '\u0652';
const HAMZA_ABOVE = '\u0654';
const DAGGER = '\u0670';
const SILENT = '\u06df';
const SHORT_ALIF = '\u06e0';
const SMALL_NOON = '\u06e8';
const IMALA = '\u06ea';
const SMALL_WAW = '\u06e5';
const SMALL_YEH = '\u06e6';

/** The letters that open some surahs. Written as one word, said by their names. */
const OPENINGS: Record<string, string> = {
  الم: 'алиф лаам миим',
  المص: 'алиф лаам миим саад',
  الر: 'алиф лаам раа',
  المر: 'алиф лаам миим раа',
  كهيعص: 'кааф хаа яа айн саад',
  طه: 'таа хаа',
  طسم: 'таа сиин миим',
  طس: 'таа сиин',
  يس: 'яа сиин',
  ص: 'саад',
  حم: 'хаа миим',
  عسق: 'айн сиин кааф',
  ق: 'кааф',
  ن: 'нуун',
};

/** A word as units: a letter and the marks on it. */
function units(word: string): { base: string; marks: string }[] {
  const out: { base: string; marks: string }[] = [];
  for (const char of word) {
    if (/\p{M}/u.test(char)) {
      if (out.length > 0) out[out.length - 1].marks += char;
    } else out.push({ base: char, marks: '' });
  }
  return out;
}

export function spokenWord(word: string): Spoken {
  const bare = word.replace(/[^\u0621-\u064a]/g, '').replace(/ى/g, 'ي');
  // Two of the openings carry vowels in no word of the Quran: the marks on them are only maddah.
  const vowelled = /[\u064b-\u0650\u0652]/.test(word);
  if (OPENINGS[bare] && (!vowelled || bare === 'طه' || bare === 'يس')) {
    return { sounds: [], wasl: false, letters: OPENINGS[bare] };
  }

  const sounds: Sound[] = [];
  let article: number | undefined;
  let wasl = false;
  const all = units(word);
  for (let i = 0; i < all.length; i++) {
    const { base, marks } = all[i];
    const last = sounds[sounds.length - 1];
    const has = (mark: string) => marks.includes(mark);
    const found = [...marks].map((mark) => VOWELS[mark]).find(Boolean);
    const twice = has(SHADDA);
    const add = (c: string) => {
      const [v, n] = found ?? (has(IMALA) ? (['e', false] as const) : (['', false] as const));
      sounds.push({ c, twice, v, n, long: v === 'a' && !n && has(DAGGER), link: false });
      if (has(SMALL_NOON)) {
        sounds.push({ c: 'ن', twice: false, v: '', n: false, long: false, link: false });
      }
    };
    const lengthen = () => {
      if (last && last.v && !last.n) last.long = true;
    };

    if (base === SMALL_YEH && found) {
      // "yuhyiya": the small yeh stands for a whole letter here.
      add('ي');
    } else if (base === SMALL_WAW || base === SMALL_YEH) {
      lengthen();
      if (last && i === all.length - 1 && last.c === 'ه') last.link = true;
    } else if (has(SILENT)) {
      continue;
    } else if (has(HAMZA_ABOVE) && base in LETTERS) {
      // "faddaara'tum": a letter with its vowel, then the hamza that has no seat of its own.
      add(base);
      sounds[sounds.length - 1].long = false;
      sounds.push({ c: 'ء', twice: false, v: '', n: false, long: false, link: false });
    } else if (HAMZA.has(base) || has(HAMZA_ABOVE)) {
      add('ء');
    } else if (base === 'ٱ') {
      if (i === 0) wasl = true;
      // After a prefix ("wa-", "bi-") it is silent, and shortens what stands before it.
      else if (last) {
        last.long = false;
        if (all[i + 1]?.base === 'ل') article = sounds.length;
      }
    } else if (base === 'ا') {
      if (!has(SHORT_ALIF) && last?.v === 'a') lengthen();
    } else if (base === 'ـ') {
      if (has(DAGGER)) lengthen();
    } else if (base === 'ى' || base === 'ي') {
      const said = found || twice || has(SUKUN);
      if (said) add('ي');
      else if (last?.v === 'a' || last?.v === 'i' || last?.v === 'e') lengthen();
      else add('ي');
    } else if (base === 'و') {
      const said = found || twice || has(SUKUN);
      if (said) add('و');
      else if (last?.v === 'u' || (last?.v === 'a' && has(DAGGER))) lengthen();
      else add('و');
    } else if (/[\u0621-\u064a]/.test(base)) {
      // A bare letter before a doubled one has gone into it: the lam of the article.
      const next = all[i + 1];
      if (!found && !twice && !has(SUKUN) && next?.marks.includes(SHADDA)) continue;
      add(base);
    }
  }
  // The name of Allah is written without the alif that is said in it: two lams and a heh.
  // Not "lahw" and "lahab", which look like it.
  const at = bare.includes('لله')
    ? sounds.findIndex(
        ({ c, twice, v }, i) =>
          c === 'ل' &&
          twice &&
          v === 'a' &&
          sounds[i + 1]?.c === 'ه' &&
          !!sounds[i + 1].v &&
          sounds[i + 2]?.c !== 'ب',
      )
    : -1;
  if (at >= 0) {
    sounds[at].long = true;
    article = undefined;
  }
  return { sounds, wasl, article };
}

const LETTERS: Record<string, string> = {
  ب: 'б',
  ت: 'т',
  ة: 'т',
  ث: 'с',
  ج: 'ж',
  ح: 'х',
  خ: 'х',
  د: 'д',
  ذ: 'з',
  ر: 'р',
  ز: 'з',
  س: 'с',
  ش: 'ш',
  ص: 'с',
  ض: 'д',
  ط: 'т',
  ظ: 'з',
  غ: 'г',
  ف: 'ф',
  ق: 'к',
  ك: 'к',
  ل: 'л',
  م: 'м',
  ن: 'н',
  ه: 'х',
};
/** Said with a deep voice, so the "i" after them is closer to "ы": "сыраат". */
const DEEP = new Set(['ص', 'ض', 'ط', 'ظ', 'ق']);
const PLAIN: Record<Exclude<Vowel, ''>, string> = { a: 'а', i: 'и', u: 'у', e: 'э' };
const AFTER_Y: Record<Exclude<Vowel, ''>, string> = { a: 'я', i: 'йи', u: 'ю', e: 'йэ' };

export type ReadingLanguage = 'ru' | 'ky';

/** Sounds to letters. `inside`: something is said right before them. */
function write(
  sounds: readonly Sound[],
  language: ReadingLanguage,
  inside: boolean,
  article?: number,
): string {
  let out = '';
  /** Right after the hyphen of the article: the head of a word again. */
  let afterArticle = -1;
  sounds.forEach((sound, at) => {
    const { c, v, long } = sound;
    let { twice } = sound;
    if (at === article && sounds.length > at + 1) {
      if (twice) {
        // "wa-n-naasi": one half with the prefix, the other begins the word.
        out += `${write([{ ...sound, twice: false, v: '', long: false }], language, true)}-`;
        twice = false;
      } else if (c === 'ل' && !v) {
        out += language === 'ru' ? 'ль-' : 'л-';
        afterArticle = at + 1;
        return;
      }
    }
    const before = sounds[at - 1];
    const first = at === 0 && !inside;
    /** Russian "л" is hard where the Arabic one is soft: "аалямиин". Not in the name of Allah. */
    const soft = language === 'ru' && c === 'ل' && !(twice && sounds[at + 1]?.c === 'ه' && long);
    const vowel = !v
      ? ''
      : DEEP.has(c) && v === 'i'
        ? 'ы'
        : soft && (v === 'a' || v === 'u')
          ? AFTER_Y[v]
          : PLAIN[v];
    const tail = v && long ? (vowel === 'ы' ? 'ы' : PLAIN[v]) : '';
    if (c === 'ي') {
      const afterVowel = first || !before || !!before.v;
      if (twice) out += 'й';
      if (!v) out += twice ? '' : 'й';
      else if (afterVowel || twice) out += AFTER_Y[v] + tail;
      else out += `й${PLAIN[v]}${tail}`;
    } else if (c === 'و') {
      if (!v && !twice) out += before?.v === 'a' ? 'у' : 'в';
      else out += (twice ? 'вв' : 'в') + (v ? PLAIN[v] + tail : '');
    } else {
      // Both ʿayn and hamza are a stop in the throat: heard inside a word, not at its head.
      const letter =
        c === 'ع' || c === 'ء'
          ? at === 0 || at === afterArticle
            ? ''
            : 'ъ'
          : c === 'ج' && language === 'ru'
            ? 'дж'
            : LETTERS[c];
      out += twice ? (letter === 'дж' ? 'ддж' : letter + letter) : letter;
      if (v) out += vowel + tail;
      else if (soft && !twice && sounds[at + 1]?.c !== 'ل') out += 'ь';
    }
    if (sound.n) out += 'н';
  });
  return out;
}

/** The last sounds as they are when one stops there: no last vowel, no tanwin. */
function stopped(sounds: readonly Sound[]): Sound[] {
  const out = sounds.map((sound) => ({ ...sound }));
  const last = out[out.length - 1];
  if (!last) return out;
  const before = out[out.length - 2];
  if (last.c === 'ة') Object.assign(last, { c: 'ه', v: '', n: false, long: false });
  else if (last.n && last.v === 'a') Object.assign(last, { n: false, long: true });
  else if (!last.long || last.link) Object.assign(last, { v: '', n: false, long: false });
  if (!last.v) {
    last.twice = false;
    // "huwa", "hiya": what is left is the long vowel itself.
    if (before && ((last.c === 'و' && before.v === 'u') || (last.c === 'ي' && before.v === 'i'))) {
      before.long = true;
      out.pop();
    }
  }
  return out;
}

/** Signs after which reciters stop as a rule: the last vowel falls, a new breath begins. */
const STOPS = /[\u06d7\u06d8\u06da]/;

/**
 * An ayah, word by word as the text gives them, as it is recited in one go.
 * `open`: the words go on after the last one given, so its vowel is still said.
 */
export function cyrillicReading(
  words: readonly string[],
  language: ReadingLanguage,
  options: { open?: boolean } = {},
): string {
  return cyrillicPieces(words, language, options).join('').trim();
}

/**
 * The same reading in as many pieces as there are words, spaces and hyphens
 * included, so that one word of it can be lit or closed with its Arabic. What a
 * word gives to the one before it in speech stays its own: "рабби", "л-ааламиин".
 */
export function cyrillicPieces(
  words: readonly string[],
  language: ReadingLanguage,
  { open = false }: { open?: boolean } = {},
): string[] {
  const said = words.map((word) => ({ ...spokenWord(word), stop: STOPS.test(word) }));
  let out = '';
  /** Where each word begins in `out`. */
  const starts: number[] = [];
  /** What is still to be joined to the next word: the sounds of the one before. */
  let held: Sound[] | null = null;
  let glue = '';

  /** The article inside the word that is held; its place moves when sounds before it are given away. */
  let split: number | undefined;
  const flush = (sounds: readonly Sound[]) => {
    if (sounds.length > 0) out += glue + write(sounds, language, glue === '', split);
    glue = ' ';
  };

  said.forEach((word, at) => {
    const ends = word.stop || at === said.length - 1;
    if (word.letters) {
      if (held) flush(held);
      held = null;
      starts[at] = out.length;
      out += (out ? ' ' : '') + word.letters;
      glue = ' ';
      if (ends && at < said.length - 1) out += ',';
      return;
    }
    let own = word.sounds;
    const first = own[0];
    starts[at] = out.length;
    if (held) {
      const last = held[held.length - 1];
      if (word.wasl) {
        // The alif is not said: the word before runs into this one.
        if (last.n) {
          last.n = false;
          flush(held);
          out += 'ни';
        } else {
          last.long = false;
          flush(held);
          if (!last.v) out += 'и';
        }
        starts[at] = out.length;
        [own, glue] = joined(own, word.sounds);
      } else if (first?.twice && (last.n || !last.v)) {
        // "min rabbihim" → "mir-rabbihim".
        const same = { ...first, twice: false, v: '' as Vowel, long: false, n: false };
        if (last.n) {
          last.n = false;
          held.push(same);
        } else held[held.length - 1] = same;
        flush(held);
        starts[at] = out.length;
        glue = '-';
        own = [{ ...first, twice: false }, ...own.slice(1)];
      } else {
        if (first?.c === 'ب' && (last.n || (last.c === 'ن' && !last.v))) {
          if (last.n) {
            last.n = false;
            held.push({ c: 'م', twice: false, v: '', long: false, n: false, link: false });
          } else last.c = 'م';
        }
        flush(held);
        starts[at] = out.length;
      }
    } else if (word.wasl) {
      // Nothing before it: the alif is said, with the vowel its word asks for.
      const article = first?.c === 'ل' || (first?.twice && isArticle(words[at]));
      out += glue + (article ? 'а' : own[1]?.v === 'u' ? 'у' : 'и');
      [own, glue] = joined(own, word.sounds);
      if (!article) glue = '';
    } else if (first?.twice) {
      // Doubled only by what stood before it: at the start it is single.
      own = [{ ...first, twice: false }, ...own.slice(1)];
    }
    held = own.map((sound) => ({ ...sound }));
    split = word.article;
    if (ends) {
      flush(open && !word.stop ? held : stopped(held));
      held = null;
      if (at < said.length - 1) out += ',';
    }
  });
  const head = out.search(/\S/);
  if (head >= 0) out = out.slice(0, head) + out[head].toUpperCase() + out.slice(head + 1);
  return starts.map((start, at) => out.slice(start, starts[at + 1] ?? out.length));

  /**
   * A word that has lost its alif, ready to follow a vowel: the lam or the
   * doubled letter of the article stays with the word before, then a hyphen.
   */
  function joined(own: Sound[], all: readonly Sound[]): [Sound[], string] {
    const [first, ...rest] = own;
    if (!first) return [own, ' '];
    const allah = first.c === 'ل' && first.twice && first.long && all[1]?.c === 'ه';
    if (allah) return [own, ''];
    if (first.c === 'ل' && !first.v && !first.twice && rest.length > 0) {
      out += language === 'ru' ? 'ль' : 'л';
      return [rest, '-'];
    }
    if (first.twice) {
      out += write([{ ...first, twice: false, v: '', long: false, n: false }], language, true);
      return [[{ ...first, twice: false }, ...rest], '-'];
    }
    return [own, '-'];
  }
}

/** ٱل before a letter it has gone into: ٱلرَّحْمَٰن, ٱلَّذِى — and not ٱتَّبَعَ. */
function isArticle(word: string): boolean {
  return word.startsWith('ٱل');
}
