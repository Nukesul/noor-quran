import { fold, hear, only } from '../fold';
import { APP_FACTS } from './app';
import { CARE } from './care';
import { CASES } from './cases';
import { DUAS } from './duas';
import { DUTIES } from './duties';
import { FAITH } from './faith';
import { PEOPLE } from './people';
import { PRAYER_FACTS } from './prayer';
import { RULES } from './rules';
import type { Fact } from './types';
import { UNSEEN } from './unseen';

export { AT, type Fact, type Room, type Three } from './types';

/**
 * The questions the app can answer in words of its own, and how each is heard.
 * The first that is heard wins: what someone in trouble says goes before
 * everything else, and a narrow question before the wide one it belongs to.
 */
export const FACTS: readonly Fact[] = [
  ...CARE,
  ...APP_FACTS,
  ...CASES,
  ...PRAYER_FACTS,
  ...DUTIES,
  ...DUAS,
  ...RULES,
  ...PEOPLE,
  ...UNSEEN,
  ...FAITH,
];

const BY_ID = new Map(FACTS.map((fact) => [fact.id, fact]));
export const factById = (id: string): Fact | undefined => BY_ID.get(id);

const ABOUT_APP = new Set(APP_FACTS.map((fact) => fact.id));
/** Whether the answer is on how to use the app, and so retells nothing. */
export const isAboutApp = (id: string) => ABOUT_APP.has(id);

/** Words around the thing asked about: "tell me about", "what is", "peace be upon him". */
export const AROUND = new Set(
  fold(
    'кто что такой такое такая такие это значит означает ли же а и о об обо про в на из за расскажи расскажите рассказать ' +
      'объясни объясните скажи скажите поясни напиши дай мне нам пожалуйста информацию подробнее кратко коротко слово слова термин ' +
      'история историю жизнь жизни пророк пророка пророке пророку пророки посланник святой мир ему ей им алейхиссалам алейхи ссалам салам ассалам а с ' +
      'исламе ислам исламский мусульман мусульманина когда где как почему зачем какой какая какие каков был была были есть бывает его ее мой мое хочу знать узнать ' +
      'ким кимдер эмне эмнеси эмнелер деген дегени дегендер бул жөнүндө тууралуу боюнча айт айтчы айтып айтыңыз бер берчи бериңиз түшүндүр түшүндүрүп маалымат кыскача ' +
      'пайгамбар пайгамбарым пайгамбары пайгамбарыбыз пайгамбарлар ага салам болсун алейхиссалам алайхис салам асалам тарыхы окуясы баяны өмүрү кайсы кандай болгон болот ' +
      'исламда исламдагы динде мусулманда мага биз үчүн керек барбы бар ' +
      'открой откройте покажи покажите ач ачып ачыңыз көрсөт көрсөтүңүз open show ' +
      'who what is are was were the a an of in on about tell me explain does do mean means meaning please story life prophet peace be upon him her islam islamic muslim when where how why there',
  ).split(' '),
);

const line = (words: readonly string[]) => (words.length > 0 ? ` ${words.join(' ')} ` : ' ');

interface Heard {
  fact: Fact;
  asked: RegExp[];
  not?: RegExp;
  whole?: RegExp;
}

let ready: Heard[] | null = null;

/** The patterns are made on the first question, not while the app starts. */
function heard(): Heard[] {
  ready ??= FACTS.map((fact) => ({
    fact,
    asked: (fact.asked === undefined ? [] : [fact.asked].flat()).map(hear),
    not: fact.not === undefined ? undefined : hear(fact.not),
    whole: fact.whole === undefined ? undefined : only(fact.whole),
  }));
  return ready;
}

/** The question this is, if it is one of them. `care`: only those about someone in trouble. */
export function factOf(question: string, care = false): Fact | undefined {
  const words = fold(question).split(' ').filter(Boolean);
  if (words.length === 0) return undefined;
  const all = line(words);
  const bare = line(words.filter((word) => !AROUND.has(word)));
  return heard().find(({ fact, asked, not, whole }) => {
    if (care && !CARE.includes(fact)) return false;
    if (not?.test(all)) return false;
    if (asked.length > 0 && asked.every((test) => test.test(all))) return true;
    return whole !== undefined && (whole.test(bare) || whole.test(all));
  })?.fact;
}

/**
 * Questions like the one being typed, for the hints by the field: first the one
 * it is already understood as, however it is put, then those with the same words.
 */
export function factsLike(typed: string, at: 0 | 1 | 2, limit: number): Fact[] {
  const heardAs = factOf(typed);
  const sure = heardAs && !heardAs.call ? [heardAs] : [];
  const words = fold(typed)
    .split(' ')
    .filter((word) => word.length >= 3 && !AROUND.has(word));
  if (words.length === 0) return sure;
  const found = FACTS.flatMap((fact) => {
    const own = ` ${fold(fact.q[at])}`;
    if (fact.call || fact === heardAs) return [];
    if (!words.every((word) => own.includes(` ${word}`))) return [];
    // The nearer the word to the beginning, the more the question is about it.
    return { fact, far: own.indexOf(` ${words[0]}`) * 10 + own.length };
  });
  const alike = found.sort((a, b) => a.far - b.far).map(({ fact }) => fact);
  return [...sure, ...alike].slice(0, limit);
}
