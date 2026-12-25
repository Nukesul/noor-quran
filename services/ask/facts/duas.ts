import type { Fact } from './types';

const DUA =
  'дуа|дуага|дуба|дубасы|дубасын|дубаны|дубалар*|мольба|мольбу|мольбы|что говор*|что чита*|что сказать|эмне айт*|эмне оку*|эмне дейбиз|эмне дейт|какие слова|dua|duas|supplication|what … say|what … recite';

/** What to say, and when. The words are those of the ayah or the hadith named beside them. */
export const DUAS: readonly Fact[] = [
  {
    id: 'salawat',
    q: ['Что такое салават?', 'Салават деген эмне?', 'What is salawat?'],
    a: [
      'Салават — просьба к Аллаху благословить Пророка Мухаммада, мир ему. Аллах и ангелы благословляют его, и верующим велено то же (33:56). Коротко: «Аллахумма салли аля Мухаммад». Полные слова (Бухари, 3370) читают и в намазе.',
      'Салават — Аллахтан Мухаммад пайгамбарга, ага салам болсун, ырайым суроо. Аллах жана периштелер ага салават айтат, момундарга да ушундай буйрулган (33:56). Кыскасы: «Аллахумма салли алаа Мухаммад». Толук сөздөрү (Бухари, 3370) намазда да окулат.',
      'Salawat is asking Allah to bless the Prophet Muhammad, peace be upon him. Allah and the angels bless him, and believers are told to do the same (33:56). In short: “Allahumma salli ala Muhammad”. The full words (Bukhari, 3370) are also said in the prayer.',
    ],
    asked:
      'салават*|салавот*|салауат*|алейхиссалам … эмне*|что … алейхиссалам|алейхи ссалам … значит|salawat*|salavat*|durood|darood|durud',
    next: ['howDua', 'prophetLife'],
  },
  {
    id: 'duaSleep',
    q: [
      'Какое дуа читать перед сном?',
      'Уктаар алдында кандай дуба окулат?',
      'What dua do I say before sleep?',
    ],
    a: [
      'Перед сном говорят: «Би-сми-кя амуту ва ахйа» — «С именем Твоим я умираю и оживаю» (Бухари, 6312). Потом складывают ладони, дуют в них, читают три последние суры и проводят ладонями по телу, и так три раза (Бухари, 5017).',
      'Уктаар алдында «Би-сми-кя амуту ва ахйа» — «Сенин атың менен өлөм жана тирилем» деп айтылат (Бухари, 6312). Анан алаканды бириктирип үйлөп, акыркы үч сүрөнү окуп, денени сыйпайт, ушинтип үч жолу (Бухари, 5017).',
      'Before sleep say: “Bismika amutu wa ahya” — “In Your name I die and live” (Bukhari, 6312). Then put your palms together, blow into them, recite the last three surahs and pass your palms over your body, three times (Bukhari, 5017).',
    ],
    asked: [
      `${DUA}|зикр*|азкар*|сур*|сүрө*`,
      'перед сном|на ночь|ложась спать|ложусь спать|уктаар*|уктар*|уктаган*|жатар алдында|жатарда|уктоо*|жатаар*|уктап жат*|before sleep*|before bed|bedtime|going to sleep|for sleep*|for bed|to sleep',
    ],
    open: 'adhkar.sleep',
    next: ['duaWake', 'dreams'],
  },
  {
    id: 'duaWake',
    q: ['Что говорить, проснувшись?', 'Ойгонгондо эмне айтылат?', 'What do I say on waking?'],
    a: [
      '«Аль-хамду ли-Лляхи-ллязи ахйана ба‘да ма аматана ва илейхи-н-нушур» — «Хвала Аллаху, Который вернул нас к жизни после того, как упокоил, и к Нему воскрешение» (Бухари, 6312).',
      '«Аль-хамду ли-Лляхи-ллязи ахйана баъда ма аматана ва илейхи-н-нушур» — «Бизди өлтүргөндөн кийин тирилткен Аллахка мактоо, кайра тирилүү да Ага» (Бухари, 6312).',
      '“Al-hamdu li-llahi-lladhi ahyana ba‘da ma amatana wa ilayhi-n-nushur” — “Praise be to Allah who gave us life after He had caused us to die, and to Him is the resurrection” (Bukhari, 6312).',
    ],
    asked: [
      DUA,
      'проснувшись|после сна|при пробуждении|когда проснулся|когда проснусь|когда просыпаюсь|просыпаясь|ойгонгондо*|ойгонуп|ойгонсо*|уйкудан тур*|on waking|when … wake|after waking|waking up',
    ],
    open: 'adhkar.waking',
    next: ['duaMorning', 'duaSleep'],
  },
  {
    id: 'duaMorning',
    q: [
      'Какие дуа читать утром?',
      'Эртең менен кандай дубалар окулат?',
      'Which duas are for the morning?',
    ],
    a: [
      'Утром читают Аль-Ихляс, Аль-Фаляк и Ан-Нас по три раза и лучшую просьбу о прощении: кто сказал её с верой и умер в тот день, тот войдёт в Рай (Бухари, 6306). Все утренние слова с переводом и счётчиком — в «Азкарах».',
      'Эртең менен Аль-Ихлас, Аль-Фаляк жана Ан-Нас үч жолудан окулуп, кечирим суроонун эң жакшысы айтылат: аны ишеним менен айтып, ошол күнү өлгөн адам бейишке кирет (Бухари, 6306). Баары котормосу, эсептегичи менен «Зикирлерде».',
      'In the morning recite Al-Ikhlas, Al-Falaq and An-Nas three times each, and the best plea for forgiveness: whoever says it with certainty and dies that day will enter Paradise (Bukhari, 6306). All the morning words, with translation and a counter, are in Adhkar.',
    ],
    asked: [
      `${DUA}|зикр*|зикир*|азкар*|adhkar`,
      'утром|утренн*|по утрам|эртең менен*|эртен мененки|таңкы|эртеңки|morning',
    ],
    not: 'намаз*|молитв*|prayer',
    open: 'adhkar.morning',
    next: ['duaEvening', 'duaWake'],
  },
  {
    id: 'duaEvening',
    q: [
      'Какие дуа читать вечером?',
      'Кечинде кандай дубалар окулат?',
      'Which duas are for the evening?',
    ],
    a: [
      'Те же, что и утром: Аль-Ихляс, Аль-Фаляк и Ан-Нас по три раза и лучшая просьба о прощении (Бухари, 6306). Их читают после Асра или вечером. Все слова с переводом и счётчиком — в «Азкарах».',
      'Эртең мененкидей эле: Аль-Ихлас, Аль-Фаляк жана Ан-Нас үч жолудан жана кечирим суроонун эң жакшысы (Бухари, 6306). Асрдан кийин же кечинде окулат. Баары котормосу, эсептегичи менен «Зикирлерде».',
      'The same as in the morning: Al-Ikhlas, Al-Falaq and An-Nas three times each, and the best plea for forgiveness (Bukhari, 6306). They are said after Asr or in the evening. All the words, with translation and a counter, are in Adhkar.',
    ],
    asked: [
      `${DUA}|зикр*|зикир*|азкар*|adhkar`,
      'вечером|вечерн*|по вечерам|кечинде*|кечки|кечкурун|evening',
    ],
    not: 'намаз*|молитв*|prayer',
    open: 'adhkar.evening',
    next: ['duaSleep', 'duaMorning'],
  },
  {
    id: 'duaFood',
    q: [
      'Что говорить до и после еды?',
      'Тамактын алдында жана аягында эмне айтылат?',
      'What do I say before and after eating?',
    ],
    a: [
      'Перед едой говорят «Бисмиллях» и едят правой рукой, то, что лежит ближе к себе (Бухари, 5376). После еды хвалят Аллаха: «Аль-хамду ли-Ллях» (Бухари, 5458).',
      'Тамактын алдында «Бисмиллах» деп, оң кол менен, өз алдынан жешет (Бухари, 5376). Тамактан кийин Аллахты мактайбыз: «Аль-хамду ли-Ллях» (Бухари, 5458).',
      'Before eating say “Bismillah”, and eat with your right hand from what is nearest to you (Bukhari, 5376). After eating praise Allah: “Al-hamdu li-llah” (Bukhari, 5458).',
    ],
    asked: [
      DUA,
      'еда|едой|еды|еде|кушать|кушаю|поел|поесть|обед*|тамак*|тамактан*|аш|даам|food|eat|eating|meal|meals',
    ],
    next: ['bismillah', 'duaSneeze'],
  },
  {
    id: 'duaRoad',
    q: [
      'Какое дуа читать в дорогу?',
      'Жолго чыкканда кандай дуба окулат?',
      'What dua do I say for a journey?',
    ],
    a: [
      'Садясь в машину, поезд или самолёт, говорят: «Пречист Тот, Кто подчинил нам это, ведь мы сами не были способны на такое» (43:13), «Воистину, мы возвратимся к нашему Господу» (43:14). По-арабски начинается так: «Субханаллязи саххара ляна хаза…»',
      'Унаага, поездге же самолётко отурганда айтылат: «Муну бизге баш ийдирген Аллах аруу, биздин буга күчүбүз жетмек эмес» (43:13), «Биз Раббибизге кайтабыз» (43:14). Арабча башталышы: «Субханаллази саххара лана хаза…»',
      'When you sit down in a car, a train or a plane, say: “Glory be to Him who has put this at our service, for we could not have done it ourselves” (43:13), “and to our Lord we shall return” (43:14). In Arabic it begins: “Subhana-lladhi sakhkhara lana hadha…”',
    ],
    asked: [
      DUA,
      'дорог*|путь|пути|путешестви*|поездк*|в машине|в самолете|за рулем|транспорт*|жол|жолго|жолдо|жолдун|сапар*|унаа*|машинага|самолетко|journey|travel*|trip|car|plane',
    ],
    next: ['travelPrayer', 'howDua'],
  },
  {
    id: 'duaParents',
    q: [
      'Какое дуа читать за родителей?',
      'Ата-эне үчүн кандай дуба окулат?',
      'What dua do I say for my parents?',
    ],
    a: [
      'Коран учит просить: «Господи! Помилуй их, ведь они растили меня ребёнком» (17:24). И ещё: «Господь наш! Прости меня, моих родителей и верующих в тот день, когда будет представлен счёт» (14:41). Такое дуа нужно и живым, и умершим.',
      'Куран ушинтип суроого үйрөтөт: «Раббим! Алар мени кичинекей кезимде баккандай, Сен да аларга ырайым кыл» (17:24). Жана: «Раббибиз! Эсеп болчу күнү мени, ата-энемди жана момундарды кечир» (14:41). Мындай дуба тирүүлөргө да, өткөндөргө да керек.',
      'The Quran teaches us to ask: “My Lord, have mercy on them as they brought me up when I was small” (17:24). And: “Our Lord, forgive me, my parents and the believers on the day the reckoning comes” (14:41). The living and the dead both need this dua.',
    ],
    asked: [
      DUA,
      'родител*|мам*|папу|папы|отца|матери|мать|ата эне*|ата энем*|апам*|апама|атам*|энем*|parents|mother|father|mom|dad',
    ],
    next: ['howDua', 'loss'],
  },
  {
    id: 'duaChild',
    q: [
      'Какое дуа читать, чтобы были дети?',
      'Балалуу болуш үчүн кандай дуба окулат?',
      'What dua do I say to have a child?',
    ],
    a: [
      'Закария, мир ему, просил доброго потомства (3:38) и говорил: «Господи! Не оставляй меня одиноким, и Ты — Наилучший из наследников» (21:89). Аллах ответил и даровал ему сына (21:90). Просите этими словами и своими, и покажитесь врачу.',
      'Закария, ага салам болсун, жакшы урпак сураган (3:38) жана: «Раббим! Мени жалгыз калтырба, Сен мураскорлордун эң жакшысысың», — деген (21:89). Аллах жооп берип, ага уул берген (21:90). Ушул сөздөр менен да, өз сөзүңүз менен да сураңыз, дарыгерге да көрүнүңүз.',
      'Zakariya, peace be upon him, asked for good offspring (3:38) and said: “My Lord, do not leave me alone, and You are the best of inheritors” (21:89). Allah answered and gave him a son (21:90). Ask in these words and in your own, and see a doctor too.',
    ],
    asked:
      'чтобы … дети|чтобы … ребенок|чтобы забеременеть|забеременеть|не могу родить|нет детей|бесплоди*|дуа … ребенк*|дуа … детей|дуа … ребенок|дуа … беременн*|балалуу бол*|бала сура*|бала жок|боюма бүт*|кош бойлуу … дуба*|бала … үчүн … дуба|балам* үчүн дуба*|to have … child|to have children|to get pregnant|infertil*|dua … child*|dua … pregnan*|dua … baby',
    next: ['howDua', 'aqiqah'],
  },
  {
    id: 'duaIll',
    q: [
      'Какое дуа читать за больного?',
      'Оорулууга кандай дуба окулат?',
      'What dua do I say for the sick?',
    ],
    a: [
      'Пророк, мир ему, проводил по больному правой рукой и просил: «О Аллах, Господь людей, удали эту болезнь и исцели его! Ты — Целитель, нет исцеления, кроме Твоего» (Бухари, 5743). Айюб, мир ему, взывал словами (21:83). И лечитесь у врача.',
      'Пайгамбар, ага салам болсун, оорулууну оң колу менен сыйпап: «Оо Аллах, адамдардын Рабби, бул ооруну кетир, шыпаа бер! Сен — Шыпаа берүүчүсүң, Сеникинен башка шыпаа жок», — деп сураган (Бухари, 5743). Аюб, ага салам болсун, ушинтип жалбарган (21:83). Дарыгерге да көрүнүңүз.',
      'The Prophet, peace be upon him, would pass his right hand over the sick and ask: “O Allah, Lord of people, take this illness away and heal him! You are the Healer, there is no healing but Yours” (Bukhari, 5743). Ayyub, peace be upon him, called with these words (21:83). And see a doctor.',
    ],
    asked: [
      DUA,
      'больн*|болезн*|болею|болеет|болит|исцелени*|выздоров*|здоровь*|оору*|ооруп|шыпаа*|айык*|саламаттык*|sick|ill|illness|heal*|recover*|health|pain',
    ],
    next: ['ayyub', 'howDua'],
  },
  {
    id: 'duaSneeze',
    q: [
      'Что говорить, когда чихнул?',
      'Чүчкүргөндө эмне айтылат?',
      'What do I say when someone sneezes?',
    ],
    a: [
      'Чихнувший говорит «Аль-хамду ли-Ллях», ему отвечают «Йархаму-кя-Ллах» — «Да помилует тебя Аллах», а он в ответ желает, чтобы Аллах вёл их прямым путём и устроил их дела (Бухари, 6224).',
      'Чүчкүргөн адам «Аль-хамду ли-Ллях» дейт, ага «Йархаму-кя-Ллах» — «Аллах сага ырайым кылсын» деп жооп беришет, ал болсо Аллах силерди туура жолго салып, ишиңерди оңдосун деп тилейт (Бухари, 6224).',
      'The one who sneezes says “Al-hamdu li-llah”, the others answer “Yarhamuka-llah” — “May Allah have mercy on you”, and he replies by asking Allah to guide them and set their affairs right (Bukhari, 6224).',
    ],
    asked: 'чихн*|чиха*|чүчкүр*|sneez*',
    next: ['alhamdulillah', 'duaFood'],
  },
  {
    id: 'duaToilet',
    q: [
      'Что говорить перед туалетом?',
      'Даараткананын алдында эмне айтылат?',
      'What do I say before the toilet?',
    ],
    a: [
      'Перед входом говорят: «Аллахумма, инни а‘узу бика миналь-хубуси валь-хабаис» — «О Аллах, я прибегаю к Тебе от порочности и дурных поступков» (Бухари, 142). Внутри имя Аллаха не произносят.',
      'Кирер алдында: «Аллахумма, инни аъузу бика миналь-хубуси валь-хабаис» — «Оо Аллах, бузукулуктан жана жаман иштерден Сенден коргоо сурайм» деп айтылат (Бухари, 142). Ичинде Аллахтын ысымы айтылбайт.',
      'Before going in say: “Allahumma, inni a‘udhu bika mina-l-khubuthi wa-l-khaba’ith” — “O Allah, I seek refuge in You from evil and evil deeds” (Bukhari, 142). Inside, the name of Allah is not spoken.',
    ],
    asked: 'туалет*|уборн*|даараткана*|ажаткана*|toilet|bathroom|restroom',
    next: ['ghusl', 'duaFood'],
  },
  {
    id: 'dhikr',
    q: ['Что такое зикр?', 'Зикир деген эмне?', 'What is dhikr?'],
    a: [
      'Зикр — поминание Аллаха языком и сердцем: «Субханаллах», «Альхамдулиллях», «Ля иляха илля-Ллах». Аллах велит поминать Его много (33:41), утром и перед закатом (33:42): этим утешаются сердца (13:28). Слова и счётчик — в разделе «Зикр».',
      'Зикир — Аллахты тил жана жүрөк менен эскерүү: «Субханаллах», «Алхамдулиллах», «Лаа илааха иллаллаах». Аллах Аны көп эскерүүгө буюрат (33:41), эртең менен жана күн батар алдында (33:42): ошондон жүрөктөр тынчыйт (13:28). Сөздөр менен эсептегич «Зикир» бөлүмүндө.',
      'Dhikr is remembering Allah with the tongue and the heart: “Subhanallah”, “Alhamdulillah”, “La ilaha illa-llah”. Allah tells us to remember Him often (33:41), in the morning and before sunset (33:42): hearts find rest in it (13:28). The words and a counter are in the Dhikr section.',
    ],
    whole:
      'зикр|зикра|зикры|зикир|зикирлер|зикирди|азкар|азкары|азкаров|поминание|поминание аллаха|аллахты эскерүү|аллахты эстөө|dhikr|zikr|adhkar|remembrance|четки|теспе',
    open: 'tasbih',
    next: ['afterPrayer', 'duaMorning'],
  },
  {
    id: 'howDua',
    q: ['Как правильно делать дуа?', 'Дубаны кантип кылуу керек?', 'How do I make dua?'],
    a: [
      'Просите Аллаха своими словами, на своём языке: Он близок и отвечает тому, кто взывает к Нему (2:186). Начните с хвалы Аллаху и салавата, просите уверенно и не торопите ответ. Особенно хороша последняя треть ночи (Бухари, 1145).',
      'Аллахтан өз сөзүңүз менен, өз тилиңизде сураңыз: Ал жакын жана чакырганга жооп берет (2:186). Аллахты мактап, салават айтып баштаңыз, ишенип сураңыз, жоопту шашылтпаңыз. Түндүн акыркы үчтөн бири өзгөчө жакшы убакыт (Бухари, 1145).',
      'Ask Allah in your own words and your own language: He is near and answers the one who calls on Him (2:186). Begin with praise and salawat, ask with confidence, and do not hurry the answer. The last third of the night is an especially good time (Bukhari, 1145).',
    ],
    asked:
      'не отвечает … дуа|не отвечает на мои молитв*|не слышит … дуа|аллах … не слышит|аллах меня не слышит|дубам … кабыл болбо*|дубама жооп*|not answer* … dua*|unanswered dua*|как … дуа|как … просить аллаха|как … обращаться к аллаху|когда … дуа принима*|почему … дуа|дуа … не принима*|дуа принимается|дуа на своем языке|дуа … на русском|дуба … кантип|дубаны … кантип|кантип … дуба|дуба … кабыл*|дуба кылуу*|дубам … кабыл|how … make dua|how … dua|dua … answered|dua … accepted|when … dua',
    whole: 'дуа|дуба|дубалар|мольба|dua|duas|supplication',
    open: 'learn',
    next: ['duaMorning', 'istikhara'],
  },
  {
    id: 'duaRain',
    q: [
      'Какое дуа читать при дожде?',
      'Жамгыр жааганда кайсы дуба окулат?',
      'What dua is there for rain?',
    ],
    a: [
      '«Аллахумма, саййибан нафиан» — «О Аллах, пусть этот дождь принесёт пользу»: так говорил Пророк, мир ему (Бухари, 1032). Гром прославляет Аллаха хвалой (13:13); в грозу уйдите под крышу и просите у Него защиты.',
      '«Аллахумма, саййибан нафиан» — «Оо Аллах, жамгырды пайдалуу кыл»: Пайгамбарыбыз, ага салам болсун, ушинтип айткан (Бухари, 1032). Күн күркүрөө да Аллахты даңктап мактайт (13:13); чагылганда үйгө кирип, Андан коргоо сураңыз.',
      '“Allahumma sayyiban nafi‘an” — “O Allah, let this rain bring benefit”: so the Prophet, peace be upon him, used to say (Bukhari, 1032). The thunder glorifies Allah with praise (13:13); in a storm go under a roof and ask Him for protection.',
    ],
    asked:
      'дожд*|гроза|грозе|грозу|грозы|гром|грома|громе|молния|молнии|жамгыр*|жаан|жаанда|күн күркүр*|чагылган*|rain|raining|thunder*|lightning',
    not: 'приснил*|снился|снится|түшүмдө|түш көр*|dream*',
    next: ['duaRoad', 'howDua'],
  },
  {
    id: 'duaHome',
    q: [
      'Что говорить, входя в дом?',
      'Үйгө кирерде эмне айтылат?',
      'What do I say when entering home?',
    ],
    a: [
      'Скажите «Бисмиллях» и поздоровайтесь с домашними: приветствовать друг друга учит Коран (24:61). Выходя, говорят: «Бисмилляхи, таваккальту аля-Ллах» — «С именем Аллаха, я уповаю на Аллаха».',
      '«Бисмиллах» деп кирип, үйдөгүлөргө салам бериңиз: саламдашууну Куран үйрөтөт (24:61). Чыгарда «Бисмиллахи, таваккалту алаллах» — «Аллахтын аты менен, Аллахка тобокел кылдым» деп айтылат.',
      'Say “Bismillah” and greet those at home: the Quran teaches us to greet one another (24:61). On leaving we say “Bismillahi, tawakkaltu ala Allah” — “In the name of Allah, I rely on Allah”.',
    ],
    asked:
      'вход* в дом|входя в дом|захож* домой|захож* в дом|выход* из дома|выхож* из дома|выходя из дома|үйгө кирер*|үйгө кирген*|үйдөн чыгар*|үйдөн чыккан*|entering … home|entering … house|enter … house|leaving … home|leaving … house',
    next: ['duaRoad', 'salamWord'],
  },
];
