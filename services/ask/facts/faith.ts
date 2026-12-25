import type { Fact } from './types';

/** An asking word beside an expression: "what does it mean?". */
const MEANING =
  'что значит|что означает|что такое|что это|значит|означает|значение|смысл|перевод|переводится|деген|дегени|эмне|мааниси|маанисин|маани|билдирет|котормосу|mean|means|meaning|what is';

/** What Islam stands on, and the words one hears every day. */
export const FAITH: readonly Fact[] = [
  {
    id: 'whoMadeAllah',
    q: ['Кто создал Аллаха?', 'Аллахты ким жараткан?', 'Who created Allah?'],
    a: [
      'Никто. Аллах не рождён (112:3). Он Первый, до Него не было ничего, и Он Последний (57:3). Создан мир, а не его Создатель: Аллах — Творец всякой вещи (39:62).',
      'Эч ким. Аллах төрөлгөн эмес (112:3). Ал — Биринчи, Ага чейин эч нерсе болгон эмес, жана Ал — Акыркы (57:3). Жаратылган — дүйнө, анын Жаратуучусу эмес: Аллах бардык нерсенин Жаратуучусу (39:62).',
      'No one. Allah was not born (112:3). He is the First, before whom there was nothing, and the Last (57:3). It is the world that was created, not its Creator: Allah is the Creator of all things (39:62).',
    ],
    asked:
      'кто создал аллаха|кто создал бога|кто сотворил аллаха|откуда взялся аллах|откуда взялся бог|как появился аллах|как появился бог|аллахты ким жарат*|кудайды ким жарат*|аллах кантип пайда|who created allah|who created god|who made god|who made allah',
    next: ['tawhid', 'whereAllah'],
  },
  {
    id: 'whereAllah',
    q: ['Где Аллах?', 'Аллах кайда?', 'Where is Allah?'],
    a: [
      'Коран говорит: Милостивый вознёсся на Трон (20:5), и Он с вами, где бы вы ни были, видит и знает всё (57:4). Нет никого подобного Ему (42:11), поэтому представить, как это, мы не можем. Он близок к тому, кто просит (2:186).',
      'Куран айтат: Ырайымдуу Аллах Арштын үстүнө көтөрүлгөн (20:5), кайда болбоңуз, Ал силер менен, баарын көрөт жана билет (57:4). Ага эч нерсе окшобойт (42:11), ошондуктан мунун кандай экенин элестете албайбыз. Ал сураганга жакын (2:186).',
      'The Quran says: the Most Merciful rose over the Throne (20:5), and He is with you wherever you are, seeing and knowing everything (57:4). Nothing is like Him (42:11), so we cannot picture how. He is near to the one who asks (2:186).',
    ],
    asked:
      'где аллах|где находится аллах|где живет аллах|где бог|где находится бог|аллах кайда|кудай кайда|аллах каерде|аллах кайсы жерде|where is allah|where is god|where does allah live',
    next: ['whoMadeAllah', 'names99'],
  },
  {
    id: 'exists',
    q: [
      'Откуда мы знаем, что Аллах есть?',
      'Аллах бар экенин кайдан билебиз?',
      'How do we know Allah exists?',
    ],
    a: [
      'Коран зовёт подумать: разве люди возникли сами собой, разве сами себя сотворили (52:35)? В небесах и земле, в смене ночи и дня есть знамения для тех, кто размышляет (3:190). А сердце находит покой, поминая Аллаха (13:28).',
      'Куран ойлонууга чакырат: адамдар өзүнөн өзү пайда болдубу же өздөрүн өздөрү жараттыбы (52:35)? Асмандар менен жерде, түн менен күндүн алмашышында ойлонгондорго белгилер бар (3:190). Жүрөк болсо Аллахты эскергенде тынчыйт (13:28).',
      'The Quran invites us to think: did people come about by themselves, or did they create themselves (52:35)? In the heavens and the earth, in the turn of night and day, there are signs for those who reflect (3:190). And hearts find rest in remembering Allah (13:28).',
    ],
    asked:
      'не верю в бога|не верю в аллаха|не верю что|атеист*|сомнева* … аллах*|сомнева* в вере|сомнения в вере|сомнева* в исламе|кудайга ишенбе*|аллахка ишенбе*|ыйманым … шек*|believe in god|believe in allah|atheis*|doubt* … faith|losing … faith|есть ли аллах|есть ли бог|существует ли аллах|существует ли бог|аллах существует|бог существует|что аллах есть|что бог есть|доказательств* … аллаха|доказательств* … бога|доказать … аллах|доказать … бог|аллах барбы|кудай барбы|аллах … бар экен*|кудай … бар экен*|does allah exist|does god exist|is there a god|is god real|is allah real|proof of god|proof of allah|allah exists|god exists',
    next: ['whoMadeAllah', 'purpose'],
  },
  {
    id: 'purpose',
    q: ['В чём смысл жизни?', 'Жашоонун маңызы эмнеде?', 'What is the purpose of life?'],
    a: [
      'Аллах сотворил людей, чтобы они поклонялись Ему (51:56), и дал жизнь и смерть как испытание: чьи дела окажутся лучше (67:2). Поклонение — это и намаз, и честный труд, и забота о близких. Кто живёт так, тому обещана прекрасная жизнь (16:97).',
      'Аллах адамдарды Өзүнө ибадат кылуу үчүн жараткан (51:56), өмүр менен өлүмдү сыноо кылган: кимдин иши жакшыраак болот (67:2). Ибадат — бул намаз да, ак эмгек да, жакындарга кам көрүү да. Ушундай жашаганга жакшы өмүр убада кылынган (16:97).',
      'Allah created people to worship Him (51:56) and made life and death a test of whose deeds are best (67:2). Worship is prayer, and honest work, and caring for those close to you. A good life is promised to those who live so (16:97).',
    ],
    asked:
      'смысл жизни|смысл нашей жизни|зачем мы живем|для чего мы живем|зачем живет человек|для чего … создал* … люд*|зачем … создал* … люд*|зачем … сотворил|для чего … сотворил|цель жизни|жашоонун маңызы|жашоонун мааниси|жашоонун максаты|өмүрдүн маңызы|эмне үчүн жашайбыз|эмнеге жашайбыз|эмне үчүн … жаратты|эмне үчүн … жараткан|purpose of life|meaning of life|why are we here|why did … create us|why did … create people',
    next: ['destiny', 'trials'],
  },
  {
    id: 'sunniShia',
    q: [
      'Чем отличаются сунниты и шииты?',
      'Сүнниттер менен шииттердин айырмасы эмнеде?',
      'What is the difference between Sunni and Shia?',
    ],
    a: [
      'Они разошлись после смерти Пророка, мир ему: шииты считают, что общиной должны были руководить Али и его потомки, а сунниты признают всех четырёх халифов. Мусульмане Кыргызстана — сунниты. Коран велит держаться вместе и не разделяться (3:103): верующие — братья (49:10).',
      'Алар Пайгамбар, ага салам болсун, дүйнөдөн өткөндөн кийин бөлүнгөн: шииттер элди Али менен анын урпактары башкарышы керек болчу дейт, сүнниттер төрт халифтин баарын тааныйт. Кыргызстандын мусулмандары — сүнниттер. Куран бирге болуп, бөлүнбөөгө буюрат (3:103): момундар — бир туугандар (49:10).',
      'They parted after the death of the Prophet, peace be upon him: the Shia hold that Ali and his descendants should have led the community, while the Sunnis accept all four caliphs. The Muslims of Kyrgyzstan are Sunni. The Quran tells us to hold together and not be divided (3:103): believers are brothers (49:10).',
    ],
    asked: 'шиит*|шиа|шиизм*|суннит*|сүннит*|сүнний*|shia|shiite*|sunni|sunnis',
    next: ['mazhab', 'sahaba'],
  },
  {
    id: 'hadith',
    q: ['Что такое хадис?', 'Хадис деген эмне?', 'What is a hadith?'],
    a: [
      'Хадис — рассказ о том, что Пророк Мухаммад, мир ему, говорил, делал или одобрял. Самые надёжные сборники составили аль-Бухари и Муслим. Коран велит брать то, что дал Посланник (59:7).',
      'Хадис — Мухаммад пайгамбардын, ага салам болсун, айткан сөзү, кылган иши жана жактырганы тууралуу баян. Эң ишенимдүү жыйнактарды аль-Бухари менен Муслим түзгөн. Куран Элчи бергенди алууга буюрат (59:7).',
      'A hadith is a report of what the Prophet Muhammad, peace be upon him, said, did or approved. The most reliable collections are those of al-Bukhari and Muslim. The Quran tells us to take what the Messenger gives (59:7).',
    ],
    whole: 'хадис|хадисы|хадисов|хадистер|hadith|hadiths|hadeeth',
    open: 'hadith',
    next: ['sunnah', 'quran'],
  },
  {
    id: 'sunnah',
    q: ['Что такое сунна?', 'Сүннөт деген эмне?', 'What is the Sunnah?'],
    a: [
      'Сунна — путь Пророка Мухаммада, мир ему: его слова, дела и то, что он одобрял. Её узнают из хадисов. В Посланнике Аллаха прекрасный пример для верующих (33:21).',
      'Сүннөт — Мухаммад пайгамбардын, ага салам болсун, жолу: сөздөрү, иштери жана жактырганы. Аны хадистерден билебиз. Аллахтын Элчисинде момундар үчүн эң жакшы үлгү бар (33:21).',
      'The Sunnah is the way of the Prophet Muhammad, peace be upon him: his words, his deeds and what he approved. We know it from the hadiths. In the Messenger of Allah there is an excellent example (33:21).',
    ],
    whole: 'сунна|сунны|сунну|сунне|суннат|сүннөт|sunnah|sunna',
    next: ['hadith', 'degrees'],
  },
  {
    id: 'quranNumbers',
    q: [
      'Сколько сур и аятов в Коране?',
      'Куранда канча сүрө жана аят бар?',
      'How many surahs and ayahs are in the Quran?',
    ],
    a: [
      'В Коране 114 сур и, по самому распространённому счёту, 6236 аятов. Для чтения его делят на 30 частей, джузов. Самая длинная сура — Аль-Бакара, 286 аятов, самая короткая — Аль-Каусар, 3 аята (108:1).',
      'Куранда 114 сүрө жана эң кеңири таралган эсеп боюнча 6236 аят бар. Окуу үчүн ал 30 бөлүккө, параларга бөлүнөт. Эң узун сүрө — Аль-Бакара, 286 аят, эң кыскасы — Аль-Каусар, 3 аят (108:1).',
      'The Quran has 114 surahs and, by the most common count, 6236 ayahs. For reading it is divided into 30 parts, juz. The longest surah is Al-Baqarah, 286 ayahs; the shortest is Al-Kawthar, 3 ayahs (108:1).',
    ],
    asked: [
      'сколько|канча|how many|самая длинная|самая короткая|самая большая|самая маленькая|эң узун|эң кыска|longest|shortest',
      'сур|сура|суры|сүрө|сүрөсү|сүрөлөр|аят|аята|аятов|аяты|аяттар|джуз*|пара|surah|surahs|chapters|ayah|ayahs|ayat|verses|juz',
    ],
    not: 'в суре|сүрөсүндө|сүрөдө|in surah',
    open: 'quran',
    next: ['quran', 'learnQuran'],
  },
  {
    id: 'quran',
    q: ['Что такое Коран?', 'Куран деген эмне?', 'What is the Quran?'],
    a: [
      'Коран — слово Аллаха, которое ангел Джибриль принёс Пророку Мухаммаду, мир ему (2:97). Он ниспослан в месяц рамадан как руководство для людей (2:185).',
      'Куран — Аллахтын сөзү, аны Жебирейил периште Мухаммад пайгамбарга, ага салам болсун, алып келген (2:97). Ал рамазан айында адамдарга туура жол көрсөтүү үчүн түшүрүлгөн (2:185).',
      'The Quran is the word of Allah, which the angel Jibril brought to the Prophet Muhammad, peace be upon him (2:97). It was sent down in the month of Ramadan as guidance for people (2:185).',
    ],
    asked:
      'кто написал коран|кто создал коран|автор корана|откуда … коран|как появился коран|куранды ким жаз*|куран ким жаз*|куран кайдан кел*|who wrote … quran|author of … quran|where … quran come from',
    whole:
      'коран|куран|курани|куран карим|куран и карим|коран карим|священный коран|ыйык куран|quran|koran|holy quran|the quran',
    open: 'quran',
    next: ['quranNumbers', 'learnQuran'],
  },
  {
    id: 'sharia',
    q: ['Что такое шариат?', 'Шарият деген эмне?', 'What is sharia?'],
    a: [
      'Шариат — путь, который Аллах указал верующим: вера, поклонение, семья, торговля, отношения с людьми. Его берут из Корана и сунны. Аллах велел следовать ему, а не желаниям незнающих (45:18).',
      'Шарият — Аллах момундарга көрсөткөн жол: ыйман, ибадат, үй-бүлө, соода, адамдар менен мамиле. Ал Куран менен сүннөттөн алынат. Аллах билбегендердин каалоосун эмес, ушул жолду ээрчүүгө буюрган (45:18).',
      'Sharia is the way Allah has shown to believers: faith, worship, family, trade, dealing with people. It is taken from the Quran and the Sunnah. Allah tells us to follow it, not the wishes of those who do not know (45:18).',
    ],
    whole:
      'шариат|шариата|шарият|законы шариата|шарият мыйзамы|шарият мыйзамдары|sharia|shariah|sharia law',
    next: ['mazhab', 'degrees'],
  },
  {
    id: 'tawhid',
    q: ['Что такое таухид?', 'Таухид деген эмне?', 'What is tawhid?'],
    a: [
      'Таухид — единобожие: вера в то, что Аллах один, и поклонение только Ему (112:1). С этим приходил каждый посланник: нет божества, кроме Него (21:25).',
      'Таухид — Аллах жалгыз деп ишенүү жана Ага гана сыйынуу (112:1). Ар бир пайгамбар ушуну менен келген: Андан башка кудай жок (21:25).',
      'Tawhid is belief in the One God, and worship of Him alone (112:1). Every messenger came with it: there is no god but Him (21:25).',
    ],
    asked: 'таухид*|тавхид*|таухит*|единобожи*|tawhid|tawheed|tauhid|monotheism',
    next: ['shirk', 'shahada'],
  },
  {
    id: 'shirk',
    q: ['Что такое ширк?', 'Ширк деген эмне?', 'What is shirk?'],
    a: [
      'Ширк — придавать Аллаху сотоварищей: поклоняться или молиться кому-то, кроме Него. Коран называет это великой несправедливостью (31:13). Такой грех не прощается (4:48), если человек не раскаялся; но при жизни дверь покаяния открыта (39:53).',
      'Ширк — Аллахка шерик кошуу: Андан башкага сыйынуу же жалбаруу. Куран муну чоң зулум деп атайт (31:13). Адам тообо кылбаса, мындай күнөө кечирилбейт (4:48), бирок тирүүсүндө тообо эшиги ачык (39:53).',
      'Shirk is giving Allah partners: worshipping or praying to anyone besides Him. The Quran calls it a great wrong (31:13). It is not forgiven (4:48) if a person does not repent, but while we live the door of repentance is open (39:53).',
    ],
    asked:
      'ширк*|арбак* … сыйын*|мазар* … сыйын*|арбак* … сура*|молиться … предк*|просить … у духов|просить … у мертв*|просить … у умерш*|pray … to the dead|ask … the dead|многобожи*|идолопоклон*|бутпарас*|бутка табын*|shirk|polytheism|idolatry',
    next: ['tawhid', 'fortune'],
  },
  {
    id: 'faith',
    q: ['Во что верит мусульманин?', 'Ыймандын шарттары кайсы?', 'What does a Muslim believe in?'],
    a: [
      'В Аллаха, Его ангелов, Писания и посланников (2:285), в Последний день (4:136) и в предопределение (54:49). Веру объясняет хадис о том, как к Пророку, мир ему, пришёл ангел Джибриль (Бухари, 50).',
      'Аллахка, Анын периштелерине, китептерине жана пайгамбарларына (2:285), Акырет күнүнө (4:136) жана тагдырга (54:49) ишенет. Ыйманды Жебирейил периштенин Пайгамбарга, ага салам болсун, келгени тууралуу хадис түшүндүрөт (Бухари, 50).',
      'In Allah, His angels, His books and His messengers (2:285), in the Last Day (4:136) and in the divine decree (54:49). Faith is explained in the hadith of how the angel Jibril came to the Prophet, peace be upon him (Bukhari, 50).',
    ],
    asked:
      'столп* вер*|столп* имана|шесть столпов|6 столпов|во что вер*|алты шарт*|6 шарт*|ыйман* шарт*|ыйман* алты*|алты ыйман*|ыйман* түркү*|эмнеге ишен*|articles of faith|pillars of faith|pillars of iman|six pillars|muslim* believe*',
    whole: 'иман|имана|вера|ыйман|iman|faith',
    next: ['pillars', 'destiny'],
  },
  {
    id: 'pillars',
    q: [
      'Какие пять столпов ислама?',
      'Исламдын беш парзы кайсы?',
      'What are the five pillars of Islam?',
    ],
    a: [
      'Их пять: свидетельство веры (шахада), намаз, закят, хадж и пост в рамадан. Так их назвал Пророк, мир ему (Бухари, 8).',
      'Алар бешөө: келме-шахада айтуу, намаз окуу, зекет берүү, ажылыкка баруу жана рамазан орозосун кармоо. Пайгамбар, ага салам болсун, ушундай деген (Бухари, 8).',
      'There are five: the testimony of faith (shahada), prayer, zakat, the pilgrimage and fasting in Ramadan. So the Prophet, peace be upon him, named them (Bukhari, 8).',
    ],
    asked:
      'столп* ислам*|пять столпов|5 столпов|столпы|основы ислама|беш парз*|беш тирег*|5 тирег*|ислам* … тирек*|ислам* … тирег*|5 парз*|ислам* парз*|ислам* түркү*|ислам* шарт*|five pillars|pillars of islam|5 pillars',
    next: ['shahada', 'faith'],
  },
  {
    id: 'names99',
    q: ['Сколько имён у Аллаха?', 'Аллахтын канча ысымы бар?', 'How many names does Allah have?'],
    a: [
      'У Аллаха самые прекрасные имена, по ним к Нему и обращаются (7:180). В хадисе говорится о девяноста девяти (Бухари, 2736). Несколько имён стоят подряд в суре Аль-Хашр (59:23).',
      'Аллахтын эң сонун ысымдары бар, Ага ошолор менен дуба кылышат (7:180). Хадисте токсон тогуз ысым жөнүндө айтылат (Бухари, 2736). Бир нече ысым Аль-Хашр сүрөсүндө катар турат (59:23).',
      'Allah has the most beautiful names, and we call on Him by them (7:180). A hadith speaks of ninety-nine (Bukhari, 2736). Several of them stand together in surah Al-Hashr (59:23).',
    ],
    asked:
      'имена аллаха|имен аллаха|имен у аллаха|имена у аллаха|99 имен*|девяносто девять имен|аллахтын … ысым*|аллахтын аттары|99 ысым*|99 ат*|токсон тогуз ысым*|асма* уль хусна|асма ул хусна|асмауль хусна|names of allah|99 names|names does allah|asma ul husna',
    next: ['tawhid', 'howDua'],
  },
  {
    id: 'becomeMuslim',
    q: ['Как принять ислам?', 'Исламды кантип кабыл алат?', 'How do I become a Muslim?'],
    a: [
      'Скажите с верой в сердце: «Ашхаду алля иляха илля-Ллах, ва ашхаду анна Мухаммадан расулю-Ллах». Этого достаточно, и прежнее прощается (8:38). Дальше понемногу: намаз, короткие суры, ближайшая мечеть.',
      'Чын жүрөктөн ишенип айтыңыз: «Ашхаду аллаа илааха иллаллаах, ва ашхаду анна Мухаммадан расуулуллаах». Ушул жетиштүү, мурункусу кечирилет (8:38). Андан ары акырындап: намаз, кыска сүрөлөр, жакынкы мечит.',
      'Say with faith in your heart: “Ashhadu alla ilaha illa-llah, wa ashhadu anna Muhammadan rasulu-llah”. That is enough, and what came before is forgiven (8:38). Then step by step: prayer, short surahs, a mosque nearby.',
    ],
    asked:
      'принять ислам|принимать ислам|принимают ислам|приняли ислам|принял ислам|новообращ*|жаңы мусулман*|мусулман болду*|мусулман болгум*|мусулман болом*|new muslim|new to islam|приняла ислам|стать мусульман*|стать мусульманкой|исламды … кабыл*|исламга кир*|мусулман болууну|мусулман болуу үчүн|become … muslim|becoming … muslim|convert to islam|converting to islam|accept islam|embrace islam',
    open: 'prayerGuide',
    next: ['shahada', 'startPrayer'],
  },
  {
    id: 'shahada',
    q: ['Что такое шахада?', 'Келме-шахада деген эмне?', 'What is the shahada?'],
    a: [
      'Шахада — свидетельство веры: нет божества, кроме Аллаха (47:19), Мухаммад — Посланник Аллаха (48:29). По-арабски: «Ля иляха илля-Ллах, Мухаммадун расулю-Ллах». Кто произносит её с верой, становится мусульманином.',
      'Келме-шахада — ыймандын күбөлүгү: Аллахтан башка кудай жок (47:19), Мухаммад — Аллахтын Элчиси (48:29). Арабча: «Лаа илааха иллаллаах, Мухаммадур расуулуллаах». Аны ишеним менен айткан адам мусулман болот.',
      'The shahada is the testimony of faith: there is no god but Allah (47:19), Muhammad is the Messenger of Allah (48:29). In Arabic: “La ilaha illa-llah, Muhammadun rasulu-llah”. Whoever says it with faith becomes a Muslim.',
    ],
    asked:
      'шахада|шахаду|шахаде|шахады|шаадат|шахадат*|келме|келмени|келимени|келиме|калима|калиму|калиме|свидетельств* веры|shahada|shahadah|kalima|testimony of faith',
    next: ['becomeMuslim', 'pillars'],
  },
  {
    id: 'mazhab',
    q: ['Что такое мазхаб?', 'Мазхаб деген эмне?', 'What is a madhhab?'],
    a: [
      'Мазхаб — школа учёных, которая объясняет, как применять Коран и сунну. У суннитов их четыре: ханафитский, маликитский, шафиитский и ханбалитский. В Кыргызстане следуют ханафитскому, по нему сделан и раздел о намазе здесь.',
      'Мазхаб — Куран менен сүннөттү кантип колдонууну түшүндүргөн аалымдардын мектеби. Сүнниттерде алар төртөө: ханафи, малики, шафии жана ханбали. Кыргызстанда ханафи мазхабын карманышат, бул жердеги намаз бөлүмү да ошол боюнча.',
      'A madhhab is a school of scholars that explains how to apply the Quran and the Sunnah. Sunnis have four: Hanafi, Maliki, Shafii and Hanbali. In Kyrgyzstan people follow the Hanafi school, and the prayer guide here is made by it.',
    ],
    asked:
      'кайсы мазхаб*|кайсы мазхап*|какой мазхаб*|какого мазхаб*|какому мазхаб*|мазхаб* … кыргыз*|кыргыз* … мазхаб*|мазхаб* … выбр*|мазхаб* … танда*|мазхаб* … смен*|смен* … мазхаб*|мазхаб* … алмаш*|which madhhab|which madhab|change … madhhab|ханафи*|шафии*|абу ханиф*|имам азам*|имам агзам*|маликит*|ханбал*|abu hanif*|shafi*',
    whole:
      'мазхаб*|мазхап*|сколько мазхаб*|какие мазхаб*|какой мазхаб*|канча мазхаб*|кайсы мазхаб*|четыре мазхаба|4 мазхаба|төрт мазхаб*|ханафит* мазхаб*|ханафи* мазхаб*|madhhab*|madhab*|mazhab*|four madhhabs|hanafi|hanafi madhhab',
    next: ['degrees', 'sharia'],
  },
  {
    id: 'degrees',
    q: [
      'Чем отличаются фарз, ваджиб и сунна?',
      'Парз, важип, сүннөт деген эмне?',
      'What are fard, wajib and sunnah?',
    ],
    a: [
      'Фарз — обязательное, оставить его грех. Ваджиб тоже обязателен, но довод о нём не такой прямой: так различают ханафиты. Сунна — то, что делал Пророк, мир ему, за неё награда; нафиля — добровольное сверх этого.',
      'Парз — милдеттүү, аны таштоо күнөө. Важип да милдеттүү, бирок далили анчалык ачык эмес: ханафилер ушинтип ажыратат. Сүннөт — Пайгамбар, ага салам болсун, кылган иш, ага сооп бар; нафил — өз каалоосу менен кошумча кылынган иш.',
      'Fard is an obligation, and leaving it is a sin. Wajib is binding too, but its proof is less direct: this is how the Hanafis tell them apart. Sunnah is what the Prophet, peace be upon him, used to do, and it is rewarded; nafl is voluntary, on top of that.',
    ],
    asked:
      'фар* … ваджиб* … сунн*|парз* … важи* … сүннөт*|fard … wajib … sunnah|разница между фар*|чем отличает* фар*|парз менен сүннөт*|фарз и сунн*|фард и сунн*|difference between fard',
    whole: 'фарз|фард|парз|ваджиб|важиб|важип|вужуб|нафиля|нафл|нафил|нафиль|fard|fardh|wajib|nafl',
    next: ['sunnah', 'mazhab'],
  },
  {
    id: 'halalWord',
    q: ['Что такое халяль и харам?', 'Халал менен арам деген эмне?', 'What are halal and haram?'],
    a: [
      'Халяль — дозволенное, харам — запретное, макрух — нежелательное. Называть запретным то, что Аллах не запрещал, нельзя (16:116). Состав продукта проверит раздел «Халяль?».',
      'Халал — уруксат, арам — тыюу салынган, макрүү — жактырылбаган нерсе. Аллах тыйбаганды өз алдынча арам деп айтууга болбойт (16:116). Товардын курамын «Халалбы?» бөлүмү текшерет.',
      'Halal is what is allowed, haram is what is forbidden, makruh is what is disliked. One must not call forbidden what Allah has not forbidden (16:116). The “Halal?” section checks what is in a product.',
    ],
    whole:
      'халяль|халал|харам|арам|макрух|макрүү|макруу|халяль … харам|халал … арам|харам … халяль|арам … халал|halal|haram|makruh|halal … haram',
    open: 'halal',
    next: ['pork', 'alcohol'],
  },
  {
    id: 'bismillah',
    q: ['Что значит бисмиллях?', 'Бисмиллах деген эмне?', 'What does bismillah mean?'],
    a: [
      '«Бисмилляхир-рахманир-рахим» — «Во имя Аллаха, Милостивого, Милосердного» (1:1). С этих слов начинают чтение Корана, еду (Бухари, 5376) и любое доброе дело.',
      '«Бисмиллахир-рахманир-рахим» — «Ырайымдуу, Мээримдүү Аллахтын аты менен» дегени (1:1). Куран окууну, тамакты (Бухари, 5376) жана ар бир жакшы ишти ушул сөз менен баштайбыз.',
      '“Bismillahir-rahmanir-rahim” means “In the name of Allah, the Gracious, the Merciful” (1:1). We begin reading the Quran, eating (Bukhari, 5376) and every good deed with these words.',
    ],
    asked: 'бисмил*|бисмел*|бисимил*|bismil*|basmala',
    next: ['duaFood', 'alhamdulillah'],
  },
  {
    id: 'alhamdulillah',
    q: ['Что значит альхамдулиллях?', 'Алхамдулиллах деген эмне?', 'What does alhamdulillah mean?'],
    a: [
      '«Альхамдулиллях» — «хвала Аллаху» (1:2). Так говорят в радости, после еды (Бухари, 5458), чихнув (Бухари, 6224) и на вопрос «как дела».',
      '«Алхамдулиллах» — «Аллахка мактоо болсун» дегени (1:2). Аны кубанганда, тамактан кийин (Бухари, 5458), чүчкүргөндө (Бухари, 6224) жана «кандайсыз» деген суроого айтабыз.',
      '“Alhamdulillah” means “praise be to Allah” (1:2). We say it in joy, after eating (Bukhari, 5458), after a sneeze (Bukhari, 6224) and when asked how we are.',
    ],
    asked: [
      'альхамд*|алхамд*|аль хамд*|ал хамд*|эльхамд*|элхамд*|хамдулил*|alhamd*|al hamd*|hamdulil*|хвала аллаху',
      MEANING,
    ],
    next: ['subhanallah', 'mashallah'],
  },
  {
    id: 'subhanallah',
    q: ['Что значит субханаллах?', 'Субханаллах деген эмне?', 'What does subhanallah mean?'],
    a: [
      '«Субханаллах» — «Пречист Аллах»: у Него нет никакого недостатка. Так говорят, удивившись чему-то, и после каждого намаза (Бухари, 843).',
      '«Субханаллах» — «Аллах аруу, кемчиликсиз» дегени. Аны бир нерсеге таң калганда жана ар бир намаздан кийин айтабыз (Бухари, 843).',
      '“Subhanallah” means “glory be to Allah”: He is free of any flaw. We say it when something amazes us, and after every prayer (Bukhari, 843).',
    ],
    asked: ['субхан*|субхон*|subhan*', MEANING],
    open: 'tasbih',
    next: ['afterPrayer', 'alhamdulillah'],
  },
  {
    id: 'allahuakbar',
    q: ['Что значит Аллаху акбар?', 'Аллаху акбар деген эмне?', 'What does Allahu akbar mean?'],
    a: [
      '«Аллаху акбар» — «Аллах превыше всего». С этих слов начинается намаз, ими же начинается азан. Поминание Аллаха важнее всего (29:45).',
      '«Аллаху акбар» — «Аллах баарынан улук» дегени. Намаз ушул сөз менен башталат, азан да ошондой. Аллахты эскерүү баарынан маанилүү (29:45).',
      '“Allahu akbar” means “Allah is greater than everything”. The prayer begins with these words, and so does the call to it. The remembrance of Allah is greatest (29:45).',
    ],
    asked: [
      'аллаху акбар|аллах акбар|алла акбар|аллоху акбар|такбир*|allahu akbar|allah akbar|takbir',
      MEANING,
    ],
    next: ['adhan', 'subhanallah'],
  },
  {
    id: 'astaghfirullah',
    q: ['Что значит астагфируллах?', 'Астагфируллах деген эмне?', 'What does astaghfirullah mean?'],
    a: [
      '«Астагфируллах» — «прошу у Аллаха прощения». Нух, мир ему, говорил своему народу: просите прощения у вашего Господа, ведь Он Всепрощающий (71:10).',
      '«Астагфируллах» — «Аллахтан кечирим сурайм» дегени. Нух, ага салам болсун, элине: Раббиңерден кечирим сурагыла, Ал көп кечиргич, деген (71:10).',
      '“Astaghfirullah” means “I ask Allah for forgiveness”. Nuh, peace be upon him, told his people: ask your Lord for forgiveness, for He is ever forgiving (71:10).',
    ],
    asked: 'астагфир*|астаг фир*|астахфир*|истигфар*|истиғфар*|astaghfir*|astagfir*|istighfar*',
    next: ['duaMorning', 'nuh'],
  },
  {
    id: 'inshallah',
    q: ['Что значит иншаллах?', 'Инша Аллах деген эмне?', 'What does inshallah mean?'],
    a: [
      '«Ин ша Аллах» — «если пожелает Аллах». Эти слова говорят о будущем: Коран учит не обещать «я сделаю это завтра» (18:23), не добавив их (18:24).',
      '«Ин шаа Аллах» — «Аллах кааласа» дегени. Аны келечек тууралуу айтканда кошобуз: Куран «муну эртең кылам» деп (18:23) бул сөзсүз айтпоого үйрөтөт (18:24).',
      '“In sha Allah” means “if Allah wills”. We say it of the future: the Quran teaches not to promise “I will do it tomorrow” (18:23) without adding it (18:24).',
    ],
    asked: 'иншал*|инша аллах|ин ша аллах|иншаалла*|иншоал*|inshal*|insha allah|in sha allah',
    next: ['mashallah', 'destiny'],
  },
  {
    id: 'mashallah',
    q: ['Что значит машаллах?', 'Машаллах деген эмне?', 'What does mashallah mean?'],
    a: [
      '«Ма ша Аллах» — «так пожелал Аллах». Говорят, когда что-то радует глаз, чтобы помнить, от Кого это благо (18:39).',
      '«Маа шаа Аллах» — «Аллах ушундай каалады» дегени. Көзгө жаккан нерсени көргөндө айтабыз: ал жакшылык Кимден экенин эстеш үчүн (18:39).',
      '“Ma sha Allah” means “so Allah willed”. We say it when something pleases the eye, to remember Whose gift it is (18:39).',
    ],
    asked: [
      'машал*|ма ша аллах|маша аллах|машаалл*|mashal*|masha allah|ma sha allah|вид* красив*|вижу красив*|увид* красив*|кооз нерсе*|something beautiful',
      `${MEANING}|когда|говорить|говорят|сказать|качан|айт*|say|when`,
    ],
    next: ['evilEye', 'alhamdulillah'],
  },
  {
    id: 'amin',
    q: ['Что значит аминь?', 'Аамийн деген эмне?', 'What does amin mean?'],
    a: [
      '«Амин» — «О Аллах, прими». Говорят после дуа и после суры Аль-Фатиха в намазе (Бухари, 780).',
      '«Аамийн» — «Оо Аллах, кабыл кыл» дегени. Аны дубадан кийин жана намазда Аль-Фатиха сүрөсүнөн кийин айтабыз (Бухари, 780).',
      '“Amin” means “O Allah, accept it”. We say it after a dua, and after surah Al-Fatihah in the prayer (Bukhari, 780).',
    ],
    asked: ['амин|аминь|аамин|аамийн|оомийин|омийин|оомин|amin|ameen|amen', MEANING],
    next: ['howDua'],
  },
  {
    id: 'salamWord',
    q: ['Как отвечать на салам?', 'Саламга кантип жооп берет?', 'How do I answer salam?'],
    a: [
      '«Ассаляму алейкум» — «мир вам». На приветствие отвечают лучшим или тем же (4:86): «Ва алейкуму ссалям ва рахматуллахи ва баракатух».',
      '«Ассалому алайкум» — «силерге тынчтык болсун» дегени. Саламга андан жакшы же ошондой эле жооп берилет (4:86): «Ва алайкум ассалом ва рахматуллахи ва баракатух».',
      '“As-salamu alaykum” means “peace be upon you”. We answer a greeting with a better one or the same (4:86): “Wa alaykumu s-salam wa rahmatullahi wa barakatuh”.',
    ],
    asked: [
      'салам|салама|саламга|саламды|саляму|ассалам*|ассалом*|алейкум*|salam|salaam|assalam*',
      'что значит|что означает|как отвеч*|как ответить|чем ответить|что ответить|алик|ответ на|отвечать|деген эмне|мааниси|кантип жооп|жооп бер*|mean|means|meaning|answer|reply|respond',
    ],
    next: ['salawat'],
  },
  {
    id: 'fatwa',
    q: ['Что такое фетва?', 'Фатва деген эмне?', 'What is a fatwa?'],
    a: [
      'Фетва — ответ знающего учёного на вопрос, что об этом говорит вера. Её даёт муфтий, а не приложение и не интернет. Коран учит: не знаете — спросите тех, кто знает (16:43). В Кыргызстане вопросы принимает муфтият.',
      'Фатва — бир маселе боюнча динде эмне деп айтылганына билимдүү аалымдын жообу. Аны колдонмо же интернет эмес, муфтий берет. Куран үйрөтөт: билбесеңер, билгендерден сурагыла (16:43). Кыргызстанда суроолорду муфтият кабыл алат.',
      'A fatwa is a learned scholar’s answer to what the faith says on a matter. A mufti gives it, not an app and not the internet. The Quran teaches: if you do not know, ask those who do (16:43). In Kyrgyzstan the muftiate takes questions.',
    ],
    whole:
      'фетва|фетву|фетвы|фатва|фатваны|фатвалар|муфтий|муфтия|муфтият|муфтията|муфтияте|муфтиятка|fatwa|fatwas|mufti',
    next: ['sharia', 'mazhab'],
  },
  {
    id: 'tafsir',
    q: ['Что такое тафсир?', 'Тафсир деген эмне?', 'What is tafsir?'],
    a: [
      'Тафсир — разъяснение Корана: когда ниспослан аят, что значат его слова, чему он учит. Перевод передаёт смысл коротко, тафсир раскрывает его. Аллах ниспослал Писание, чтобы над его аятами размышляли (38:29).',
      'Тафсир — Курандын чечмелениши: аят качан түшкөн, сөздөрү эмнени билдирет, эмнеге үйрөтөт. Котормо маанисин кыскача берет, тафсир аны кеңири ачат. Аллах Китепти аяттары жөнүндө ой жүгүртсүн деп түшүргөн (38:29).',
      'Tafsir is the explanation of the Quran: when an ayah came down, what its words mean and what it teaches. A translation gives the sense in brief, a tafsir opens it up. Allah sent the Book down so that people reflect on its ayahs (38:29).',
    ],
    whole:
      'тафсир|тафсиры|тафсира|тафсиры корана|тафсир корана|тапсир|тафсири|куран тафсири|толкование|толкование корана|tafsir|tafseer|quran tafsir',
    next: ['quran', 'learnQuran'],
  },
  {
    id: 'madrasa',
    q: ['Что такое медресе?', 'Медресе деген эмне?', 'What is a madrasa?'],
    a: [
      'Медресе — школа, где учат Корану, арабскому языку и основам веры. Первые слова откровения — «Читай во имя твоего Господа» (96:1). Начать можно и здесь: в разделе «Учёба» есть арабские буквы и короткие суры.',
      'Медресе — Куранга, араб тилине жана ыйман негиздерине үйрөткөн мектеп. Аяндын алгачкы сөздөрү — «Оку, Жараткан Раббиңдин ысымы менен!» (96:1). Бул жерден да баштаса болот: «Окуу» бөлүмүндө араб тамгалары жана кыска сүрөлөр бар.',
      'A madrasa is a school of the Quran, the Arabic language and the basics of faith. The first words of revelation are “Read in the name of your Lord” (96:1). You can begin here as well: the Learn section has the Arabic letters and short surahs.',
    ],
    whole: 'медресе|медреседе|медресеге|медресени|мадраса|madrasa|madrasah|medrese',
    open: 'learn',
    next: ['learnQuran', 'memorize'],
  },
  {
    id: 'revelation',
    q: ['Как был ниспослан Коран?', 'Куран кантип түшүрүлгөн?', 'How was the Quran revealed?'],
    a: [
      'Первые слова — «Читай» (96:1) — Пророк, мир ему, услышал от Джибриля в пещере Хира у Мекки (Бухари, 3). Дальше Коран приходил частями двадцать три года (17:106): сначала в Мекке, потом в Медине.',
      'Алгачкы сөз — «Оку» (96:1) — Пайгамбарыбызга, ага салам болсун, Мекке жанындагы Хира үңкүрүндө Жебирейил аркылуу келген (Бухари, 3). Андан кийин Куран жыйырма үч жыл бөлүп-бөлүп түшкөн (17:106): адегенде Меккеде, анан Мединада.',
      'The first word, “Read” (96:1), came to the Prophet, peace be upon him, through Jibril in the cave of Hira near Mecca (Bukhari, 3). The Quran then came in parts over twenty-three years (17:106): first in Mecca, then in Medina.',
    ],
    asked: [
      'ниспослан*|ниспосыла*|откровени*|появился|первая сура|первый аят|первые аяты|первая … сура|түшкөн|түшүрүл*|аян|аяндын|биринчи аят*|биринчи … сүрө*|биринчи түш*|reveal*|revelation*|first surah|first ayah',
      'коран*|куран*|сура|суры|сүрө*|аят*|откровени*|аян*|quran|surah|ayah|revelation*',
    ],
    not: 'пророк* … умер|қадр|кадыр түн*|ночь',
    whole: 'хира|пещера хира|хира үңкүрү|откровение|вахий|вахи|вахй|wahy|cave of hira|hira',
    next: ['quran', 'qadr'],
  },
  {
    id: 'closer',
    q: ['Как укрепить веру?', 'Ыйманды кантип бекемдесе болот?', 'How do I strengthen my faith?'],
    a: [
      'Начните с обязательного: оно приближает к Аллаху больше всего (Бухари, 6502). Добавьте одно малое дело и делайте его каждый день: постоянное Аллах любит больше (Бухари, 6464). Вера то растёт, то слабеет, а сердце оживает, когда поминаешь Аллаха (13:28).',
      'Парздан баштаңыз: Аллахка эң көп жакындаткан ошол (Бухари, 6502). Бир кичине ишти кошуп, күн сайын кылыңыз: үзгүлтүксүздү Аллах көбүрөөк жакшы көрөт (Бухари, 6464). Ыйман бирде көбөйүп, бирде алсырайт, жүрөк Аллахты эстегенде тирилет (13:28).',
      'Begin with what is obligatory: it brings you closest to Allah (Bukhari, 6502). Add one small deed and do it every day: Allah loves most what is constant (Bukhari, 6464). Faith grows and weakens, and the heart revives when you remember Allah (13:28).',
    ],
    asked:
      'укрепить веру|не чувствую … аллах*|не чувствую … вер*|аллахты сезбей*|ыйманымды сезбей*|feel … allah|усилить веру|вера слаб*|вера … слаб*|слаб* вера|слаб* иман|иман … слаб*|иман упал|поднять иман|повысить иман|ближе к аллаху|приблизи* к аллаху|хорош* мусульманин*|хорош* мусульманк*|лучш* мусульманин*|настоящ* мусульманин*|стать праведн*|ыйманым … алсыра*|ыйман* … бекемде*|ыйман* … күчөт*|ыйманым төмөн*|аллахка жакында*|аллахка … жакын*|жакшы мусулман*|strengthen … faith|strengthen … iman|low iman|iman … low|closer to allah|better muslim|good muslim',
    next: ['startPrayer', 'dhikr'],
  },
  {
    id: 'bidah',
    q: ['Что такое бидаа?', 'Бидаат деген эмне?', 'What is bidah?'],
    a: [
      'Бидаа — новшество в самом поклонении: что внесли в веру, не относящееся к ней, то будет отвергнуто (Бухари, 2697). Телефон, машина и другие вещи быта сюда не относятся. О частных случаях учёные спорят, поэтому не спешите обвинять других.',
      'Бидаат — ибадаттын өзүндөгү жаңылык: динге тиешеси жок нерсени киргизишсе, ал четке кагылат (Бухари, 2697). Телефон, унаа сыяктуу турмуш буюмдары буга кирбейт. Айрым маселелерде аалымдар талашат, ошондуктан башкаларды күнөөлөөгө шашпаңыз.',
      'Bidah is a novelty in worship itself: whatever is brought into the faith and does not belong to it is rejected (Bukhari, 2697). A phone, a car and other everyday things are not part of this. On particular cases scholars argue, so do not hurry to blame others.',
    ],
    asked:
      'бидъа*|бидаа|бидаат*|бидат*|бида|нововведени* в религи*|новшеств* в религи*|bidah|bid ah|bidat',
    next: ['sunnah', 'mawlid'],
  },
  {
    id: 'groups',
    q: [
      'Как относиться к течениям в исламе?',
      'Исламдагы агымдарга кантип мамиле кылуу керек?',
      'What about groups within Islam?',
    ],
    a: [
      'Судить течения приложение не берётся. Держитесь Корана и сунны, учитесь у имама своей мечети и не зовите мусульманина неверующим (Бухари, 6104). Аллах велел держаться вместе (3:103). Если зовут к насилию или к тайне от семьи, уходите.',
      'Агымдарды бул колдонмо соттобойт. Куран менен сүннөттү карманып, мечитиңиздин имамынан үйрөнүңүз жана мусулманды капыр дебеңиз (Бухари, 6104). Аллах чогуу болууга буюрган (3:103). Зордукка же үй-бүлөдөн жашырууга чакырышса, кетиңиз.',
      'This app does not judge groups. Hold to the Quran and the sunnah, learn from the imam of your mosque and do not call a Muslim an unbeliever (Bukhari, 6104). Allah told us to hold together (3:103). If someone calls you to violence or to secrets from your family, walk away.',
    ],
    asked:
      'салафи*|мусулман* … бөлүн*|ислам* … бөлүн*|мусульман* … раздел*|ислам* … раздел*|muslim* … divided|muslim* … split|ваххаб*|вахаб*|суфи|суфии|суфиев|суфизм*|суфист*|таблиг*|таблиик*|хизб*|ихван*|кораниты|ахмади*|течени* в исламе|исламск* течени*|секта|секты|сектант*|агым|агымдар*|даават|дааватчы*|даваатчы*|такфир*|salafi*|wahhabi*|sufi|sufis|sufism|tablighi*|sect|sects|groups within islam',
    next: ['mazhab', 'sunniShia'],
  },
  {
    id: 'evolution',
    q: [
      'Что ислам говорит об эволюции?',
      'Ислам эволюция жөнүндө эмне дейт?',
      'What does Islam say about evolution?',
    ],
    a: [
      'Коран учит: Адама Аллах создал из глины (38:71), и от него с супругой произошли все люди (4:1). Как менялись растения и животные, прямо не сказано, и верующие учёные думают об этом по-разному. Изучать творение Коран зовёт (29:20).',
      'Куран үйрөтөт: Аллах Адамды чоподон жараткан (38:71), бардык адамдар андан жана жубайынан тараган (4:1). Өсүмдүктөр менен жаныбарлар кантип өзгөргөнү ачык айтылган эмес, ыймандуу окумуштуулар ар кандай ойлошот. Жаратууну изилдөөгө Куран чакырат (29:20).',
      'The Quran teaches that Allah made Adam from clay (38:71), and all people came from him and his wife (4:1). How plants and animals changed is not stated, and believing scientists think about it in different ways. The Quran calls us to study creation (29:20).',
    ],
    asked: 'эволюци*|дарвин*|от обезьян*|маймылдан*|evolution|darwin*|from apes|from monkeys',
    next: ['adam', 'nature'],
  },
  {
    id: 'nature',
    q: [
      'Есть ли в Коране динозавры и другие планеты?',
      'Куранда динозаврлар жана башка планеталар барбы?',
      'Are dinosaurs and other planets in the Quran?',
    ],
    a: [
      'Прямо о них не сказано: Коран ведёт человека, а не заменяет учебник. Но в нём есть слова, что Аллах творит и то, о чём вы не ведаете (16:8), и призыв ходить по земле и смотреть, как началось творение (29:20).',
      'Алар жөнүндө ачык айтылган эмес: Куран адамга жол көрсөтөт, окуу китебин алмаштырбайт. Бирок анда Аллах силер билбеген нерселерди да жаратат деп айтылат (16:8), жер кезип, жаратуу кантип башталганын көрүүгө чакырат (29:20).',
      'They are not named: the Quran guides people, it does not replace a textbook. But it says that Allah creates what you do not know (16:8), and it calls us to travel the earth and see how creation began (29:20).',
    ],
    asked: 'динозавр*|инопланет*|планет*|космос*|космонавт*|dinosaur*|alien*|planet*|outer space',
    next: ['heavens', 'exists'],
  },
];
