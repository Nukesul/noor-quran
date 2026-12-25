import type { StepId } from '../../services/prayerGuide/steps';

/**
 * Explanations for the prayer guide: the Hanafi school, men's prayer, after
 * «Нур аль-Изах» (ash-Shurunbulali). These are instructions, not quotations:
 * the words said in the prayer live in words.ts, sliced from hadith.
 */
type L = { ru: string; ky: string; en: string };
/** One thing to do in each line: this is read standing, with the phone at arm's length. */
type Lines = { ru: string[]; ky: string[]; en: string[] };

export const STEP_TEXT: Record<StepId | 'qiyamNext', { title: L; how: Lines }> = {
  niyyah: {
    title: { ru: 'Намерение', ky: 'Ниет', en: 'Intention' },
    how: {
      ru: [
        'Встаньте лицом к кибле, ноги на ширине ладони.',
        'Намерение — в сердце: знайте, какой намаз совершаете, например «фарз утреннего намаза».',
        'Говорить его вслух не обязательно.',
      ],
      ky: [
        'Кыблага карап туруңуз, буттун ортосу бир алакандай.',
        'Ниет — жүрөктө: кайсы намазды окуп жатканыңызды билиңиз, мисалы «багымдаттын парзы».',
        'Үн чыгарып айтуу шарт эмес.',
      ],
      en: [
        'Stand facing the qibla, feet a hand apart.',
        'The intention is in the heart: know which prayer you are praying, e.g. “the fard of Fajr”.',
        'Saying it aloud is not required.',
      ],
    },
  },
  takbir: {
    title: { ru: 'Начальный такбир', ky: 'Ифтитах такбири', en: 'Opening takbir' },
    how: {
      ru: [
        'Поднимите руки: большие пальцы касаются мочек ушей, ладони смотрят на киблу.',
        'Скажите «Аллаху акбар».',
        'С этого момента вы в намазе: говорить и отвлекаться нельзя.',
      ],
      ky: [
        'Колуңузду көтөрүңүз: баш бармактар кулактын учуна тийип, алакан кыблага карайт.',
        '«Аллаху акбар» деңиз.',
        'Ушул учурдан тартып намаздасыз: сүйлөөгө жана алаксыганга болбойт.',
      ],
      en: [
        'Raise your hands: thumbs touching the earlobes, palms toward the qibla.',
        'Say “Allahu akbar”.',
        'From now on you are in the prayer: no talking, no turning away.',
      ],
    },
  },
  qiyam: {
    title: { ru: 'Стояние', ky: 'Кыям (тик туруу)', en: 'Standing' },
    how: {
      ru: [
        'Правую руку положите на левую, ниже пупка.',
        'Большим пальцем и мизинцем правой руки обхватите запястье левой.',
        'Смотрите на место, куда опуститесь в сажде.',
        'Всё, что ниже, читайте про себя.',
      ],
      ky: [
        'Оң колуңузду сол колуңуздун үстүнө, киндиктин астына коюңуз.',
        'Оң колдун баш бармагы жана чыпалагы менен сол билекти кармаңыз.',
        'Сажда кыла турган жерди караңыз.',
        'Төмөнкүлөрдү ичиңизден окуңуз.',
      ],
      en: [
        'Place the right hand over the left, below the navel.',
        'Hold the left wrist with the right thumb and little finger.',
        'Look at the place of prostration.',
        'Recite all of the below silently.',
      ],
    },
  },
  qiyamNext: {
    title: { ru: 'Стояние', ky: 'Кыям (тик туруу)', en: 'Standing' },
    how: {
      ru: [
        'Со словами «Аллаху акбар» встаньте из сажды, не присаживаясь, опираясь руками на колени.',
        'Сложите руки, как в первом ракаате.',
        'Читайте про себя.',
      ],
      ky: [
        '«Аллаху акбар» деп, саждадан отурбастан, тизеңизге таянып туруңуз.',
        'Колуңузду биринчи ракааттагыдай коюңуз.',
        'Ичиңизден окуңуз.',
      ],
      en: [
        'Say “Allahu akbar” and rise from the prostration without sitting, pushing on your knees.',
        'Fold your hands as in the first rakat.',
        'Recite silently.',
      ],
    },
  },
  qunutTakbir: {
    title: { ru: 'Такбир перед кунутом', ky: 'Кунут алдындагы такбир', en: 'Takbir before qunut' },
    how: {
      ru: [
        'После суры третьего ракаата поднимите руки к ушам, как в начале намаза.',
        'Скажите «Аллаху акбар».',
      ],
      ky: [
        'Үчүнчү ракааттагы сүрөдөн кийин колуңузду намаздын башындагыдай кулагыңызга чейин көтөрүңүз.',
        '«Аллаху акбар» деңиз.',
      ],
      en: [
        'After the surah of the third rakat, raise your hands to your ears, as at the start.',
        'Say “Allahu akbar”.',
      ],
    },
  },
  qunut: {
    title: { ru: 'Дуа кунут', ky: 'Кунут дубасы', en: 'Qunut' },
    how: {
      ru: [
        'Снова сложите руки и прочитайте дуа кунут про себя.',
        'Затем со словами «Аллаху акбар» идите в поясной поклон.',
      ],
      ky: [
        'Колуңузду кайра байлап, кунут дубасын ичиңизден окуңуз.',
        'Андан кийин «Аллаху акбар» деп рукууга барыңыз.',
      ],
      en: ['Fold your hands again and recite the qunut silently.', 'Then bow with “Allahu akbar”.'],
    },
  },
  ruku: {
    title: { ru: 'Поясной поклон (руку)', ky: 'Рукуу', en: 'Bowing (ruku)' },
    how: {
      ru: [
        'Со словами «Аллаху акбар» наклонитесь.',
        'Спина ровная, голова на одной линии со спиной.',
        'Руки обхватывают колени, пальцы раздвинуты.',
      ],
      ky: [
        '«Аллаху акбар» деп эңкейиңиз.',
        'Арка түз, баш арка менен бир сызыкта.',
        'Кол тизени кармап турат, манжалар ачык.',
      ],
      en: [
        'Bow with “Allahu akbar”.',
        'Back straight, head in line with it.',
        'Hands grasp the knees, fingers spread.',
      ],
    },
  },
  qawma: {
    title: { ru: 'Выпрямление', ky: 'Каума (түздөлүү)', en: 'Rising' },
    how: {
      ru: [
        'Выпрямитесь полностью и постойте мгновение.',
        'Когда молитесь одни, говорите обе фразы.',
        'За имамом — только «Раббана ва лякаль хамд».',
      ],
      ky: [
        'Толук түздөлүп, бир аз туруңуз.',
        'Жалгыз окусаңыз, эки сөздү тең айтасыз.',
        'Имамдын артында — «Раббана ва лакал хамд» гана.',
      ],
      en: [
        'Stand fully upright for a moment.',
        'Alone, say both phrases.',
        'Behind an imam, only “Rabbana wa lakal hamd”.',
      ],
    },
  },
  sajda: {
    title: { ru: 'Земной поклон (сажда)', ky: 'Сажда', en: 'Prostration' },
    how: {
      ru: [
        'Со словами «Аллаху акбар» опуститесь: сначала колени, потом ладони, потом нос и лоб.',
        'Лицо — между ладонями.',
        'Локти отведены от тела и не касаются пола, живот не касается бёдер.',
        'Пальцы ног упираются в пол и смотрят на киблу.',
      ],
      ky: [
        '«Аллаху акбар» деп жерге баш коюңуз: адегенде тизе, анан алакан, анан мурун менен маңдай.',
        'Бет — эки алакандын ортосунда.',
        'Чыканак денеден ажырап, жерге тийбейт, ич санга тийбейт.',
        'Буттун манжалары жерге тиреп, кыблага карайт.',
      ],
      en: [
        'Go down with “Allahu akbar”: knees first, then palms, then nose and forehead.',
        'Face between the palms.',
        'Elbows away from the body and off the floor, belly off the thighs.',
        'Toes pressed down and pointing to the qibla.',
      ],
    },
  },
  jalsa: {
    title: {
      ru: 'Сидение между саждами',
      ky: 'Эки сажданын ортосунда отуруу',
      en: 'Sitting between prostrations',
    },
    how: {
      ru: [
        'Со словами «Аллаху акбар» сядьте на левую стопу.',
        'Правую поставьте вертикально, пальцами к кибле.',
        'Руки на бёдрах. Посидите мгновение.',
      ],
      ky: [
        '«Аллаху акбар» деп сол бутуңуздун үстүнө отуруңуз.',
        'Оң бутуңузду тик коюңуз, манжалары кыблага карайт.',
        'Кол — санда. Бир аз отуруңуз.',
      ],
      en: [
        'Sit up with “Allahu akbar” on your left foot.',
        'Keep the right foot upright, toes to the qibla.',
        'Hands on the thighs. Pause a moment.',
      ],
    },
  },
  sajda2: {
    title: { ru: 'Вторая сажда', ky: 'Экинчи сажда', en: 'Second prostration' },
    how: {
      ru: ['Со словами «Аллаху акбар» сделайте вторую сажду, так же, как первую.'],
      ky: ['«Аллаху акбар» деп экинчи сажданы биринчидей кылыңыз.'],
      en: ['With “Allahu akbar”, prostrate a second time, just like the first.'],
    },
  },
  qada: {
    title: { ru: 'Первое сидение', ky: 'Биринчи отуруу (каада)', en: 'First sitting' },
    how: {
      ru: [
        'Сядьте, как между саждами.',
        'Прочитайте только ат-тахият.',
        'Сразу вставайте со словами «Аллаху акбар» на следующий ракаат.',
      ],
      ky: [
        'Эки сажданын ортосундагыдай отуруңуз.',
        'Аттахиятты гана окуңуз.',
        '«Аллаху акбар» деп кийинки ракаатка туруңуз.',
      ],
      en: [
        'Sit as between the prostrations.',
        'Recite only the tashahhud.',
        'Then rise with “Allahu akbar” for the next rakat.',
      ],
    },
  },
  qadaFinal: {
    title: { ru: 'Последнее сидение', ky: 'Акыркы отуруу (каада)', en: 'Final sitting' },
    how: {
      ru: [
        'Сядьте так же.',
        'Прочитайте ат-тахият, салават и дуа.',
        'При словах «ля иляха» поднимите указательный палец правой руки, при «илля-Ллах» опустите.',
      ],
      ky: [
        'Ошондой эле отуруңуз.',
        'Аттахият, салават жана дубаны окуңуз.',
        '«Ля иляха» дегенде оң колдун сөөмөйүн көтөрүп, «илля-Ллах» дегенде түшүрүңүз.',
      ],
      en: [
        'Sit the same way.',
        'Recite the tashahhud, the salawat and a dua.',
        'Raise the right index finger at “la ilaha” and lower it at “illa-Llah”.',
      ],
    },
  },
  salamRight: {
    title: { ru: 'Салам направо', ky: 'Оңго салам', en: 'Salam to the right' },
    how: {
      ru: ['Поверните голову направо, смотрите на плечо.', 'Скажите слова салама.'],
      ky: ['Башыңызды оңго буруп, ийниңизге караңыз.', 'Салам сөзүн айтыңыз.'],
      en: ['Turn your head to the right, looking at your shoulder.', 'Say the salam.'],
    },
  },
  salamLeft: {
    title: { ru: 'Салам налево', ky: 'Солго салам', en: 'Salam to the left' },
    how: {
      ru: ['Поверните голову налево и повторите.', 'Намаз окончен.'],
      ky: ['Башыңызды солго буруп, кайталаңыз.', 'Намаз бүттү.'],
      en: ['Turn to the left and say it again.', 'The prayer is complete.'],
    },
  },
};

