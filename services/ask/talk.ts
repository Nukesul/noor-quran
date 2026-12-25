/**
 * What people say before they ask, and instead of asking: a greeting, "how are
 * you", thanks, "who are you". Each gets a word back, not a list of ayahs.
 *
 * Pure and import-free, so tests can load it directly.
 */
export type Act = 'salam' | 'hello' | 'how' | 'thanks' | 'who' | 'can' | 'bye' | 'praise' | 'ok';

export interface Talk {
  /** What was said, in its order, each once. */
  acts: Act[];
  /** The question after the greeting, as it was typed; empty when there is none. */
  rest: string;
}

/** Whole words at the beginning of a line, in the three languages, with the usual slips. */
const starts = (words: string) => new RegExp(`^(?:${words})(?= |$)`);

const SALAM =
  '(?:(?:ва|уа|ас|ас с|wa|as|us) )?(?:(?:а|э)?с+ал+[аяоэ]+м+[ауоы]?н?|(?:a|e|u)?s+[ae]l+a+m+[aou]?n?)';
const ALEYKUM = '(?:ва|уа|wa|va)?(?:ал+[еаяэ]?[йиь]?к[уюоы]?м+|al+[aei]?[iey]*k[uoi]?m+)';
const MERCY =
  '(?:(?:ва|уа|wa|va) ?)?(?:рахмат[а-я]*л+[а-я]*|бара[кк]ат[а-я]*|rahmat[a-z]*l+[a-z]*|barakat[a-z]*)';

const SAID: readonly (readonly [Act, RegExp])[] = [
  [
    'salam',
    starts(
      `(?:${SALAM}(?: (?:ва )?${ALEYKUM})?|(?:ва |wa )?${ALEYKUM}(?: ${SALAM})?|мир вам|as+alamu?al[ae][iy]kum|ас+аламуал[ае][йи]кум)(?: ${MERCY})*`,
    ),
  ],
  [
    'hello',
    starts(
      'привет(?:ик|ствую)?|здравствуй(?:те)?|здрасте|здрасьте|хай|добр(?:ый|ое|ой) (?:день|дня|утро|вечер|ночи)|доброго (?:дня|времени суток)|' +
        'саламатсы[зң]бы|саламатсы[нз]барбы|кутман (?:таң|күн|кеч)(?:ыңыз|үңүз|иңиз)?|кандайсы[зң]дар саламатсыздарбы|hi|hey|hello|good (?:morning|day|evening|afternoon)',
    ),
  ],
  [
    'how',
    starts(
      '(?:ну )?как (?:у (?:тебя|вас) )?(?:дела|делишки|жизнь|настроение|сам|ты|вы|поживаешь|поживаете)(?: (?:у (?:тебя|вас)|дела))?|как (?:твои|ваши) дела|' +
        'как здоровье|кандайсы[зң]|кандай(?:сы[зң])? турасы[зң]|иштер(?:иң|иңиз)? кандай|(?:ал |абал)(?:ың|ыңыз)? ?кандай|жакшысы[зң]бы|' +
        'how are (?:you|u)(?: doing)?|how r u|how is it going|how s it going|what s up',
    ),
  ],
  [
    'thanks',
    starts(
      '(?:большое |огромное |чоң |many )?(?:спасибо|спс|пасиб(?:о|а)?|благодарю|ы?рахмат|рахмет|thanks|thank (?:you|u)|thx|(?:джаз|жаз|jaz)[a-zа-я]* ?(?:аллах[ау]?|allah[u]?)?(?: (?:хайр[а-я]*|khair[a-z]*))?|бара?кал+ах[а-я]*)' +
        '(?: (?:большое|огромное|вам|тебе|сизге|сага|чоң|a lot|so much|very much))*(?: за (?:помощь|ответ|все|это))?',
    ),
  ],
  [
    'who',
    starts(
      '(?:а )?(?:кто (?:ты|вы)(?: такой| такая| такие)?|(?:ты|вы) кто(?: такой| такая)?|что ты такое|ты (?:кто|бот|робот|человек|ии|ai|нейросеть|искусственный интеллект|живой|chatgpt)|' +
        'как тебя зовут|как вас зовут|кто тебя (?:создал|сделал|написал))|(?:сен|сиз) ким(?:сиң|сиз)|ким(?:сиң|сиз)|аты(?:ң|ңыз) ким|(?:сен|сиз) (?:бот|робот|адам|ии|ai)(?:сы[нз]бы|сы[ңз]бы|бы)?|' +
        'who are (?:you|u)|what are you|are you (?:a |an )?(?:bot|robot|human|ai|real)|what is your name|what s your name',
    ),
  ],
  [
    'can',
    starts(
      '(?:а )?(?:что (?:ты |вы )?(?:умеешь|умеете|можешь|можете|знаешь|знаете)(?: делать)?|что (?:ты|вы) (?:умеешь|можешь)|чем (?:ты |вы )?(?:можешь|можете|поможешь|поможете)(?: помочь| мне помочь)?|помощь|помоги(?:те)?(?: мне)?|' +
        '(?:можно|можете|можешь|хочу) (?:задать |спросить )?вопрос|у меня вопрос)|(?:сен |сиз )?эмне(?:лерди)? (?:кыла|жасай) ала[сң][ыиңз]*|(?:сен |сиз )?эмне билеси[ңз]|жардам(?: бер(?:иңиз|чи)?)?|' +
        'суроом бар|what can (?:you|u) do|help(?: me)?|i have a question',
    ),
  ],
  [
    'bye',
    starts(
      'пока(?: пока)?|до свидания|до встречи|до завтра|спокойной ночи|саламатта калы[а-яңөү]*|жакшы калы[а-яңөү]*|жакшы кал|кош(?: болу[а-яңөү]*)?|bye(?: bye)?|goodbye|good night|see you',
    ),
  ],
  [
    'praise',
    starts(
      'ал[ьх]?хам?ду?ли?л+ах?и?|ал хамдулиллах|аль хамдулиллах|машал+ах|машаал+ах|а+мин(?:ь)?|a+m[ie]+n|alhamdulil+ah|al hamdulil+ah|mash ?al+ah',
    ),
  ],
  [
    'ok',
    starts(
      'хорошо|ок|окей|ладно|понятно|понял|поняла|ясно|отлично|супер|класс|да|нет|жакшы|макул|түшүнүктүү|түшүндүм|ооба|жок|ok|okay|good|great|nice|yes|no|i see|got it',
    ),
  ],
];

