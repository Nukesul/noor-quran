import type { Fact } from './types';

/** The other prophets: "when did Isa die" is not about Muhammad. */
const OTHERS =
  'иса|ису|исе|исы|ыйса*|иисус*|муса|мусу|мусе|мусы|моисе*|ибрахим*|ибрагим*|ыбрайым*|авраам*|адам*|нух*|нук|юсуф*|жусуп*|юнус*|жунус*|дауд*|давуд*|давид*|сулейман*|сулайман*|соломон*|айюб*|аюб*|аюп*|jesus|moses|abraham|noah|adam|joseph|solomon|david';

/** Prophets and people. Everything here is told as the Quran tells it. */
export const PEOPLE: readonly Fact[] = [
  {
    id: 'prophetWives',
    q: [
      'Почему у Пророка было несколько жён?',
      'Эмне үчүн Пайгамбардын бир нече жубайы болгон?',
      'Why did the Prophet have several wives?',
    ],
    a: [
      'Четверть века у Пророка, мир ему, была одна жена, Хадиджа. После её смерти он женился чаще на вдовах, заботясь о них и сближая племена, а жёны передали людям, как он жил дома. Коран называет их матерями верующих (33:6).',
      'Чейрек кылым бою Пайгамбарыбыздын, ага салам болсун, бир гана жубайы болгон — Хадижа. Ал каза болгондон кийин көбүнчө жесирлерге үйлөнүп, аларга кам көргөн, урууларды жакындаштырган; жубайлары анын үйдөгү жашоосун элге жеткирген. Куран аларды ыймандуулардын энелери деп атайт (33:6).',
      'For a quarter of a century the Prophet, peace be upon him, had one wife, Khadijah. After her death he married mostly widows, caring for them and bringing tribes together, and his wives passed on how he lived at home. The Quran calls them mothers of the believers (33:6).',
    ],
    asked: [
      'пророк*|пайгамбар*|мухаммад*|мухаммед*|prophet*|muhammad',
      'сколько жен|несколько жен|много жен|столько жен|жены|жен|женился|женился много|канча аял*|көп аял*|канча жубай*|бир нече жубай*|жубайлары|аялдары|wives|married so|marry so',
    ],
    not: 'права|относи*|обраща*|хадиджа*|айша*|аиш*',
    next: ['aisha', 'prophetLife'],
  },
  {
    id: 'aisha',
    q: ['Кто такая Аиша?', 'Айша ким болгон?', 'Who was Aisha?'],
    a: [
      'Аиша, да будет доволен ею Аллах, — жена Пророка, мир ему, дочь Абу Бакра и мать верующих (33:6). Она передала множество хадисов, и сподвижники шли к ней за знанием. Когда её оклеветали, Аллах оправдал её в Коране (24:11).',
      'Айша, Аллах андан ыраазы болсун, — Пайгамбарыбыздын, ага салам болсун, жубайы, Абу Бакрдын кызы, ыймандуулардын энеси (33:6). Ал көп хадис жеткирген, сахабалар андан илим сурашкан. Ага жалаа жабылганда, Аллах аны Куранда актаган (24:11).',
      'Aisha, may Allah be pleased with her, was the wife of the Prophet, peace be upon him, the daughter of Abu Bakr and a mother of the believers (33:6). She passed on many hadiths, and the companions came to her for knowledge. When she was slandered, Allah cleared her in the Quran (24:11).',
    ],
    whole:
      'аиша|аишу|аише|аиши|айша|айшу|айше|аиша жена|айша апабыз|айша эне|айша энебиз|aisha|aishah|ayesha|aysha',
    next: ['prophetWives', 'sahaba'],
  },
  {
    id: 'prophets',
    q: [
      'Сколько пророков названо в Коране?',
      'Куранда канча пайгамбар аталган?',
      'How many prophets does the Quran name?',
    ],
    a: [
      'По именам — двадцать пять: Адам, Нух, Ибрахим, Муса, Иса, Мухаммад и другие, мир им всем. Были и посланники, о которых Коран не рассказал (4:164). Последний из пророков — Мухаммад, мир ему (33:40).',
      'Аты менен жыйырма беш пайгамбар: Адам, Нух, Ибрахим, Муса, Иса, Мухаммад жана башкалар, баарына салам болсун. Куран айтып бербеген пайгамбарлар да болгон (4:164). Пайгамбарлардын акыркысы — Мухаммад, ага салам болсун (33:40).',
      'Twenty-five by name: Adam, Nuh, Ibrahim, Musa, Isa, Muhammad and others, peace be upon them all. There were also messengers the Quran does not tell about (4:164). The last of the prophets is Muhammad, peace be upon him (33:40).',
    ],
    asked: [
      'сколько|канча|how many|назови|перечисли|имена|список|ысымдары|аттары|names|list',
      'пророк|пророков|пророки|пророка|посланников|пайгамбар|пайгамбарлар*|prophets|messengers',
    ],
    not: 'жен|жены|детей|дети|аял*|бала*|уул*|кыз*|лет|жаш*|wives|children|years|old',
    whole: 'пророки|пророков|пайгамбарлар|prophets|посланники',
    next: ['adam', 'musa'],
  },
  {
    id: 'adam',
    q: ['Кто такой Адам?', 'Адам Ата ким?', 'Who was Adam?'],
    a: [
      'Адам, мир ему, — первый человек и пророк. Аллах создал его из праха (3:59) и научил именам всех вещей (2:31). Адам и его жена ошиблись, но раскаялись (7:23), и Аллах принял его покаяние (2:37).',
      'Адам, ага салам болсун, — алгачкы адам жана пайгамбар. Аллах аны топурактан жаратып (3:59), бардык нерсенин ысымын үйрөткөн (2:31). Адам менен жубайы жаңылышып, өкүнүшкөн (7:23), Аллах анын тообосун кабыл алган (2:37).',
      'Adam, peace be upon him, was the first human being and a prophet. Allah created him from dust (3:59) and taught him the names of all things (2:31). Adam and his wife erred and repented (7:23), and Allah accepted his repentance (2:37).',
    ],
    whole:
      'адам|адама|адаме|адаму|адам ата|адам ата … обо эне*|адам ата эне*|адам атанын|адам … хава|адам … ева|обо эне|обо эненин|хава|хавва|ева|первый человек|первом человеке|первого человека|биринчи адам|алгачкы адам|adam|adam … eve|eve|hawwa|first human|first man',
    next: ['nuh', 'shaytan'],
  },
  {
    id: 'nuh',
    q: ['Кто такой пророк Нух?', 'Нух пайгамбар ким?', 'Who was Nuh?'],
    a: [
      'Нух, мир ему, звал свой народ к Аллаху тысячу лет без пятидесяти (29:14). По велению Аллаха он построил ковчег (11:37). Верующие спаслись в нём, а остальных погубил потоп (29:15).',
      'Нух, ага салам болсун, элин Аллахка элүү жылы кем миң жыл чакырган (29:14). Аллахтын буйругу менен кеме жасаган (11:37). Момундар кемеде аман калып, калганын топон суу каптаган (29:15).',
      'Nuh, peace be upon him, called his people to Allah for a thousand years less fifty (29:14). At Allah’s command he built the ark (11:37). The believers were saved in it, and the flood took the rest (29:15).',
    ],
    asked:
      'ковчег|ковчега|ковчеге|нух* … кеме*|кеме* … нух*|нух* … потоп*|потоп* … нух*|нух* … топон*|noah* … ark|nuh … ark|ark … noah|ark … nuh',
    whole:
      'нух|нуха|нухе|нуху|нухтун|нук|ной|ноя|ное|nuh|noah|ноев ковчег|топон суу|потоп|всемирный потоп',
    next: ['ibrahim', 'prophets'],
  },
  {
    id: 'ibrahim',
    q: ['Кто такой пророк Ибрахим?', 'Ибрахим пайгамбар ким?', 'Who was Ibrahim?'],
    a: [
      'Ибрахим, мир ему, отказался от идолов своего народа и поклонялся одному Аллаху. Его бросили в огонь, но Аллах сделал огонь прохладой (21:69). С сыном Исмаилом он поднял основание Каабы (2:127), и Аллах назвал его возлюбленным (4:125).',
      'Ибрахим, ага салам болсун, элинин буттарынан баш тартып, жалгыз Аллахка сыйынган. Аны отко салышканда, Аллах отту муздак кылган (21:69). Уулу Исмаил менен Каабанын пайдубалын көтөргөн (2:127), Аллах аны Өзүнө дос туткан (4:125).',
      'Ibrahim, peace be upon him, left the idols of his people and worshipped Allah alone. He was thrown into a fire, and Allah made the fire cool (21:69). With his son Ismail he raised the foundations of the Kaaba (2:127), and Allah took him as a close friend (4:125).',
    ],
    whole: 'ибрахим*|ибрагим*|ыбрайым*|авраам*|ibrahim|abraham',
    next: ['ismail', 'kaaba'],
  },
  {
    id: 'ismail',
    q: ['Кто такой пророк Исмаил?', 'Исмаил пайгамбар ким?', 'Who was Ismail?'],
    a: [
      'Исмаил, мир ему, — сын Ибрахима. Отец увидел во сне, что приносит сына в жертву, и оба покорились Аллаху (37:102), но Он заменил сына великой жертвой (37:107). Об этом напоминает праздник Курбан-байрам.',
      'Исмаил, ага салам болсун, — Ибрахимдин уулу. Атасы түшүндө уулун курмандыкка чалып жатканын көрүп, экөө тең Аллахка моюн сунган (37:102), бирок Аллах уулдун ордуна чоң курмандык берген (37:107). Курман айт ушуну эскертет.',
      'Ismail, peace be upon him, was the son of Ibrahim. His father saw in a dream that he was sacrificing his son, and both submitted to Allah (37:102), but He gave a great sacrifice in the son’s place (37:107). The feast of Eid al-Adha recalls this.',
    ],
    whole: 'исмаил*|ысмайыл*|измаил*|ismail|ishmael',
    next: ['kurban', 'zamzam'],
  },
  {
    id: 'yusuf',
    q: ['Кто такой пророк Юсуф?', 'Юсуф пайгамбар ким?', 'Who was Yusuf?'],
    a: [
      'Юсуф, мир ему, — сын пророка Якуба. Братья бросили его в колодец (12:15), но Аллах дал ему власть в Египте (12:56), и он простил братьев (12:92). Его истории посвящена целая сура, двенадцатая.',
      'Юсуф, ага салам болсун, — Якуб пайгамбардын уулу. Бир туугандары аны кудукка таштаган (12:15), бирок Аллах ага Мисирде бийлик берген (12:56), ал туугандарын кечирген (12:92). Анын окуясына бүтүндөй бир сүрө арналган, он экинчи сүрө.',
      'Yusuf, peace be upon him, was the son of the prophet Yaqub. His brothers threw him into a well (12:15), but Allah gave him authority in Egypt (12:56), and he forgave his brothers (12:92). A whole surah, the twelfth, tells his story.',
    ],
    whole: 'юсуф*|йусуф*|жусуп*|иосиф*|yusuf|joseph',
    next: ['musa', 'forgive'],
  },
  {
    id: 'musa',
    q: ['Кто такой пророк Муса?', 'Муса пайгамбар ким?', 'Who was Musa?'],
    a: [
      'Муса, мир ему, — пророк, с которым Аллах говорил (4:164) и которому дал Писание (2:53). Он вывел свой народ от Фараона: ударил посохом по морю, и оно расступилось (26:63).',
      'Муса, ага салам болсун, — Аллах сүйлөшкөн (4:164) жана китеп берген пайгамбар (2:53). Ал элин Фараондон алып чыккан: таягы менен деңизди чапканда, деңиз жарылып жол ачылган (26:63).',
      'Musa, peace be upon him, was the prophet to whom Allah spoke (4:164) and gave the Scripture (2:53). He led his people away from Pharaoh: he struck the sea with his staff, and it parted (26:63).',
    ],
    whole: 'муса|мусу|мусе|мусы|мусаны|мусанын|моисе*|musa|moses',
    next: ['isa', 'yunus'],
  },
  {
    id: 'yunus',
    q: ['Кто такой пророк Юнус?', 'Юнус пайгамбар ким?', 'Who was Yunus?'],
    a: [
      'Юнус, мир ему, в гневе ушёл от своего народа, и его проглотила рыба (37:142). Из темноты он воззвал: «Нет божества, кроме Тебя! Пречист Ты! Воистину, я был одним из беззаконников!» (21:87), и Аллах спас его (21:88).',
      'Юнус, ага салам болсун, элине ачууланып кетип калганда, аны чоң балык жутуп койгон (37:142). Ал караңгылыктан Аллахка жалбарып, өз күнөөсүн мойнуна алган (21:87), Аллах аны куткарган (21:88).',
      'Yunus, peace be upon him, left his people in anger, and a fish swallowed him (37:142). Out of the darkness he called: “There is no god but You! Glory be to You! I was one of the wrongdoers” (21:87), and Allah saved him (21:88).',
    ],
    whole: 'юнус*|йунус*|жунус*|зуннун|иона|ионы|ионе|yunus|jonah',
    next: ['ayyub', 'howDua'],
  },
  {
    id: 'ayyub',
    q: ['Кто такой пророк Айюб?', 'Аюб пайгамбар ким?', 'Who was Ayyub?'],
    a: [
      'Айюб, мир ему, терпел тяжёлую болезнь и потерю близких, и Аллах назвал его терпеливым (38:44). Он попросил: «Меня коснулось зло, а ведь Ты — Милосерднейший из милосердных» (21:83), и Аллах избавил его и вернул ему семью (21:84).',
      'Аюб, ага салам болсун, оор ооруга жана жакындарынан ажыроого чыдаган, Аллах аны сабырдуу деп атаган (38:44). Ал: «Мени зыян каптады, Сен ырайымдуулардын эң ырайымдуусусуң», — деп жалбарган (21:83), Аллах аны куткарып, үй-бүлөсүн кайтарган (21:84).',
      'Ayyub, peace be upon him, bore a grave illness and the loss of his family, and Allah called him patient (38:44). He prayed: “Harm has touched me, and You are the Most Merciful of the merciful” (21:83), and Allah healed him and gave him back his family (21:84).',
    ],
    whole: 'айюб*|аюб*|аюп*|айуб*|эйюб*|иов|иова|иове|ayyub|ayub',
    next: ['yunus', 'dawud'],
  },
  {
    id: 'dawud',
    q: ['Кто такой пророк Дауд?', 'Дауд пайгамбар ким?', 'Who was Dawud?'],
    a: [
      'Дауд, мир ему, — пророк, которому дан Забур (17:55). Горы и птицы славили Аллаха вместе с ним, а железо стало мягким в его руках (34:10). Сын Дауда — Сулейман, мир ему.',
      'Дауд, ага салам болсун, — Забур берилген пайгамбар (17:55). Тоолор менен куштар аны менен бирге Аллахты даңктаган, темир анын колунда жумшарган (34:10). Анын уулу — Сулайман, ага салам болсун.',
      'Dawud, peace be upon him, was the prophet given the Zabur (17:55). The mountains and the birds praised Allah with him, and iron grew soft in his hands (34:10). His son was Sulayman, peace be upon him.',
    ],
    whole: 'дауд*|давуд*|даут*|давид*|dawud|dawood|david',
    next: ['sulayman'],
  },
  {
    id: 'sulayman',
    q: ['Кто такой пророк Сулейман?', 'Сулайман пайгамбар ким?', 'Who was Sulayman?'],
    a: [
      'Сулейман, мир ему, — сын Дауда. Аллах научил его языку птиц (27:16), в его войске были джинны, люди и птицы (27:17). Он просил у Аллаха сил быть благодарным за эту милость (27:19).',
      'Сулайман, ага салам болсун, — Дауддун уулу. Аллах ага куштардын тилин үйрөткөн (27:16), анын кошуунунда жиндер, адамдар жана куштар болгон (27:17). Ал ушул жакшылыкка шүгүр кылууга күч сураган (27:19).',
      'Sulayman, peace be upon him, was the son of Dawud. Allah taught him the speech of birds (27:16); in his army were jinn, people and birds (27:17). He asked Allah to help him be grateful for this favour (27:19).',
    ],
    whole: 'сулейман*|сулайман*|соломон*|sulayman|suleiman|solomon',
    next: ['dawud', 'jinn'],
  },
  {
    id: 'isa',
    q: ['Кто такой Иса?', 'Иса пайгамбар ким?', 'Who was Isa (Jesus)?'],
    a: [
      'Иса, мир ему, — посланник Аллаха, сын Марьям (4:171). Он родился без отца, по слову «Будь!», как и Адам (3:59). Он раб и пророк Аллаха (19:30), а не Бог и не сын Бога, и его не распяли (4:157).',
      'Иса, ага салам болсун, — Аллахтын элчиси, Марямдын уулу (4:171). Ал Адам сыяктуу эле «Бол!» деген сөз менен атасыз төрөлгөн (3:59). Ал — Аллахтын кулу жана пайгамбары (19:30), Кудай да, Кудайдын уулу да эмес, аны асып өлтүрүшкөн эмес (4:157).',
      'Isa, peace be upon him, is a messenger of Allah, the son of Maryam (4:171). He was born without a father, by the word “Be!”, like Adam (3:59). He is a servant and a prophet of Allah (19:30), not God or the son of God, and he was not crucified (4:157).',
    ],
    whole:
      'иса|ису|исе|исы|исаны|исанын|ыйса*|иса масих|иисус*|иисус христос|isa|isa jesus|jesus|jesus christ',
    next: ['maryam', 'prophets'],
  },
  {
    id: 'maryam',
    q: ['Кто такая Марьям?', 'Марям ким?', 'Who was Maryam?'],
    a: [
      'Марьям, мир ей, — мать пророка Исы. Аллах избрал её и возвысил над женщинами миров (3:42). Она родила сына, хотя её не касался ни один мужчина (3:47). Её именем названа девятнадцатая сура.',
      'Марям, ага салам болсун, — Иса пайгамбардын энеси. Аллах аны тандап, ааламдагы аялдардан жогору кылган (3:42). Эркек киши тийбесе да, ал уулду болгон (3:47). Он тогузунчу сүрө анын аты менен аталган.',
      'Maryam, peace be upon her, was the mother of the prophet Isa. Allah chose her above the women of the worlds (3:42). She bore a son though no man had touched her (3:47). The nineteenth surah bears her name.',
    ],
    whole:
      'марьям*|марям*|мариям*|бүбү мариям|мария|марию|марии|дева мария|maryam|mary|virgin mary',
    next: ['isa'],
  },
  {
    id: 'prophetLife',
    q: [
      'Когда жил пророк Мухаммад?',
      'Мухаммад пайгамбар качан жашаган?',
      'When did the Prophet Muhammad live?',
    ],
    a: [
      'Пророк Мухаммад, мир ему, родился в Мекке около 570 года. В сорок лет ему пришло первое откровение, через тринадцать лет он переселился в Медину и прожил там ещё десять (Бухари, 3851). Он умер в шестьдесят три года.',
      'Мухаммад пайгамбар, ага салам болсун, болжол менен 570-жылы Меккеде төрөлгөн. Кырк жашында ага биринчи аян келген, он үч жылдан кийин Мединага көчүп, ал жерде дагы он жыл жашаган (Бухари, 3851). Ал алтымыш үч жашында дүйнөдөн өткөн.',
      'The Prophet Muhammad, peace be upon him, was born in Mecca about the year 570. Revelation first came to him at forty; thirteen years later he moved to Medina and lived there ten more (Bukhari, 3851). He died at sixty-three.',
    ],
    asked: [
      'пророк*|пайгамбар*|мухаммад*|мухаммед*|мухамед*|мухамад*|prophet*|muhammad|mohammed',
      'родился|рождени*|умер|умерла|скончал*|сколько лет|лет было|жил|когда жил|возраст*|төрөлгөн|туулган|туулуп|жашаган|жашап|канча жаш*|жашында|өлгөн|кайтыш|каза|дүйнөдөн|born|birth|die|died|death|how old|age|live|lived',
    ],
    not: OTHERS,
    next: ['sahaba', 'mecca'],
  },
  {
    id: 'hijra',
    q: ['Что такое хиджра?', 'Хижра деген эмне?', 'What is the Hijra?'],
    a: [
      'Хиджра — переселение Пророка, мир ему, из Мекки в Медину. Коран напоминает о том пути: их было двое в пещере, и он сказал спутнику: «Не скорби, Аллах с нами» (9:40). С того года ведут мусульманский календарь.',
      'Хижра — Пайгамбардын, ага салам болсун, Меккеден Мединага көчүшү. Куран ошол жолду эскерет: үңкүрдө экөө эле, ал жолдошуна: «Кайгырба, Аллах биз менен» — деген (9:40). Мусулмандардын календары ошол жылдан башталат.',
      'The Hijra is the move of the Prophet, peace be upon him, from Mecca to Medina. The Quran recalls that journey: they were two in a cave, and he told his companion, “Do not grieve, Allah is with us” (9:40). The Muslim calendar is counted from that year.',
    ],
    asked: 'из мекки в медину|меккеден мединага|переселени* … медин*|mecca to medina',
    whole: 'хиджра|хиджры|хиджру|хижра|hijra|hijrah',
    next: ['prophetLife', 'mecca'],
  },
  {
    id: 'sahaba',
    q: ['Кто такие сподвижники?', 'Сахабалар кимдер?', 'Who were the companions?'],
    a: [
      'Сподвижники (сахабы) видели Пророка, мир ему, и уверовали в него. Аллах доволен первыми из них (9:100). После Пророка, мир ему, общиной руководили четверо: Абу Бакр, Умар, Усман и Али, да будет доволен ими Аллах.',
      'Сахабалар Пайгамбарды, ага салам болсун, көрүп, ага ыйман келтирген адамдар. Аллах алардын алгачкыларына ыраазы (9:100). Пайгамбардан, ага салам болсун, кийин элди төртөө башкарган: Абу Бакр, Умар, Усман жана Али, Аллах аларга ыраазы болсун.',
      'The companions (sahaba) saw the Prophet, peace be upon him, and believed in him. Allah is pleased with the first of them (9:100). After the Prophet, peace be upon him, four men led the community: Abu Bakr, Umar, Uthman and Ali, may Allah be pleased with them.',
    ],
    asked:
      'сподвижник*|сахаб*|праведн* халиф*|четыре халифа|4 халифа|төрт халиф*|sahaba*|companions|four caliphs|rightly guided',
    whole:
      'абу бакр*|абубакр*|абу бакир*|умар|умара|омор|усман|усмана|осмон|али|халифы|халифтер|халиф|caliphs',
    next: ['prophetLife', 'hadith'],
  },
  {
    id: 'spousePrayer',
    q: [
      'Муж не молится, что делать?',
      'Жолдошум намаз окубайт, эмне кылам?',
      'My husband does not pray, what do I do?',
    ],
    a: [
      'Заставить сердце нельзя, а пример сильнее упрёков: молитесь сами и зовите с собой мягко. Аллах велит звать семью к намазу и быть терпеливым (20:132), говорить мудро и по-доброму (16:125). Просите об этом в дуа.',
      'Жүрөктү зордоого болбойт, бирок үлгү жемеден күчтүү: өзүңүз окуңуз жана жумшак чакырыңыз. Аллах үй-бүлөнү намазга чакырып, сабырдуу болууну буюрат (20:132), акылмандык менен жакшы сөз айтууну үйрөтөт (16:125). Муну дубада сураңыз.',
      'A heart cannot be forced, and example is stronger than reproach: pray yourself, and invite them gently. Allah commands to call the family to prayer and to be patient (20:132), and to speak with wisdom and kindness (16:125). Ask for this in your duas.',
    ],
    asked: [
      'муж*|жена|жены|жену|супруг*|семья|семью|родители|родителей|родные|мама|папа|брат|сестра|друг|жолдош*|күйөө*|аялым*|жубай*|үй бүлө*|энем|апам|атам|иним|досум|husband|wife|spouse|family|parents|friend',
      'не молит*|не молят*|не читает намаз|не читают намаз|не делает намаз|не делают намаз|не совершает намаз|не совершают намаз|намаз не читает|намаз не делает|намаз окубай*|does not pray|do not pray|doesnt pray|doesn t pray|dont pray|don t pray',
    ],
    next: ['startPrayer', 'quarrel'],
  },
];
