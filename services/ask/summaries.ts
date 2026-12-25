/**
 * A short answer in words, before the ayahs themselves. Each only retells the
 * ayahs it names, in brackets after the thought; they stand first under it, so
 * anyone can check. Nothing here is a ruling. Written by the app, not by a
 * scholar, and the screen says so.
 *
 * Import-free, so tests can load it directly: they check every place named.
 */
export interface Summary {
  /** The ayahs retold, surah and ayah: shown first. */
  ayahs: readonly (readonly [number, number])[];
  ru: string;
  ky: string;
  en: string;
}

/** By the id of a subject (subjects.ts) or a topic (searchTopics.ts). */
export const SUMMARIES: Readonly<Record<string, Summary>> = {
  allah: {
    ayahs: [
      [112, 1],
      [112, 3],
      [112, 4],
      [2, 255],
      [59, 22],
    ],
    ru: 'Аллах — Единый Бог (112:1). Он не родил и не был рождён (112:3), и нет никого равного Ему (112:4). Нет божества, кроме Него, Живого (2:255), Милостивого и Милосердного (59:22).',
    ky: 'Аллах — жалгыз Кудай (112:1). Ал туулган да, төрөгөн да эмес (112:3), Ага тең келер эч ким жок (112:4). Андан башка кудай жок, Ал — Тирүү (2:255), Ырайымдуу жана Мээримдүү (59:22).',
    en: 'Allah is the One God (112:1). He neither begets nor is born (112:3), and no one is equal to Him (112:4). There is no god but Him, the Living (2:255), the Gracious, the Merciful (59:22).',
  },
  islam: {
    ayahs: [
      [3, 19],
      [2, 177],
    ],
    ru: 'Ислам — это покорность одному Аллаху; Коран называет его религией у Аллаха (3:19). Это вера и дела вместе: верить в Аллаха и Последний день, помогать нуждающимся, совершать намаз, выплачивать закят, держать слово (2:177). Пять столпов названы в хадисе: Сахих аль-Бухари, № 8.',
    ky: 'Ислам — жалгыз Аллахка моюн сунуу; Куран аны Аллахтын алдындагы дин деп атайт (3:19). Бул ыйман менен амал чогуу: Аллахка жана Акырет күнүнө ишенүү, муктажга жардам берүү, намаз окуу, зекет берүү, сөзгө туруу (2:177). Беш парзы хадисте айтылган: Сахих аль-Бухари, № 8.',
    en: 'Islam is submission to Allah alone; the Quran calls it the religion with Allah (3:19). It is faith and deeds together: to believe in Allah and the Last Day, help those in need, pray, give zakat, keep one’s word (2:177). Its five pillars are named in a hadith: Sahih al-Bukhari, no. 8.',
  },
  prophet: {
    ayahs: [
      [33, 40],
      [21, 107],
      [33, 21],
    ],
    ru: 'Мухаммад, мир ему, — Посланник Аллаха и последний из пророков (33:40). Он послан как милость к мирам (21:107), и в нём прекрасный пример для верующих (33:21).',
    ky: 'Мухаммад, ага салам болсун, — Аллахтын Элчиси жана пайгамбарлардын акыркысы (33:40). Ал ааламдарга ырайым катары жиберилген (21:107), момундар үчүн анда эң жакшы үлгү бар (33:21).',
    en: 'Muhammad, peace be upon him, is the Messenger of Allah and the last of the prophets (33:40). He was sent as a mercy to the worlds (21:107), and in him is an excellent example for believers (33:21).',
  },
  anger: {
    ayahs: [
      [3, 134],
      [41, 34],
      [7, 200],
    ],
    ru: 'Коран хвалит тех, кто сдерживает гнев и прощает людей (3:134), и учит отвечать на зло тем, что лучше: враг может стать близким (41:34). Если гнев подталкивает к плохому, просите защиты у Аллаха (7:200).',
    ky: 'Куран ачуусун басып, адамдарды кечиргендерди мактайт (3:134) жана жамандыкка жакшылык менен жооп берүүгө үйрөтөт: душман жакын досуңа айланышы мүмкүн (41:34). Ачуу жамандыкка түртсө, Аллахтан коргоо сураңыз (7:200).',
    en: 'The Quran praises those who hold back their anger and forgive people (3:134), and teaches to answer evil with what is better: an enemy may become a close friend (41:34). When anger pushes you to wrong, ask Allah for protection (7:200).',
  },
  sorrow: {
    ayahs: [
      [94, 5],
      [2, 286],
      [13, 28],
    ],
    ru: 'Мне жаль, что вам тяжело. Коран обещает: за тягостью приходит облегчение (94:5). Аллах не возлагает на человека больше, чем он может вынести (2:286), а сердца утешаются Его поминанием (13:28). Не оставайтесь с этим наедине: поговорите с близким человеком или врачом.',
    ky: 'Сизге оор болуп жатканына өкүнөм. Куран убада кылат: кыйынчылыктан кийин жеңилдик келет (94:5). Аллах адамга көтөрө албаган жүктү жүктөбөйт (2:286), жүрөктөр Аны эскерүү менен тынчтанат (13:28). Муну менен жалгыз калбаңыз: жакын адамыңыз же дарыгер менен сүйлөшүңүз.',
    en: 'I am sorry it is hard for you. The Quran promises: with hardship comes ease (94:5). Allah does not burden anyone beyond what they can bear (2:286), and hearts find comfort in remembering Him (13:28). Do not stay alone with it: talk to someone close or to a doctor.',
  },
  fear: {
    ayahs: [
      [13, 28],
      [65, 3],
      [9, 51],
    ],
    ru: 'Когда тревожно, Коран напоминает: сердца утешаются поминанием Аллаха (13:28). Кто уповает на Него, тому Его достаточно (65:3), и случится только то, что Им предписано (9:51).',
    ky: 'Тынчсызданганда Куран эскертет: жүрөктөр Аллахты эскерүү менен тынчтанат (13:28). Ким Ага тобокел кылса, ага Аллах жетиштүү (65:3), бизге Ал жазганы гана болот (9:51).',
    en: 'When you are worried, the Quran reminds: hearts find comfort in the remembrance of Allah (13:28). He is enough for whoever relies on Him (65:3), and only what He has decreed will happen (9:51).',
  },
  alone: {
    ayahs: [
      [50, 16],
      [2, 186],
      [93, 3],
    ],
    ru: 'Вы не одни. Аллах ближе к человеку, чем яремная вена (50:16), и отвечает тому, кто взывает к Нему (2:186). Пророку, мир ему, в трудное время было сказано: «Не покинул тебя твой Господь» (93:3).',
    ky: 'Сиз жалгыз эмессиз. Аллах адамга күрөө тамырынан да жакын (50:16) жана Ага жалбаргандын дубасына жооп берет (2:186). Пайгамбарга, ага салам болсун, оор учурда Рабби аны таштабаганы айтылган (93:3).',
    en: 'You are not alone. Allah is closer to a person than the jugular vein (50:16), and He answers whoever calls on Him (2:186). The Prophet, peace be upon him, was told in a hard time that his Lord had not left him (93:3).',
  },
  hope: {
    ayahs: [
      [39, 53],
      [25, 70],
    ],
    ru: 'Не отчаивайтесь: Аллах прощает грехи (39:53). Кто раскаялся, уверовал и поступает праведно, тому Он заменит злые дела добрыми (25:70).',
    ky: 'Үмүтүңүздү үзбөңүз: Аллах күнөөлөрдү кечирет (39:53). Ким тообо кылып, ыйман келтирип, жакшы иш кылса, Аллах анын жаман иштерин жакшылыкка алмаштырат (25:70).',
    en: 'Do not despair: Allah forgives sins (39:53). Whoever repents, believes and does good, He will replace their bad deeds with good ones (25:70).',
  },
  thanks: {
    ayahs: [
      [14, 7],
      [2, 152],
    ],
    ru: 'Аллах обещает благодарным дать ещё больше (14:7) и велит помнить о Нём и благодарить Его (2:152).',
    ky: 'Аллах шүгүр кылгандарга дагы көбүрөөк берүүнү убада кылат (14:7), Өзүн эскерүүгө жана Ага шүгүр кылууга буюрат (2:152).',
    en: 'Allah promises to give more to the grateful (14:7), and tells us to remember Him and thank Him (2:152).',
  },
  trust: {
    ayahs: [
      [3, 159],
      [65, 3],
    ],
    ru: 'Сначала совет и решение, потом упование на Аллаха: Он любит уповающих (3:159). Кто уповает на Него, тому Его достаточно (65:3).',
    ky: 'Алгач кеңеш жана чечим, андан кийин Аллахка тобокел: Ал тобокел кылгандарды сүйөт (3:159). Ким Ага тобокел кылса, ага Аллах жетиштүү (65:3).',
    en: 'First take counsel and decide, then rely on Allah: He loves those who rely on Him (3:159). He is enough for whoever relies on Him (65:3).',
  },
  illness: {
    ayahs: [
      [26, 80],
      [17, 82],
    ],
    ru: 'Ибрахим, мир ему, говорил об Аллахе: Он исцеляет меня, когда я болею (26:80). Коран назван исцелением и милостью для верующих (17:82). Врача это не заменяет: лечитесь и просите Аллаха об исцелении.',
    ky: 'Ибрахим, ага салам болсун, Аллах жөнүндө: ооруганымда мага Ал шыпаа берет, деген (26:80). Куран момундар үчүн шыпаа жана ырайым деп аталган (17:82). Бул дарыгердин ордун баспайт: дарыланыңыз жана Аллахтан шыпаа сураңыз.',
    en: 'Ibrahim, peace be upon him, said of Allah that He heals him when he is ill (26:80). The Quran is called a healing and a mercy for believers (17:82). This does not replace a doctor: get treated, and ask Allah for healing.',
  },
  debt: {
    ayahs: [
      [2, 282],
      [2, 280],
      [2, 275],
    ],
    ru: 'Долг на срок Коран велит записывать (2:282), а должнику в трудном положении — дать отсрочку; простить долг ещё лучше (2:280). Торговля дозволена, ростовщичество запрещено (2:275). О своём случае спросите имама.',
    ky: 'Мөөнөттүү карызды Куран жазып коюуга буюрат (2:282), кыйналган карызкорго мөөнөт берүүгө, кечип коюу андан да жакшы дейт (2:280). Соода уруксат, сүткорлук тыюу салынган (2:275). Өз абалыңыз тууралуу имамдан сураңыз.',
    en: 'The Quran tells us to write down a debt with a term (2:282) and to give a debtor in hardship more time; to forgive the debt is better still (2:280). Trade is allowed, usury is forbidden (2:275). Ask an imam about your own case.',
  },
  envy: {
    ayahs: [
      [113, 5],
      [4, 32],
    ],
    ru: 'Коран учит просить у Аллаха защиты от зла завистника (113:5). А самим не желать того, что дано другим, но просить у Аллаха из Его милости (4:32).',
    ky: 'Куран көрө албастын жамандыгынан Аллахтан коргоо суроого үйрөтөт (113:5). Ал эми өзүбүз башкаларга берилгенди каалабай, Аллахтан Анын ырайымын сурашыбыз керек (4:32).',
    en: 'The Quran teaches to ask Allah for protection from the evil of an envier (113:5). And not to wish for what others were given, but to ask Allah for His bounty (4:32).',
  },
  backbiting: {
    ayahs: [
      [49, 11],
      [49, 12],
    ],
    ru: 'Не насмехайтесь друг над другом и не давайте обидных прозвищ: осмеянный может быть лучше (49:11). Избегайте подозрений, не следите за людьми и не говорите о них плохо за спиной (49:12).',
    ky: 'Бири-бириңерди шылдыңдабагыла, жаман ат койбогула: шылдыңдалган адам жакшыраак болушу мүмкүн (49:11). Шектенүүдөн сактангыла, бирөөнү аңдыбагыла жана артынан жаман сүйлөбөгүлө (49:12).',
    en: 'Do not mock one another or use hurtful nicknames: the one mocked may be better (49:11). Avoid suspicion, do not spy on people or speak ill of them behind their backs (49:12).',
  },
  truth: {
    ayahs: [
      [9, 119],
      [33, 70],
      [2, 42],
    ],
    ru: 'Будьте с правдивыми (9:119) и говорите правое слово (33:70). Не смешивайте истину с ложью и не скрывайте истину, зная её (2:42).',
    ky: 'Чынчылдар менен болгула (9:119), туура сөз сүйлөгүлө (33:70). Чындыкты жалганга аралаштырбагыла жана билип туруп чындыкты жашырбагыла (2:42).',
    en: 'Be with the truthful (9:119) and speak words that are right (33:70). Do not mix truth with falsehood, or hide the truth when you know it (2:42).',
  },
  pride: {
    ayahs: [
      [31, 18],
      [25, 63],
    ],
    ru: 'Не отворачивайтесь от людей из высокомерия: Аллах не любит гордецов и хвастунов (31:18). Его рабы ходят по земле смиренно, а на грубость отвечают миром (25:63).',
    ky: 'Текеберденип адамдардан жүз бурбагыла: Аллах текеберлерди жана мактанчаактарды сүйбөйт (31:18). Анын кулдары жерде жөнөкөй басат, наадандардын сөзүнө «Салам!» деп жооп берет (25:63).',
    en: 'Do not turn away from people out of pride: Allah does not love the arrogant and the boastful (31:18). His servants walk the earth humbly and answer the ignorant with peace (25:63).',
  },
  divorce: {
    ayahs: [
      [4, 35],
      [4, 128],
      [2, 229],
    ],
    ru: 'При разладе Коран советует позвать по одному посреднику из его и её семьи (4:35): мирное решение лучше (4:128). Если расходятся — то по-доброму (2:229). В вашем случае решение подскажет имам, а не приложение.',
    ky: 'Чыр чыкса, Куран күйөөнүн жана аялдын үй-бүлөсүнөн бирден калыс чакырууга кеңеш берет (4:35): элдешүү жакшыраак (4:128). Ажырашса, жакшылык менен ажырашсын (2:229). Сиздин абалда колдонмо эмес, имам кеңеш берет.',
    en: 'When spouses are at odds, the Quran advises calling one arbiter from his family and one from hers (4:35): making peace is better (4:128). If they part, let it be with kindness (2:229). For your own case ask an imam, not an app.',
  },
  intention: {
    ayahs: [[98, 5]],
    ru: 'Людям велено поклоняться Аллаху искренне, только ради Него (98:5). Самый известный хадис об этом: дела оцениваются по намерениям (Сахих аль-Бухари, № 1).',
    ky: 'Адамдарга Аллахка ыклас менен, Ал үчүн гана ибадат кылуу буюрулган (98:5). Бул тууралуу эң белгилүү хадис: иштер ниетке жараша (Сахих аль-Бухари, № 1).',
    en: 'People were told to worship Allah sincerely, for Him alone (98:5). The best known hadith on it: deeds are judged by intentions (Sahih al-Bukhari, no. 1).',
  },
  prayer: {
    ayahs: [
      [4, 103],
      [29, 45],
    ],
    ru: 'Намаз предписан верующим в определённое время (4:103). Он оберегает от мерзкого и предосудительного (29:45).',
    ky: 'Намаз момундарга белгилүү убакытта парз кылынган (4:103). Ал уят жана жаман иштерден сактайт (29:45).',
    en: 'Prayer is prescribed for believers at set times (4:103). It keeps one from what is shameful and wrong (29:45).',
  },
  fasting: {
    ayahs: [
      [2, 183],
      [2, 185],
    ],
    ru: 'Пост предписан верующим, как был предписан тем, кто жил раньше (2:183). Постятся в месяц рамадан, когда был ниспослан Коран; больной и путник восполняют эти дни позже (2:185).',
    ky: 'Орозо момундарга мурункуларга парз болгондой эле парз кылынган (2:183). Орозо Куран түшүрүлгөн рамазан айында кармалат; оорулуу жана жолоочу ал күндөрдү кийин толуктайт (2:185).',
    en: 'Fasting is prescribed for believers as it was for those before them (2:183). It is kept in Ramadan, the month the Quran was sent down; the sick and travellers make the days up later (2:185).',
  },
  patience: {
    ayahs: [
      [2, 153],
      [39, 10],
    ],
    ru: 'Коран велит искать помощи в терпении и намазе, ведь Аллах с терпеливыми (2:153). Их награда будет полной, без счёта (39:10).',
    ky: 'Куран сабыр жана намаз менен жардам суроого буюрат, анткени Аллах сабырдуулар менен (2:153). Алардын сыйлыгы толук, эсепсиз берилет (39:10).',
    en: 'The Quran tells us to seek help in patience and prayer, for Allah is with the patient (2:153). Their reward will be given in full, without count (39:10).',
  },
  parents: {
    ayahs: [
      [17, 23],
      [31, 14],
    ],
    ru: 'Коран ставит доброту к родителям сразу после поклонения одному Аллаху: в их старости не говорите им даже «тьфу» и обращайтесь почтительно (17:23). Благодарите Аллаха и родителей: мать носила вас с трудом (31:14).',
    ky: 'Куран ата-энеге жакшылык кылууну жалгыз Аллахка ибадаттан кийин эле айтат: карыганда аларга «түфү» да дебей, сылык сүйлөгүлө (17:23). Аллахка жана ата-энеге ыраазы болгула: эне баласын кыйналып көтөргөн (31:14).',
    en: 'The Quran puts kindness to parents right after worshipping Allah alone: when they grow old, do not say even “ugh” to them, and speak with respect (17:23). Thank Allah and your parents: your mother carried you with hardship (31:14).',
  },
  repentance: {
    ayahs: [
      [39, 53],
      [66, 8],
    ],
    ru: 'Не отчаивайтесь в милости Аллаха: Он прощает грехи (39:53). Он зовёт раскаиваться искренне (66:8).',
    ky: 'Аллахтын ырайымынан үмүт үзбөгүлө: Ал күнөөлөрдү кечирет (39:53). Ал чын дилден тообо кылууга чакырат (66:8).',
    en: 'Do not despair of the mercy of Allah: He forgives sins (39:53). He calls us to repent sincerely (66:8).',
  },
  supplication: {
    ayahs: [
      [40, 60],
      [2, 186],
      [2, 152],
    ],
    ru: 'Аллах велит взывать к Нему и обещает ответить (40:60). Он близок и отвечает на зов молящегося (2:186). Помните о Нём, и Он будет помнить о вас (2:152).',
    ky: 'Аллах Өзүнө дуба кылууга буюрат жана жооп берүүнү убада кылат (40:60). Ал жакын, дуба кылгандын үнүнө жооп берет (2:186). Аны эскергиле, Ал да силерди эскерет (2:152).',
    en: 'Allah tells us to call on Him and promises to answer (40:60). He is near and answers the one who calls (2:186). Remember Him, and He will remember you (2:152).',
  },
  charity: {
    ayahs: [
      [2, 261],
      [2, 264],
      [9, 60],
    ],
    ru: 'Отданное ради Аллаха похоже на зерно, из которого вырастает семьсот (2:261). Не портите милостыню попрёками (2:264). Кому положен закят, Коран перечисляет сам: бедным, должникам, путникам и другим (9:60).',
    ky: 'Аллах үчүн берилген мал жети жүз дан берген үрөнгө окшош (2:261). Садаканы милдет кылып бузбагыла (2:264). Зекет кимге берилерин Куран өзү санайт: кедейлерге, карызкорлорго, жолоочуларга жана башкаларга (9:60).',
    en: 'What is given for Allah is like a grain that grows into seven hundred (2:261). Do not spoil charity with reproaches (2:264). The Quran itself lists who zakat is for: the poor, debtors, travellers and others (9:60).',
  },
  knowledge: {
    ayahs: [
      [20, 114],
      [39, 9],
      [58, 11],
    ],
    ru: 'Коран учит просить: «Господи! Приумножь мои знания» (20:114). Знающие и незнающие не равны (39:9), и Аллах возвышает верующих и тех, кому дано знание (58:11).',
    ky: 'Куран Раббибизден илимибизди көбөйтүүнү суроого үйрөтөт (20:114). Билген менен билбеген тең эмес (39:9), Аллах момундарды жана илим берилгендерди даражага көтөрөт (58:11).',
    en: 'The Quran teaches us to ask our Lord to increase us in knowledge (20:114). Those who know and those who do not are not equal (39:9), and Allah raises believers and those given knowledge (58:11).',
  },
  manners: {
    ayahs: [
      [68, 4],
      [2, 83],
      [3, 159],
    ],
    ru: 'О Пророке, мир ему, сказано, что его нрав превосходен (68:4). Говорите людям хорошее (2:83). Мягкость собирает людей, а грубость отталкивает (3:159).',
    ky: 'Пайгамбар, ага салам болсун, тууралуу мүнөзү эң сонун деп айтылган (68:4). Адамдарга жакшы сөз айткыла (2:83). Жумшактык адамдарды тартат, оройлук качырат (3:159).',
    en: 'Of the Prophet, peace be upon him, it is said that his character is excellent (68:4). Speak well to people (2:83). Gentleness draws people together, harshness drives them away (3:159).',
  },
  family: {
    ayahs: [
      [30, 21],
      [4, 19],
    ],
    ru: 'Аллах установил между супругами любовь и милосердие, чтобы они находили друг в друге покой (30:21). Мужьям сказано жить с жёнами достойно, даже если что-то в них не нравится (4:19).',
    ky: 'Аллах жубайлардын ортосуна сүйүү жана мээрим салган, бири-биринен тынчтык тапсын деп (30:21). Күйөөлөргө аялдары менен жакшы жашоо буюрулган, алардан бир нерсе жакпаса да (4:19).',
    en: 'Allah placed love and mercy between spouses, so that they find rest in each other (30:21). Husbands are told to live with their wives honourably, even if they dislike something in them (4:19).',
  },
  hajj: {
    ayahs: [[3, 97]],
    ru: 'Хадж к Каабе — обязанность людей перед Аллахом для тех, кто способен проделать этот путь (3:97).',
    ky: 'Каабага ажылык — ал жолго кудурети жеткен адамдардын Аллахтын алдындагы парзы (3:97).',
    en: 'Hajj to the Kaaba is a duty people owe to Allah, for those able to make the journey (3:97).',
  },
  hereafter: {
    ayahs: [
      [3, 185],
      [99, 7],
      [99, 8],
    ],
    ru: 'Каждая душа вкусит смерть, а полную плату люди получат в День воскресения (3:185). Человек увидит и самое малое добро (99:7), и самое малое зло (99:8).',
    ky: 'Ар бир жан өлүмдү татат, толук акысын адамдар Кыямат күнү алат (3:185). Адам эң кичине жакшылыгын да (99:7), эң кичине жамандыгын да көрөт (99:8).',
    en: 'Every soul will taste death, and people will be paid in full on the Day of Resurrection (3:185). A person will see the smallest good (99:7) and the smallest evil (99:8).',
  },
  paradise: {
    ayahs: [
      [3, 133],
      [32, 17],
    ],
    ru: 'Рай шириной с небеса и землю приготовлен для богобоязненных (3:133). Никто не знает, какая радость скрыта там для людей за их дела (32:17).',
    ky: 'Туурасы асман менен жерге тең Бейиш такыбалар үчүн даярдалган (3:133). Ал жакта адамдарга иштери үчүн кандай кубаныч жашырылганын эч ким билбейт (32:17).',
    en: 'Paradise, as wide as the heavens and the earth, is prepared for the God-fearing (3:133). No one knows what joy is hidden there for people for what they did (32:17).',
  },
};