export const WUDU: { title: L; steps: L[]; fard: L; breaks: L[] } = {
  title: {
    ru: 'Омовение перед намазом',
    ky: 'Намаздын алдында даарат',
    en: 'Ablution before the prayer',
  },
  steps: [
    {
      ru: 'Намерение в сердце и «Бисмилляхи».',
      ky: 'Жүрөктө ниет жана «Бисмиллях».',
      en: 'Intention in the heart and “Bismillah”.',
    },
    {
      ru: 'Вымойте руки до запястий — 3 раза.',
      ky: 'Колуңузду билегиңизге чейин жууңуз — 3 жолу.',
      en: 'Wash the hands up to the wrists — 3 times.',
    },
    {
      ru: 'Прополощите рот — 3 раза.',
      ky: 'Оозуңузду чайкаңыз — 3 жолу.',
      en: 'Rinse the mouth — 3 times.',
    },
    {
      ru: 'Промойте нос: втяните воду правой рукой, высморкайте левой — 3 раза.',
      ky: 'Мурдуңузга оң кол менен суу тартып, сол кол менен чыгарыңыз — 3 жолу.',
      en: 'Rinse the nose: draw water in with the right hand, blow it out with the left — 3 times.',
    },
    {
      ru: 'Умойте лицо: от начала волос до подбородка, от уха до уха — 3 раза.',
      ky: 'Бетиңизди жууңуз: чачтын башталышынан ээкке чейин, кулактан кулакка чейин — 3 жолу.',
      en: 'Wash the face, hairline to chin, ear to ear — 3 times.',
    },
    {
      ru: 'Вымойте правую руку вместе с локтем, потом левую — по 3 раза.',
      ky: 'Оң колуңузду чыканагыңыз менен кошо, анан солду жууңуз — 3 жолудан.',
      en: 'Wash the right arm including the elbow, then the left — 3 times each.',
    },
    {
      ru: 'Проведите мокрыми руками по всей голове — 1 раз.',
      ky: 'Нымдуу колуңуз менен бүт башыңызга мас тартыңыз — 1 жолу.',
      en: 'Wipe the whole head with wet hands — once.',
    },
    {
      ru: 'Протрите уши: внутри указательными пальцами, снаружи большими. Тыльной стороной пальцев протрите шею.',
      ky: 'Кулагыңыздын ичин сөөмөй менен, сыртын баш бармак менен сүртүңүз. Манжалардын сырты менен мойнуңузга мас тартыңыз.',
      en: 'Wipe the ears, inside with the index fingers, behind with the thumbs; wipe the neck with the backs of the fingers.',
    },
    {
      ru: 'Вымойте правую ногу вместе с щиколоткой, потом левую — по 3 раза. Промойте между пальцами.',
      ky: 'Оң бутуңузду томугуңуз менен кошо, анан солду жууңуз — 3 жолудан. Манжалардын арасын да жууңуз.',
      en: 'Wash the right foot including the ankle, then the left — 3 times each, between the toes too.',
    },
  ],
  fard: {
    ru: 'Обязательно (фарз) только четыре: умыть лицо, вымыть руки с локтями, протереть четверть головы, вымыть ноги со щиколотками. Остальное — сунна.',
    ky: 'Парз төртөө гана: бетти жуу, колду чыканак менен жуу, баштын төрттөн бирине мас тартуу, бутту томук менен жуу. Калганы — сүннөт.',
    en: 'Only four are obligatory (fard): washing the face, the arms with the elbows, wiping a quarter of the head, and washing the feet with the ankles. The rest is sunnah.',
  },
  breaks: [
    {
      ru: 'Всё, что выходит из двух путей (моча, кал, газы).',
      ky: 'Эки жолдон чыккан нерсе (заара, заң, жел).',
      en: 'Anything leaving the two private passages.',
    },
    {
      ru: 'Кровь или гной, вытекшие из раны.',
      ky: 'Жарадан агып чыккан кан же ириң.',
      en: 'Blood or pus flowing out of a wound.',
    },
    { ru: 'Рвота полным ртом.', ky: 'Ооз толо кусуу.', en: 'Vomiting a mouthful.' },
    {
      ru: 'Сон лёжа или облокотившись; потеря сознания.',
      ky: 'Жатып же жөлөнүп уктоо; эс-учун жоготуу.',
      en: 'Sleeping lying down or leaning; losing consciousness.',
    },
    {
      ru: 'Громкий смех во время намаза.',
      ky: 'Намазда катуу күлүү.',
      en: 'Laughing aloud during the prayer.',
    },
  ],
};

