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
  /** How it is asked about, in the three languages: the start of a word. */
  asked: RegExp;
  /** Surah and ayah. */
  ayahs: readonly (readonly [number, number])[];
  /** Stems to look for in the hadiths. */
  hadithRu: readonly string[];
  hadithEn: readonly string[];
}

export const SUBJECTS: readonly Subject[] = [
  {
    id: 'anger',
    titleRu: 'Гнев',
    titleKy: 'Ачуу',
    titleEn: 'Anger',
    asked: /^(гнев|злит|злюсь|злост|злой|ярост|раздраж|бесит|ссор|ачуу|каар|anger|angry|rage)/,
    ayahs: [
      [3, 134],
      [42, 37],
      [41, 34],
      [7, 199],
      [7, 200],
    ],
    hadithRu: ['гневайся', 'гнева'],
    hadithEn: ['angry', 'anger'],
  },
  {
    id: 'sorrow',
    titleRu: 'Печаль и трудности',
    titleKy: 'Кайгы жана кыйынчылык',
    titleEn: 'Sorrow and hardship',
    asked:
      /^(груст|печал|тоск|депресс|уныни|плохо$|тяжело|трудно|горе$|горя$|несчаст|плачу|кайгы|капа|муң|кыйын|sad|sorrow|grief|depress|hardship)/,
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
  },
  {
    id: 'fear',
    titleRu: 'Тревога и страх',
    titleKy: 'Коркуу жана тынчсыздануу',
    titleEn: 'Worry and fear',
    asked:
      /^(тревог|тревож|страшно|страх|боюсь|пережива|волну|паник|беспоко|корк|тынчсыз|worr|anxi|afraid|scared|fear)/,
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
  },
  {
    id: 'alone',
    titleRu: 'Одиночество',
    titleKy: 'Жалгыздык',
    titleEn: 'Loneliness',
    asked: /^(одинок|одиноч|один$|одна$|жалгыз|lonel|alone)/,
    ayahs: [
      [2, 186],
      [50, 16],
      [57, 4],
      [93, 3],
      [9, 40],
    ],
    hadithRu: ['поминает меня'],
    hadithEn: ['remembers me'],
  },
  {
    id: 'hope',
    titleRu: 'Надежда после греха',
    titleKy: 'Күнөөдөн кийинки үмүт',
    titleEn: 'Hope after sin',
    asked: /^(отчаян|надежд|согреш|үмүт|despair|hope|sinned)/,
    ayahs: [
      [39, 53],
      [4, 110],
      [25, 70],
      [3, 135],
      [12, 87],
    ],
    hadithRu: ['покаяни'],
    hadithEn: ['repentance'],
  },
  {
    id: 'thanks',
    titleRu: 'Благодарность',
    titleKy: 'Шүгүр',
    titleEn: 'Gratitude',
    asked: /^(благодар|шүгүр|шукур|gratitud|grateful|thank)/,
    ayahs: [
      [14, 7],
      [2, 152],
      [31, 12],
      [16, 18],
      [27, 40],
    ],
    hadithRu: ['благодар'],
    hadithEn: ['thank', 'grateful'],
  },
  {
    id: 'trust',
    titleRu: 'Упование на Аллаха',
    titleKy: 'Аллахка тобокел',
    titleEn: 'Trust in Allah',
    asked: /^(упова|таваккул|тавакул|тобокел|tawakkul|reliance)/,
    ayahs: [
      [65, 3],
      [3, 159],
      [8, 2],
      [9, 51],
      [33, 3],
    ],
    hadithRu: ['упова'],
    hadithEn: ['trust in allah', 'rely'],
  },
  {
    id: 'illness',
    titleRu: 'Болезнь и исцеление',
    titleKy: 'Оору жана шыпаа',
    titleEn: 'Illness and healing',
    asked:
      /^(болезн|болею|болеет|болен|больн|исцел|лечен|оору|шыпаа|ill|illness|sick|heal|disease)/,
    ayahs: [
      [26, 80],
      [17, 82],
      [10, 57],
      [21, 83],
      [21, 84],
    ],
    hadithRu: ['болезн', 'исцел'],
    hadithEn: ['disease', 'illness'],
  },
  {
    id: 'debt',
    titleRu: 'Долги и торговля',
    titleKy: 'Карыз жана соода',
    titleEn: 'Debt and trade',
    asked:
      /^(долг$|долга$|долги$|долгах$|должник|торгов|бизнес|заработ|карыз|соода|debt|loan|trade|business)/,
    ayahs: [
      [2, 280],
      [2, 282],
      [4, 29],
      [83, 1],
      [2, 275],
    ],
    hadithRu: ['долг', 'должник'],
    hadithEn: ['debt'],
  },
  {
    id: 'envy',
    titleRu: 'Зависть',
    titleKy: 'Көралбастык',
    titleEn: 'Envy',
    asked: /^(завист|завид|сглаз|көралбас|көрө|envy|envious|jealous)/,
    ayahs: [
      [113, 5],
      [4, 32],
      [4, 54],
      [59, 10],
    ],
    hadithRu: ['завист', 'завид'],
    hadithEn: ['envy', 'jealous'],
  },
  {
    id: 'backbiting',
    titleRu: 'Сплетни и насмешки',
    titleKy: 'Ушак жана шылдың',
    titleEn: 'Backbiting and mockery',
    asked:
      /^(сплетн|злослов|клевет|насмешк|насмеха|оскорбл|гыйбат|ушак|шылдың|backbit|gossip|slander|mock)/,
    ayahs: [
      [49, 11],
      [49, 12],
      [104, 1],
      [24, 19],
    ],
    hadithRu: ['злослов', 'сплетн'],
    hadithEn: ['backbit', 'slander'],
  },
  {
    id: 'truth',
    titleRu: 'Правда и ложь',
    titleKy: 'Чындык жана жалган',
    titleEn: 'Truth and lies',
    asked:
      /^(ложь|лжи$|ложью|врать|вранье|обман|честн|правдив|жалган|чындык|калп|lie$|lies$|lying|honest|truthful)/,
    ayahs: [
      [9, 119],
      [33, 70],
      [22, 30],
      [2, 42],
      [17, 36],
    ],
    hadithRu: ['правдив', 'ложь'],
    hadithEn: ['truthful', 'lie'],
  },
  {
    id: 'pride',
    titleRu: 'Высокомерие и скромность',
    titleKy: 'Текебердик жана жөнөкөйлүк',
    titleEn: 'Pride and humility',
    asked: /^(высокомер|гордын|гордост|скромн|текебер|жөнөкөй|pride|arrogan|humble|humility)/,
    ayahs: [
      [31, 18],
      [31, 19],
      [17, 37],
      [25, 63],
    ],
    hadithRu: ['высокомер', 'гордын'],
    hadithEn: ['pride', 'arrogan'],
  },
  {
    id: 'divorce',
    titleRu: 'Развод и примирение',
    titleKy: 'Ажырашуу жана элдешүү',
    titleEn: 'Divorce and making peace',
    asked: /^(развод|развест|разведен|ажыраш|талак|divorc)/,
    ayahs: [
      [2, 229],
      [2, 231],
      [4, 35],
      [4, 128],
      [65, 1],
    ],
    hadithRu: ['развод'],
    hadithEn: ['divorce'],
  },
];

/** The subject a question is about, by any of its words. */
export function subjectOf(words: readonly string[]): Subject | undefined {
  return SUBJECTS.find((subject) => words.some((word) => subject.asked.test(word)));
}
