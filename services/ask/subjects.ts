import type { HadithRef } from '../../constants/searchTopics';
import { hear } from './fold';

/**
 * What people come with in their own words — anger, sorrow, a debt — and the
 * ayahs that speak of it, by number. A word search cannot find these: the ayah
 * of comfort does not say "I feel sad". Only places are named here; the text is
 * always the app's own.
 */
export interface Subject {
  id: string;
  titleRu: string;
  titleKy: string;
  titleEn: string;
  /**
   * How it is asked about, in the three languages: see `hear` in fold.ts. None
   * for those only found by "who is…", "what is…": see understand.ts.
   */
  asked?: string;
  /** Surah and ayah. */
  ayahs: readonly (readonly [number, number])[];
  /** Stems to look for in the hadiths. */
  hadithRu: readonly string[];
  hadithEn: readonly string[];
  /** The hadiths it is known by: they go first. */
  known: readonly HadithRef[];
}

export const SUBJECTS: readonly Subject[] = [
  {
    id: 'allah',
    titleRu: 'Аллах',
    titleKy: 'Аллах',
    titleEn: 'Allah',
    ayahs: [
      [112, 1],
      [112, 2],
      [112, 3],
      [112, 4],
      [2, 255],
      [59, 22],
      [59, 23],
      [59, 24],
    ],
    hadithRu: ['девяносто девять имен'],
    hadithEn: ['ninety-nine names'],
    known: [
      ['bukhari', 2736],
      ['bukhari', 7405],
      ['bukhari', 7376],
    ],
  },
  {
    id: 'islam',
    titleRu: 'Ислам',
    titleKy: 'Ислам',
    titleEn: 'Islam',
    ayahs: [
      [3, 19],
      [2, 177],
      [5, 3],
      [51, 56],
    ],
    hadithRu: ['ислам основан', 'ислам зиждется'],
    hadithEn: ['islam is based', 'principles of islam'],
    known: [
      ['bukhari', 8],
      ['bukhari', 50],
      ['bukhari', 39],
    ],
  },
  {
    id: 'prophet',
    titleRu: 'Пророк Мухаммад',
    titleKy: 'Мухаммад пайгамбар',
    titleEn: 'The Prophet Muhammad',
    ayahs: [
      [33, 40],
      [21, 107],
      [33, 21],
      [48, 29],
      [68, 4],
    ],
    hadithRu: ['нравственн', '=нрав', '=нрава', '=нравом', 'по своему характеру'],
    hadithEn: ['=character', 'handsomest', 'best manners'],
    known: [
      ['bukhari', 3560],
      ['bukhari', 6203],
      ['bukhari', 3559],
    ],
  },
  {
    id: 'tired',
    titleRu: 'Усталость',
    titleKy: 'Чарчоо',
    titleEn: 'Being tired',
    asked:
      'устал|устала|устали|усталост*|нет сил|сил нет|выгорани*|выгорел*|измотан*|чарча*|алым жок|күчүм жок|tired|exhaust*|burnout|burned out',
    ayahs: [
      [2, 286],
      [94, 5],
      [2, 153],
      [94, 6],
      [25, 47],
    ],
    hadithRu: ['на тебя право', 'облегча'],
    hadithEn: ['right on you', 'right over you'],
    known: [
      ['bukhari', 1975],
      ['bukhari', 39],
    ],
  },
  {
    id: 'anger',
    titleRu: 'Гнев',
    titleKy: 'Ачуу',
    titleEn: 'Anger',
    asked:
      'гнев*|злит*|злюсь|злиться|злост*|злой|злая|ярост*|раздраж*|бесит|бешусь|ссор*|ачуу*|каар*|кыжыр*|anger|angry|rage|temper',
    ayahs: [
      [3, 134],
      [42, 37],
      [41, 34],
      [7, 199],
      [7, 200],
    ],
    hadithRu: ['гневайся', 'гнева'],
    hadithEn: ['angry', 'anger'],
    known: [
      ['bukhari', 6116],
      ['bukhari', 6114],
    ],
  },
  {
    id: 'sorrow',
    titleRu: 'Печаль и трудности',
    titleKy: 'Кайгы жана кыйынчылык',
    titleEn: 'Sorrow and hardship',
    asked:
      'кыйнал*|кыйын болуп*|оор болуп*|груст*|печал*|тоск*|депресс*|уныни*|плохо|тяжело|трудно|трудност*|горе|горя|несчаст*|плачу|душа болит|на душе|кайгы*|чөгүп*|капа|капамын|муң|муңдуу*|муңай*|муңкан*|кыйын*|көңүлүм чөк*|көңүлүм жок|жүрөгүм ооруп*|sad|sadness|sorrow*|grief|depress*|hardship*|unhappy|crying',
    ayahs: [
      [94, 5],
      [94, 6],
      [2, 286],
      [13, 28],
      [3, 139],
      [12, 86],
      [2, 155],
      [2, 156],
    ],
    hadithRu: ['печал', 'скорб'],
    hadithEn: ['sorrow', 'grief'],
    known: [
      ['bukhari', 5642],
      ['muslim', 7500],
      ['bukhari', 6345],
    ],
  },
  {
    id: 'fear',
    titleRu: 'Тревога и страх',
    titleKy: 'Коркуу жана тынчсыздануу',
    titleEn: 'Worry and fear',
    asked:
      'тревог*|тревож*|страшно|страх*|боюсь|боится|пережива*|волну*|паник*|беспоко*|корк*|тынчсыз*|worr*|anxi*|afraid|scared|fear*',
    ayahs: [
      [13, 28],
      [65, 3],
      [9, 51],
      [3, 173],
      [10, 62],
      [20, 46],
    ],
    hadithRu: ['тревог', 'беспоко'],
    hadithEn: ['worry', 'anxiety'],
    known: [
      ['bukhari', 6369],
      ['bukhari', 6345],
    ],
  },
  {
    id: 'alone',
    titleRu: 'Одиночество',
    titleKy: 'Жалгыздык',
    titleEn: 'Loneliness',
    asked:
      'никто … не понимает|никому … не нуж*|эч ким … түшүнбө*|эч кимге керек эмес*|nobody understands|одинок*|одиноч*|я один|я одна|совсем один|совсем одна|остался один|осталась одна|жалгыз*|lonel*|alone',
    ayahs: [
      [2, 186],
      [50, 16],
      [57, 4],
      [93, 3],
      [9, 40],
    ],
    hadithRu: ['поминает меня'],
    hadithEn: ['remembers me'],
    known: [['bukhari', 7405]],
  },
  {
    id: 'hope',
    titleRu: 'Надежда после греха',
    titleKy: 'Күнөөдөн кийинки үмүт',
    titleEn: 'Hope after sin',
    asked:
      'отчаян*|отчаял*|надежд*|согреш*|нагреш*|грешник*|грешу|грех|грехи|грехов|үмүт*|күнөө*|despair*|hope*|sinned|sins|sinner',
    ayahs: [
      [39, 53],
      [4, 110],
      [25, 70],
      [3, 135],
      [12, 87],
    ],
    hadithRu: ['простятся', 'прощает грех', 'покаяни', 'милосерди'],
    hadithEn: ['sins will be forgiven', 'forgives sins', 'repentance', 'mercy'],
    known: [
      ['bukhari', 7507],
      ['bukhari', 6309],
      ['muslim', 6965],
    ],
  },
  {
    id: 'thanks',
    titleRu: 'Благодарность',
    titleKy: 'Шүгүр',
    titleEn: 'Gratitude',
    asked:
      'благодарн*|благодарить|благодарит*|шүгүр*|шукур*|gratitud*|grateful|thankful*|thank allah',
    ayahs: [
      [14, 7],
      [2, 152],
      [31, 12],
      [16, 18],
      [27, 40],
    ],
    hadithRu: ['благодарн', 'благодарит', '=благодарность', '=благодарю'],
    hadithEn: ['thank', 'grateful'],
    known: [
      ['bukhari', 4836],
      ['bukhari', 6490],
    ],
  },
  {
    id: 'trust',
    titleRu: 'Упование на Аллаха',
    titleKy: 'Аллахка тобокел',
    titleEn: 'Trust in Allah',
    asked: 'упова*|таваккул*|тавакул*|тобокел*|tawakkul*|reliance|trust in allah',
    ayahs: [
      [65, 3],
      [3, 159],
      [8, 2],
      [9, 51],
      [33, 3],
    ],
    hadithRu: ['упова'],
    hadithEn: ['trust in allah', 'trust in their lord', 'trust in him'],
    known: [
      ['bukhari', 6472],
      ['muslim', 6774],
    ],
  },
  {
    id: 'illness',
    titleRu: 'Болезнь и исцеление',
    titleKy: 'Оору жана шыпаа',
    titleEn: 'Illness and healing',
    asked:
      'рак|раком|онколог*|опухол*|диагноз*|cancer|tumor*|болезн*|болею|болеет|болел*|болен|больна|больн*|исцел*|лечен*|лечит*|здоровь*|оору*|шыпаа*|ден соолук*|ден соолугу*|ill|illness|sick*|heal*|disease*|health',
    ayahs: [
      [26, 80],
      [17, 82],
      [10, 57],
      [21, 83],
      [21, 84],
    ],
    hadithRu: ['болезн', 'исцел'],
    hadithEn: ['disease', 'illness'],
    known: [
      ['bukhari', 5678],
      ['bukhari', 5675],
      ['bukhari', 5642],
    ],
  },
  {
    id: 'debt',
    titleRu: 'Долги и торговля',
    titleKy: 'Карыз жана соода',
    titleEn: 'Debt and trade',
    asked:
      'долг|долга|долги|долгах|долгов|в долг|должник*|торгов*|карыз*|соода*|debt*|loan*|trade|trading',
    ayahs: [
      [2, 280],
      [2, 282],
      [4, 29],
      [83, 1],
      [2, 275],
    ],
    hadithRu: ['долг', 'должник'],
    hadithEn: ['debt'],
    known: [
      ['bukhari', 2387],
      ['bukhari', 2076],
    ],
  },
  {
    id: 'envy',
    titleRu: 'Зависть',
    titleKy: 'Көралбастык',
    titleEn: 'Envy',
    asked:
      'завист*|завид*|ревн*|көралбас*|көрө албас*|ичи тар*|кызганч*|кызганып|envy|envious|jealous*',
    ayahs: [
      [113, 5],
      [4, 32],
      [4, 54],
      [59, 10],
    ],
    hadithRu: ['завист', 'завид'],
    hadithEn: ['envy', 'jealous'],
    known: [
      ['bukhari', 6064],
      ['bukhari', 5025],
    ],
  },
  {
    id: 'backbiting',
    titleRu: 'Сплетни и насмешки',
    titleKy: 'Ушак жана шылдың',
    titleEn: 'Backbiting and mockery',
    asked:
      'сплетн*|злослов*|клевет*|насмешк*|насмеха*|оскорбл*|обзыва*|сквернослов*|материть*|гыйбат*|гыбат*|ушак*|шылдың*|сөгүн*|сөгүш*|backbit*|gossip*|slander*|mock*|swear*',
    ayahs: [
      [49, 11],
      [49, 12],
      [104, 1],
      [24, 19],
    ],
    hadithRu: ['злослов', 'сплетн'],
    hadithEn: ['backbit', 'slander'],
    known: [
      ['muslim', 6593],
      ['bukhari', 6056],
      ['bukhari', 6018],
    ],
  },
  {
    id: 'truth',
    titleRu: 'Правда и ложь',
    titleKy: 'Чындык жана жалган',
    titleEn: 'Truth and lies',
    asked:
      'ложь|лжи|ложью|лгать|врать|врет|вру|вранье|обман*|честн*|правдив*|жалган*|чындык*|калп*|алдамчы*|lie|lies|lying|liar*|honest*|truthful*',
    ayahs: [
      [9, 119],
      [33, 70],
      [22, 30],
      [2, 42],
      [17, 36],
    ],
    hadithRu: ['правдив', 'ложь'],
    hadithEn: ['truthful', 'lie'],
    known: [
      ['bukhari', 6094],
      ['bukhari', 33],
    ],
  },
  {
    id: 'pride',
    titleRu: 'Высокомерие и скромность',
    titleKy: 'Текебердик жана жөнөкөйлүк',
    titleEn: 'Pride and humility',
    asked:
      'высокомер*|гордын*|гордост*|скромн*|текебер*|жөнөкөй*|pride|proud|arrogan*|humble|humility',
    ayahs: [
      [31, 18],
      [31, 19],
      [17, 37],
      [25, 63],
    ],
    hadithRu: ['высокомер', 'гордын'],
    hadithEn: ['pride', 'arrogan'],
    known: [
      ['muslim', 6592],
      ['muslim', 267],
    ],
  },
  {
    id: 'divorce',
    titleRu: 'Развод и примирение',
    titleKy: 'Ажырашуу жана элдешүү',
    titleEn: 'Divorce and making peace',
    asked: 'развод*|развест*|развел*|разведен*|разводит*|ажыраш*|талак*|divorc*',
    ayahs: [
      [2, 229],
      [2, 231],
      [4, 35],
      [4, 128],
      [65, 1],
    ],
    hadithRu: ['развод'],
    hadithEn: ['divorce'],
    known: [
      ['bukhari', 5186],
      ['bukhari', 2692],
    ],
  },
  {
    id: 'study',
    titleRu: 'Учёба и экзамены',
    titleKy: 'Окуу жана сынак',
    titleEn: 'Studies and exams',
    asked:
      'экзамен*|учеба|учебу|учебе|учебой|учусь|учиться|школ*|универ*|сесси*|сынак*|окуудагы|окуум*|мектеп*|exam*|school|studies|studying|university',
    ayahs: [
      [20, 114],
      [20, 25],
      [20, 26],
      [53, 39],
      [58, 11],
      [39, 9],
    ],
    hadithRu: ['знани'],
    hadithEn: ['knowledge'],
    known: [
      ['bukhari', 71],
      ['bukhari', 5027],
      ['muslim', 6774],
    ],
  },
  {
    id: 'work',
    titleRu: 'Работа и заработок',
    titleKy: 'Жумуш жана тапкан киреше',
    titleEn: 'Work and earning',
    asked:
      'работ*|бизнес*|заработ*|зарплат*|карьер*|уволил*|уволен*|увольн*|начальник*|трудит*|безработ*|лень|ленюсь|ленив*|жумуш*|иштейм|иштеп*|айлык*|эмгек*|жалкоо*|work|job|career|salary|business|unemployed|earn*|lazy|laziness',
    ayahs: [
      [62, 10],
      [53, 39],
      [65, 3],
      [4, 29],
      [73, 20],
    ],
    hadithRu: ['трудом своих рук', 'заработ', 'зарабатыв'],
    hadithEn: ['his own hands', 'earned by', 'earning'],
    known: [
      ['bukhari', 2072],
      ['bukhari', 1470],
      ['bukhari', 2079],
    ],
  },
  {
    id: 'wealth',
    titleRu: 'Деньги и достаток',
    titleKy: 'Акча жана байлык',
    titleEn: 'Money and provision',
    asked:
      'деньг*|денег|деньжат|богат*|бедност*|бедный|бедным|бедняк*|нищ*|имуществ*|удел|ризк*|акча*|байлык*|бай бол*|кедей*|жарды*|мал дүйнө*|дүйнө мүлк*|ырыскы*|rizq|money|wealth*|rich|poor|poverty|provision',
    ayahs: [
      [65, 3],
      [63, 9],
      [17, 26],
      [17, 27],
      [14, 7],
      [28, 77],
    ],
    hadithRu: ['богатств', 'бедност'],
    hadithEn: ['wealth', 'riches'],
    known: [
      ['bukhari', 6446],
      ['bukhari', 6490],
    ],
  },
  {
    id: 'children',
    titleRu: 'Дети и воспитание',
    titleKy: 'Балдар жана тарбия',
    titleEn: 'Children and raising them',
    asked:
      'дети|детей|детям|детьми|детях|ребенок|ребенка|ребенку|ребенком|воспит*|сын|сына|сыну|дочь|дочка|дочери|подрост*|бала|балам|балдар*|баланы|балага|баламды|баласы*|уул|уулум*|кызым*|тарбия*|child|children|kids|kid|raising|upbringing|son|daughter',
    ayahs: [
      [25, 74],
      [31, 13],
      [31, 17],
      [66, 6],
      [31, 18],
      [17, 31],
    ],
    hadithRu: ['к детям', 'своих детей'],
    hadithEn: ['your children', 'children'],
    known: [
      ['bukhari', 5997],
      ['bukhari', 5998],
      ['bukhari', 893],
    ],
  },
  {
    id: 'neighbour',
    titleRu: 'Соседи',
    titleKy: 'Кошуналар',
    titleEn: 'Neighbours',
    asked: 'сосед*|коңшу*|кошуна*|neighbo*',
    ayahs: [
      [4, 36],
      [107, 7],
    ],
    hadithRu: ['сосед'],
    hadithEn: ['neighbor', 'neighbour'],
    known: [
      ['bukhari', 6014],
      ['bukhari', 6016],
      ['bukhari', 6018],
    ],
  },
  {
    id: 'love',
    titleRu: 'Любовь',
    titleKy: 'Сүйүү',
    titleEn: 'Love',
    asked:
      'любовь|любви|любовью|любить|люблю|любим|любит|влюб*|сүйүү*|сүйөм|сүйүп*|сүйгөн*|махабат*|love|loving|in love',
    ayahs: [
      [30, 21],
      [2, 165],
      [3, 31],
      [19, 96],
    ],
    hadithRu: ['любов', 'любит'],
    hadithEn: ['love'],
    known: [
      ['bukhari', 13],
      ['bukhari', 6171],
      ['bukhari', 3209],
    ],
  },
  {
    id: 'friends',
    titleRu: 'Дружба',
    titleKy: 'Достук',
    titleEn: 'Friendship',
    asked:
      'друг|друга|другом|друзья|друзей|друзьям|друзьями|дружб*|дружит*|подруг*|дос|досум*|достор*|достук*|курбу*|friend*',
    ayahs: [
      [49, 10],
      [43, 67],
      [18, 28],
      [9, 119],
    ],
    // Not the bare "друг": "другой" and "друг друга" begin with it too.
    hadithRu: ['=друзья', '=друзей', '=другом', '=друзьями', 'дружб', 'товарищ'],
    hadithEn: ['friend', 'good companion'],
    known: [
      ['bukhari', 2101],
      ['bukhari', 6077],
      ['bukhari', 13],
    ],
  },
];

const BY_ID = new Map(SUBJECTS.map((subject) => [subject.id, subject]));
export const subjectById = (id: string): Subject | undefined => BY_ID.get(id);

let heard: { subject: Subject; test: RegExp }[] | null = null;

/** The subject a question is about; `line` is folded and padded with spaces. */
export function subjectOf(line: string): Subject | undefined {
  // The patterns are made on the first question, not while the app starts.
  heard ??= SUBJECTS.flatMap((subject) =>
    subject.asked === undefined ? [] : [{ subject, test: hear(subject.asked) }],
  );
  return heard.find(({ test }) => test.test(line))?.subject;
}