export const BREAKS_PRAYER: { title: L; items: L[] } = {
  title: { ru: 'Что нарушает намаз', ky: 'Намазды бузган нерселер', en: 'What breaks the prayer' },
  items: [
    {
      ru: 'Разговор — даже одно слово, даже по забывчивости.',
      ky: 'Сүйлөө — бир эле сөз болсо да, унутуп калса да.',
      en: 'Speaking — even one word, even by mistake.',
    },
    { ru: 'Еда и питьё.', ky: 'Тамак жеп, суу ичүү.', en: 'Eating or drinking.' },
    { ru: 'Смех вслух.', ky: 'Үн чыгарып күлүү.', en: 'Laughing out loud.' },
    {
      ru: 'Поворот груди от киблы.',
      ky: 'Төштү кыбладан буруу.',
      en: 'Turning the chest away from the qibla.',
    },
    {
      ru: 'Много лишних движений — так, что со стороны не видно, что человек молится.',
      ky: 'Көп артык кыймыл — четтен караган адам намаз окуп жатканын билбей калгандай.',
      en: 'Much extra movement — so that an onlooker would not think you are praying.',
    },
    { ru: 'Нарушение омовения.', ky: 'Даараттын бузулушу.', en: 'Losing your wudu.' },
    {
      ru: 'Пропуск обязательного действия (стояния, руку, сажды, последнего сидения).',
      ky: 'Парздарды (кыям, рукуу, сажда, акыркы отуруу) калтыруу.',
      en: 'Leaving out an obligatory act (standing, bowing, prostration, the final sitting).',
    },
  ],
};

