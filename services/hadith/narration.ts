/**
 * Who passed a hadith on, told apart from the hadith itself.
 *
 * Only the names are ever taken away: "Передают со слов Анаса, да будет доволен
 * им Аллах, что". What happened and who is speaking belong to the hadith, so
 * they stay with it even when no quotation mark has been opened yet.
 */
import { spaced } from '../text/presentation';

/** With these a story has begun, or the text speaks of another hadith. */
const STORY =
  '(?:когда|котор(?!ы[йе] сказал)|однажды|если|похож|подоб|исключ|верси|when |who |if |once )';
/** Names with their blessings: no sentence ends in them and nothing is said yet. */
const NAMES = String.raw`(?:(?!\s\(?${STORY}|\p{L}{3}\.\s)[^:;«“"!?\n]){2,240}?`;
const TOLD = String.raw`(?:переда[её]т|передал|сообщает|сообщил|рассказывает|рассказал)[аи]?(?:\s+(?:нам|мне))?`;
const IS_TOLD = String.raw`(?:передают|переда[её]тся|сообщается|сообщают|рассказывают|рассказывается)`;
const THAT = String.raw`,?\s+(?:\(?(?:о том|то)\)?,?\s+)?что:?\s+`;

const LEADS = [
  // «Передают со слов Анаса, что …», «Сообщается от Анаса о том, что …»
  String.raw`${IS_TOLD}(?:\s+также)?\s+(?:со слов|от)\s+${NAMES}${THAT}`,
  // «Сообщается, что Анас сказал: …»: the one who speaks stays.
  String.raw`${IS_TOLD}${THAT}`,
  // «От Анаса передаётся, что …»
  String.raw`(?:от|со слов)\s+${NAMES}\s+${IS_TOLD}${THAT}`,
  // «Анас передаёт, что …»
  String.raw`${NAMES}\s+${TOLD}${THAT}`,
  // English.
  String.raw`narrated\s+(?:by\s+)?[^:"“\n]{2,160}:\s*`,
  String.raw`it (?:is|was|has been) (?:narrated|reported|transmitted)\s+${NAMES}\s+that\s+`,
].map((lead) => new RegExp(`^${lead}`, 'iu'));

const FIRST_LINK = new RegExp(String.raw`^(?:(?:нам|мне)\s+${TOLD}|${TOLD})\s`, 'iu');
/** A name, or one of the few words that join names. */
const LINK =
  /^[()\s]*(?:(?:нам|мне|от|со слов|о том|то|и|ибн|матери|да будет)(?!\p{L})|(?:котор|сказа|переда|сообщ|рассказ)\p{L}|[‘’']?\p{Lu})/u;
const STORY_BEGINS = new RegExp(String.raw`(?:^|[\s(])${STORY}`, 'iu');
/** After «что»: only that he said it, which the words themselves show. */
const HE_SAID = String.raw`(?:он[аи]?\s+сказал[аи]?:\s*$)?`;

/**
 * «Нам рассказал А, сказавший: Нам сообщил Б, от В, что …»: link after link.
 * They end at «что», where the story begins, or else at the words themselves.
 */
function endOfLinks(text: string): number {
  if (!FIRST_LINK.test(text)) return 0;
  const words = text.search(/[«“"]/);
  const before = words < 0 ? text : text.slice(0, words);
  const that = new RegExp(THAT + HE_SAID, 'iu').exec(before);
  const end = that ? that.index + that[0].length : /:\s*$/.test(before) ? before.length : 0;
  const links = before.slice(0, that?.index ?? end).split(/[,:—\n]+/);
  const areNames = links.every(
    (link) => !link.trim() || (LINK.test(link) && !STORY_BEGINS.test(link)),
  );
  return areNames ? end : 0;
}

/** A chain longer than this is names upon names, and is folded away. */
export const LONG_CHAIN = 140;

/** The names (empty when the text does not begin with them) and the hadith after them. */
export function splitNarration(text: string): { chain: string; body: string } {
  const lead = LEADS.map((pattern) => pattern.exec(text)?.[0].length).find(Boolean);
  const end = lead ?? endOfLinks(text);
  return { chain: text.slice(0, end).trimEnd(), body: text.slice(end) };
}

/** The hadith without the names, standing on its own: it begins with a capital. */
export const reportOf = (text: string): string =>
  spaced(splitNarration(text).body).replace(/\p{L}/u, (letter) => letter.toUpperCase());

const NOTE =
  /^\(?(?:(?:этот|тот|данный)(?: же)? хадис|в (?:этой|другой|данной|одной из) верси|(?:this|the same|the above|a(?: similar)?) (?:hadith|hadlth|tradition))/i;

/**
 * Not a hadith of its own but a word on another one: "This hadith is like the
 * one before, but…". In its book it stands after that one; alone it says nothing.
 */
export const isNote = (text: string): boolean => NOTE.test(text);

/**
 * The words said in it, from the first quotation mark on: the meaning beside the
 * Arabic being learned, which is cut at the same place (`hadithMatn`).
 */
export function spokenPart(text: string): string {
  const start = text.search(/[«“"]/);
  return start > 0 && start <= text.length * 0.8 ? text.slice(start) : text;
}