/** To whom it is said: heard, but nothing to answer. */
const YOU = starts(
  'брат(?:ишка|ан|ец|ья)?|бро|друг|дорогой|сестра|уважаемы[йе]|байке|эже|агай|эжеке|досум|достум|бачым|тууган|устаз|всем|вам|и|а|ну|же|brother|bro|sister|friend|there',
);

/** After these a question may follow; the others are only said by themselves. */
const BEFORE_A_QUESTION: ReadonlySet<Act> = new Set(['salam', 'hello', 'how']);

/** Reads the talk off the beginning of what was typed. */
export function talkOf(text: string): Talk {
  const words = [...text.matchAll(/[\p{L}\p{N}]+/gu)];
  const plain = words.map(([word]) => word.toLowerCase().replace(/ё/g, 'е'));
  const acts: Act[] = [];
  /** How many words are read, and how many of them surely belong to the talk. */
  let read = 0;
  let sure = 0;
  let sureActs = 0;
  while (read < plain.length) {
    const line = plain.slice(read).join(' ');
    const you = YOU.exec(line);
    const said = SAID.map(([act, test]) => ({ act, match: test.exec(line)?.[0] ?? '' })).reduce(
      (best, item) => (item.match.length > best.match.length ? item : best),
    );
    if (said.match) {
      if (!acts.includes(said.act)) acts.push(said.act);
      read += said.match.split(' ').length;
      if (BEFORE_A_QUESTION.has(said.act) && acts.every((act) => BEFORE_A_QUESTION.has(act))) {
        sure = read;
        sureActs = acts.length;
      }
    } else if (you) {
      read += you[0].split(' ').length;
      if (sure > 0 && acts.length === sureActs) sure = read;
    } else break;
  }
  if (acts.length > 0 && read >= plain.length) return { acts, rest: '' };
  if (sure === 0) return { acts: [], rest: text.trim() };
  return { acts: acts.slice(0, sureActs), rest: text.slice(words[sure].index).trim() };
}