export const SAHW: { title: L; when: L; how: L[]; doubt: L } = {
  title: {
    ru: 'Если ошиблись в намазе',
    ky: 'Намазда жаңылсаңыз',
    en: 'If you made a mistake in the prayer',
  },
  when: {
    ru: 'Сажда сахв — два поклона за ошибку. Их делают, если по забывчивости пропустили или задержали ваджиб: забыли первое сидение, забыли суру после Фатихи в первых двух ракаатах фарза, забыли кунут в витре.',
    ky: 'Сахв саждасы — жаңылганда кылынган эки сажда. Унутуп важибди калтырсаңыз же кечиктирсеңиз кылынат: биринчи отурууну унутсаңыз, парздын алгачкы эки ракаатында Фатихадан кийин сүрөнү унутсаңыз, витрде кунутту унутсаңыз.',
    en: 'Sajda sahw is two prostrations for a mistake. They are made when you forgot or delayed a wajib: forgot the first sitting, forgot the surah after the Fatiha in the first two rakats of a fard, forgot the qunut in witr.',
  },
  how: [
    {
      ru: 'В последнем сидении прочитайте только ат-тахият.',
      ky: 'Акыркы отурууда аттахиятты гана окуңуз.',
      en: 'In the final sitting recite only the tashahhud.',
    },
    {
      ru: 'Дайте один салам направо.',
      ky: 'Оңго бир салам бериңиз.',
      en: 'Give one salam to the right.',
    },
    {
      ru: 'Сделайте две сажды с такбирами.',
      ky: 'Такбир менен эки сажда кылыңыз.',
      en: 'Make two prostrations with takbirs.',
    },
    {
      ru: 'Сядьте, прочитайте ат-тахият, салават и дуа, дайте салам в обе стороны.',
      ky: 'Отуруп, аттахият, салават жана дуба окуп, эки тарапка салам бериңиз.',
      en: 'Sit, recite the tashahhud, salawat and dua, and give salam to both sides.',
    },
  ],
  doubt: {
    ru: 'Если пропустили фарз, например сажду, сажда сахв не помогает: пропущенное нужно восполнить, иначе намаз недействителен. Если усомнились, сколько ракаатов прочитали: впервые — начните заново; если сомнения часто — выбирайте то, в чём уверены больше, а если не уверены ни в чём — меньшее число.',
    ky: 'Парзды, мисалы сажданы, калтырсаңыз, сахв саждасы жардам бербейт: аны толуктоо керек, болбосо намаз бузулат. Канча ракаат окуганыңыздан шектенсеңиз: биринчи жолу болсо — кайра баштаңыз; көп шектенсеңиз — көбүрөөк ишенгениңизди тандаңыз, такыр билбесеңиз — азыраагын.',
    en: 'If you left out a fard, such as a prostration, sajda sahw does not fix it: make it up, or the prayer is invalid. If unsure how many rakats you prayed: the first time it happens, start again; if it happens often, go with what you think more likely, and if neither, the smaller number.',
  },
};

