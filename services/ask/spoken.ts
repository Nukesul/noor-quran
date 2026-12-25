import type { AppLanguage } from '../../locales/types';
import { fold } from './fold';

/** Words that give the language of a question away: the small ones, and those of faith that differ. */
const TELLING: Record<AppLanguage, string> = {
  ky:
    'эмне эмнеге эмнени эмнеден эмнелер кантип кандай канча канчада канчага качан качанга кайда кайдан кайсы ким кимге кимди кимдин кимдер кимиси ' +
    'болобу болбойбу болот болбойт болсо болсом болбосо болгон болом болду керек керекпи керекпиз барбы бар жокпу жок менен учун тууралуу жонундо деген деп дейт ' +
    'кылам кылса кылсам кылуу кылат кылабыз кылып кылды кылдым кылынат окуйм окуса окусам окуу окулат окуган окуганда окубай окубаса айтам айтса айтуу айтылат айтышат ' +
    'мен мени мага менин сен сага сенин сиз сизге сиздин биз бизге биздин анын алар ошол бул ушул жана эле эмес эмеспи тез жакшы жаман ' +
    'калдым калса калсам калат барсам барса баруу барат берет берсе берсем алса алсам алуу алат албайм жатам жатат турат келет келсе кийин чейин мурун мурда ' +
    'аял эркек кыз кызым бала балам балдар баланын энем апам куйоом аялым кудай тамак ичсе жесе ичет куноо тамеки арак чочко эт ' +
    'саламатсызбы саламатсынбы кандайсын кандайсыз кимсин кимсиз рахмат жардам убакыт убактысы калды билбейм каалайм ' +
    'орозо орозодо даарат дуба суро зекет садага ажылык ажыга кыбыла мечит мечитте мечитке жума жумага ыйман пайгамбар пайгамбарыбыз периште бейиш тозок тозокко багымдат бешим куптан айыз айызда ' +
    'намазда намазга намазды намаздын исламда исламдын куранды куранда аллахтын ата эне эненин бир эки беш жети токсон бирок ишенем учурунда убагында',
  ru:
    'что чтобы чего чему как какой какая какие какое каком какую можно нельзя ли когда где куда откуда почему зачем сколько кто кому кого чей чем ' +
    'и в во на не ни я мне меня мой моя мои мою моего моей если для от до после перед при по из к ко у с со за о об про или но а бы ' +
    'нужно надо это этот эта такое такой такая ты вы мы он она они его ее их есть быть буду был была было будет муж мужа жена жену жены мама папа сын дочь дети ' +
    'делать сделать читать читают говорят говорить сказать хочу могу может могут должен должна расскажи скажи помоги привет спасибо здравствуйте',
  en:
    'what how is are am can may the a an when where why who whom which do does did i my me to in on of for and or not no it if be with about should must have has was will you your ' +
    'hello hi thanks thank tell',
};
const WORDS = (Object.keys(TELLING) as AppLanguage[]).map(
  (language) => [language, new Set(fold(TELLING[language]).split(' '))] as const,
);
/** Endings only Kyrgyz words have: "бузулабы", "жетпейт", "балдары", "кыяматтын", "чыгып", "окуу". */
const KYRGYZ_ENDING =
  /^(?:.{3,}(?:[аылнрзмй]бы|[еилнрзмй]би|[оулнрзмй]бу|[пбтдлрнк][аео]йт|[лдт][ао]р(?:ы|ды|дын|га|дан)|[лдт]ер(?:и|ди|дин|ге|ден)|[дтн][ыу]н)|.{2,}(?:[ыю]п|[аеоуи]йм|[ую]у|оо|ээ))$/;

/**
 * The language a question is written in, so that the answer comes in the same:
 * a phone is often in Russian, and its owner asks in Kyrgyz. `own`, the app's
 * language, where the words do not tell: "намаз" is said in both.
 */
export function languageOf(question: string, own: AppLanguage): AppLanguage {
  if (/[өүң]/i.test(question)) return 'ky';
  const words = fold(question).split(' ');
  let best = own;
  let most = 0;
  for (const [language, telling] of WORDS) {
    const heard = words.filter(
      (word) => telling.has(word) || (language === 'ky' && KYRGYZ_ENDING.test(word)),
    ).length;
    if (heard > most || (heard === most && language === own)) {
      best = heard === 0 ? own : language;
      most = heard;
    }
  }
  return best;
}