export const WITR: { title: L; text: L; qunut: L } = {
  title: { ru: 'Намаз витр', ky: 'Витр намазы', en: 'The witr prayer' },
  text: {
    ru: 'Витр в ханафитском мазхабе — ваджиб: три ракаата одним саламом после ночного намаза и до рассвета. После второго ракаата — сидение с ат-тахият, как в магрибе. В каждом ракаате после Фатихи — сура. В третьем после суры — такбир с поднятием рук и дуа кунут, потом руку.',
    ky: 'Ханафий мазхабында витр — важиб: куптандан кийин таң атканга чейин бир салам менен үч ракаат. Экинчи ракааттан кийин шамдагыдай аттахият менен отуруу. Ар бир ракаатта Фатихадан кийин сүрө. Үчүнчүсүндө сүрөдөн кийин кол көтөрүп такбир, кунут дубасы, анан рукуу.',
    en: 'In the Hanafi school witr is wajib: three rakats with one salam after Isha and before dawn. After the second rakat, a sitting with the tashahhud, as in Maghrib. A surah after the Fatiha in every rakat. In the third, after the surah: takbir with raised hands and the qunut, then the bow.',
  },
  qunut: {
    ru: 'Ханафиты обычно читают «Аллахумма инна наста‘инука…». Её текста нет в сборниках, которые приложение может проверить, поэтому выучите её у имама и добавьте в «Свои тексты». В приложении есть другая дуа кунут: ей Пророк ﷺ научил аль-Хасана для витра (Абу Дауд, № 1425). Она во вкладке «Учёба», в «Дуа на каждый день». Пока не знаете ни одной, ханафитские учёные разрешают читать «Раббана атина…» (аят 2:201).',
    ky: 'Ханафийлер адатта «Аллахумма инна настаъийнука…» дубасын окушат. Анын тексти колдонмо текшере алган жыйнактарда жок, ошондуктан аны имамдан үйрөнүп, «Өз тексттерим» бөлүмүнө кошуңуз. Колдонмодо башка кунут дубасы бар: аны Пайгамбар ﷺ аль-Хасанга витр үчүн үйрөткөн (Абу Дауд, № 1425). Ал «Окуу» өтмөгүндө, «Күнүмдүк дубалар» бөлүмүндө. Бирөөнү да билбей турсаңыз, ханафий аалымдар «Раббана атина…» (2:201 аят) окууга уруксат беришет.',
    en: 'Hanafis usually recite “Allahumma inna nasta‘inuka…”. Its text is not in the collections the app can check, so learn it from an imam and add it to “My own texts”. The app has another qunut: the one the Prophet ﷺ taught al-Hasan for witr (Abu Dawud, no. 1425). It is in the “Learn” tab, under “Everyday duas”. Until you know either, Hanafi scholars allow “Rabbana atina…” (ayah 2:201).',
  },
};

export const GUIDE_NOTE: L = {
  ru: 'Порядок — по ханафитскому мазхабу, по книге «Нур аль-Изах» (аш-Шурунбуляли). Слова намаза — дословно из хадисов, номер указан под каждым. Где намаз женщины отличается, это показано при выборе «Женщина». Покажите эту страницу имаму своей мечети и уточните, если что-то не так.',
  ky: 'Тартиби — ханафий мазхабы боюнча, «Нур аль-Изах» (аш-Шурунбуляли) китебине ылайык. Намаздагы сөздөр — хадистерден сөзмө-сөз, ар биринин астында номери бар. Аялдын намазы айырмаланган жерлер «Аял» тандалганда көрсөтүлөт. Бул баракты мечитиңиздин имамына көрсөтүп, тактап алыңыз.',
  en: 'The order follows the Hanafi school, after «Nur al-Idah» (ash-Shurunbulali). The words of the prayer are verbatim from hadith, each with its number. Where the women’s prayer differs, choose “Women” to see it. Show this page to the imam of your mosque and check anything unclear.',
};

/**
 * Where a woman's prayer differs (Hanafi school, after «Нур аль-Изах» and
 * «Мараки аль-Фалах»): only the steps listed here; the rest is the same.
 */
export const STEP_HOW_WOMEN: Partial<Record<StepId | 'qiyamNext', Lines>> = {
  takbir: {
    ru: [
      'Поднимите руки до плеч, не до ушей. Можно не вынимать их из рукавов.',
      'Скажите «Аллаху акбар».',
      'С этого момента вы в намазе: говорить и отвлекаться нельзя.',
    ],
    ky: [
      'Колуңузду ийниңизге чейин көтөрүңүз, кулакка чейин эмес. Жеңден чыгарбасаңыз да болот.',
      '«Аллаху акбар» деңиз.',
      'Ушул учурдан тартып намаздасыз: сүйлөөгө жана алаксыганга болбойт.',
    ],
    en: [
      'Raise your hands to the shoulders, not the ears. They may stay in the sleeves.',
      'Say “Allahu akbar”.',
      'From now on you are in the prayer: no talking, no turning away.',
    ],
  },
  qiyam: {
    ru: [
      'Правую ладонь положите на левую на груди, не обхватывая запястье.',
      'Смотрите на место, куда опуститесь в сажде.',
      'Всё, что ниже, читайте про себя.',
    ],
    ky: [
      'Оң алаканыңызды сол алаканыңыздын үстүнө, төшүңүзгө коюңуз, билекти кармабаңыз.',
      'Сажда кыла турган жерди караңыз.',
      'Төмөнкүлөрдү ичиңизден окуңуз.',
    ],
    en: [
      'Place the right palm over the left on the chest, without holding the wrist.',
      'Look at the place of prostration.',
      'Recite all of the below silently.',
    ],
  },
  qiyamNext: {
    ru: [
      'Со словами «Аллаху акбар» встаньте.',
      'Снова сложите руки на груди, как в первом ракаате.',
      'Читайте про себя.',
    ],
    ky: [
      '«Аллаху акбар» деп туруңуз.',
      'Колуңузду биринчи ракааттагыдай кайра төшүңүзгө коюңуз.',
      'Ичиңизден окуңуз.',
    ],
    en: [
      'Rise with “Allahu akbar”.',
      'Fold your hands on the chest again, as in the first rakat.',
      'Recite silently.',
    ],
  },
  qunutTakbir: {
    ru: ['После суры третьего ракаата поднимите руки до плеч.', 'Скажите «Аллаху акбар».'],
    ky: [
      'Үчүнчү ракааттагы сүрөдөн кийин колуңузду ийниңизге чейин көтөрүңүз.',
      '«Аллаху акбар» деңиз.',
    ],
    en: [
      'After the surah of the third rakat, raise your hands to the shoulders.',
      'Say “Allahu akbar”.',
    ],
  },
  ruku: {
    ru: [
      'Со словами «Аллаху акбар» наклонитесь чуть меньше, чем мужчины: так, чтобы ладони легли на колени.',
      'Пальцы сомкнуты, локти прижаты к телу.',
    ],
    ky: [
      '«Аллаху акбар» деп эркектерден бир аз азыраак эңкейиңиз: алакан тизеге жеткидей.',
      'Манжалар жабык, чыканак денеге жабышкан.',
    ],
    en: [
      'Bow with “Allahu akbar” a little less than men: enough for the palms to rest on the knees.',
      'Fingers together, elbows close to the body.',
    ],
  },
  sajda: {
    ru: [
      'Со словами «Аллаху акбар» опуститесь собранно: живот прижат к бёдрам.',
      'Предплечья лежат на полу и прижаты к телу.',
      'Лоб и нос на полу.',
    ],
    ky: [
      '«Аллаху акбар» деп жыйнакы баш коюңуз: ич санга жабышкан.',
      'Билек жерде жатып, денеге жабышкан.',
      'Маңдай менен мурун жерде.',
    ],
    en: [
      'Go down with “Allahu akbar”, gathered: belly to the thighs.',
      'Forearms on the floor, close to the body.',
      'Forehead and nose on the floor.',
    ],
  },
  jalsa: {
    ru: [
      'Со словами «Аллаху акбар» сядьте на пол, обе ступни выведите вправо (таваррук).',
      'Руки на бёдрах, пальцы сомкнуты.',
      'Посидите мгновение.',
    ],
    ky: [
      '«Аллаху акбар» деп жерге отуруп, эки бутуңузду оң жакка чыгарыңыз (таваррук).',
      'Кол — санда, манжалар жабык.',
      'Бир аз отуруңуз.',
    ],
    en: [
      'Sit up with “Allahu akbar” on the floor, both feet out to the right (tawarruk).',
      'Hands on the thighs, fingers together.',
      'Pause a moment.',
    ],
  },
  qada: {
    ru: [
      'Сядьте так же, ступни вправо.',
      'Прочитайте только ат-тахият.',
      'Вставайте со словами «Аллаху акбар» на следующий ракаат.',
    ],
    ky: [
      'Ошондой эле бутуңузду оңго чыгарып отуруңуз.',
      'Аттахиятты гана окуңуз.',
      '«Аллаху акбар» деп кийинки ракаатка туруңуз.',
    ],
    en: [
      'Sit the same way, feet out to the right.',
      'Recite only the tashahhud.',
      'Then rise with “Allahu akbar” for the next rakat.',
    ],
  },
  qadaFinal: {
    ru: [
      'Сядьте так же, ступни вправо.',
      'Прочитайте ат-тахият, салават и дуа.',
      'При «ля иляха» поднимите указательный палец, при «илля-Ллах» опустите.',
    ],
    ky: [
      'Ошондой эле бутуңузду оңго чыгарып отуруңуз.',
      'Аттахият, салават жана дубаны окуңуз.',
      '«Ля иляха» дегенде сөөмөйүңүздү көтөрүп, «илля-Ллах» дегенде түшүрүңүз.',
    ],
    en: [
      'Sit the same way, feet out to the right.',
      'Recite the tashahhud, salawat and a dua.',
      'Raise the index finger at “la ilaha”, lower it at “illa-Llah”.',
    ],
  },
};

export const WOMEN_NOTES: { title: L; items: L[] } = {
  title: { ru: 'Для женщин', ky: 'Аялдар үчүн', en: 'For women' },
  items: [
    {
      ru: 'Всё в намазе читается про себя, вслух — никогда.',
      ky: 'Намаздагынын баары ичтен окулат, эч качан катуу эмес.',
      en: 'Everything in the prayer is recited silently, never aloud.',
    },
    {
      ru: 'Тело покрыто целиком, кроме лица, кистей рук и ступней.',
      ky: 'Бет, билекке чейинки кол жана таман гана ачык, калган дене толук жабык.',
      en: 'The whole body is covered except the face, hands and feet.',
    },
    {
      ru: 'Во время месячных и послеродового кровотечения женщина не молится, и эти намазы потом не восполняются.',
      ky: 'Этек кир жана төрөттөн кийинки кан учурунда аял намаз окубайт, бул намаздар кийин толукталбайт.',
      en: 'During menstruation and post-natal bleeding a woman does not pray, and those prayers are not made up later.',
    },
  ],
};
