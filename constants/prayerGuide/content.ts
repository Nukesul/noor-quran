import type { StepId } from '../../services/prayerGuide/steps';

/**
 * Explanations for the prayer guide: the Hanafi school, men's prayer, after
 * «Нур аль-Изах» (ash-Shurunbulali). These are instructions, not quotations:
 * the words said in the prayer live in words.ts, sliced from hadith.
 */
type L = { ru: string; ky: string; en: string };

export const STEP_TEXT: Record<StepId | 'qiyamNext', { title: L; how: L }> = {
  niyyah: {
    title: { ru: 'Намерение', ky: 'Ниет', en: 'Intention' },
    how: {
      ru: 'Встань лицом к кибле, ноги на ширине ладони. Намерение — в сердце: какой намаз ты совершаешь, например «фард утреннего намаза». Вслух произносить не обязательно.',
      ky: 'Кыблага карап тур, буттардын ортосу бир алакандай. Ниет — жүрөктө: кайсы намазды окуп жатканыңды бил, мисалы «багымдаттын парзы». Үн чыгарып айтуу шарт эмес.',
      en: 'Stand facing the qibla, feet a hand apart. The intention is in the heart: which prayer you are praying, e.g. “the fard of Fajr”. Saying it aloud is not required.',
    },
  },
  takbir: {
    title: { ru: 'Начальный такбир', ky: 'Ифтитах такбири', en: 'Opening takbir' },
    how: {
      ru: 'Подними руки: большие пальцы касаются мочек ушей, ладони смотрят на киблу. Скажи «Аллаху акбар» — с этого момента ты в намазе, говорить и отвлекаться нельзя.',
      ky: 'Колуңду көтөр: бармактар кулактын учуна тийип, алакан кыблага карайт. «Аллаху акбар» де — ушул учурдан тартып намаздасың, сүйлөөгө жана алаксыганга болбойт.',
      en: 'Raise your hands, thumbs touching the earlobes, palms toward the qibla, and say “Allahu akbar”. From now on you are in the prayer: no talking, no turning away.',
    },
  },
  qiyam: {
    title: { ru: 'Стояние', ky: 'Кыям (тик туруу)', en: 'Standing' },
    how: {
      ru: 'Положи правую руку на левую ниже пупка: большим пальцем и мизинцем правой обхвати запястье левой. Смотри на место сажды. Всё ниже читай про себя.',
      ky: 'Оң колуңду сол колуңдун үстүнө киндиктин астына кой: оң колдун бармагы жана чыпалагы менен сол билекти кармап тур. Сажда кыла турган жерди кара. Төмөнкүлөрдү ичиңден оку.',
      en: 'Place the right hand over the left below the navel, the right thumb and little finger around the left wrist. Look at the place of prostration. Recite all of the below silently.',
    },
  },
  qiyamNext: {
    title: { ru: 'Стояние', ky: 'Кыям (тик туруу)', en: 'Standing' },
    how: {
      ru: 'Со словами «Аллаху акбар» встань из сажды, не присаживаясь, опираясь руками на колени. Сложи руки, как в первом ракаате, и читай про себя.',
      ky: '«Аллаху акбар» деп саждадан отурбастан, колуңду тизеңе таянып тур. Колуңду биринчи ракааттагыдай кой да, ичиңден оку.',
      en: 'Say “Allahu akbar” and rise from the prostration without sitting, pushing on your knees. Fold your hands as in the first rakat and recite silently.',
    },
  },
  qunutTakbir: {
    title: { ru: 'Такбир перед кунутом', ky: 'Кунут алдындагы такбир', en: 'Takbir before qunut' },
    how: {
      ru: 'После суры третьего ракаата подними руки к ушам, как в начале намаза, и скажи «Аллаху акбар».',
      ky: 'Үчүнчү ракааттагы сүрөдөн кийин колуңду намаздын башындагыдай кулагыңа чейин көтөрүп, «Аллаху акбар» де.',
      en: 'After the surah of the third rakat, raise your hands to your ears as at the start and say “Allahu akbar”.',
    },
  },
  qunut: {
    title: { ru: 'Дуа кунут', ky: 'Кунут дубасы', en: 'Qunut' },
    how: {
      ru: 'Сложи руки снова и прочитай дуа кунут про себя, затем со словами «Аллаху акбар» сделай поясной поклон.',
      ky: 'Колуңду кайра байлап, кунут дубасын ичиңден оку, андан кийин «Аллаху акбар» деп рукууга бар.',
      en: 'Fold your hands again and recite the qunut silently, then bow with “Allahu akbar”.',
    },
  },
  ruku: {
    title: { ru: 'Поясной поклон (руку)', ky: 'Рукуу', en: 'Bowing (ruku)' },
    how: {
      ru: 'Со словами «Аллаху акбар» наклонись: спина ровная, голова на одной линии со спиной, руки обхватывают колени, пальцы раздвинуты.',
      ky: '«Аллаху акбар» деп эңкей: аркаң түз, башың аркаң менен бир сызыкта, колуң тизеңди кармап, манжалар ачык.',
      en: 'Bow with “Allahu akbar”: back straight, head in line with it, hands grasping the knees, fingers spread.',
    },
  },
  qawma: {
    title: { ru: 'Выпрямление', ky: 'Каума (түздөлүү)', en: 'Rising' },
    how: {
      ru: 'Выпрямись полностью и постой мгновение. Один говоришь обе фразы; за имамом — только «Раббана ва лякаль хамд».',
      ky: 'Толук түздөл да, бир аз тур. Жалгыз окусаң эки сөздү тең айтасың; имамдын артында — «Раббана ва лакал хамд» гана.',
      en: 'Stand fully upright for a moment. Alone, say both; behind an imam, only “Rabbana wa lakal hamd”.',
    },
  },
  sajda: {
    title: { ru: 'Земной поклон (сажда)', ky: 'Сажда', en: 'Prostration' },
    how: {
      ru: 'Со словами «Аллаху акбар» опустись: сначала колени, потом ладони, потом нос и лоб. Лицо между ладонями, локти отведены от тела и не касаются пола, живот не касается бёдер, пальцы ног упираются в пол и смотрят на киблу.',
      ky: '«Аллаху акбар» деп адегенде тизеңди, анан алаканыңды, анан мурунуң менен маңдайыңды жерге кой. Бетиң эки алакандын ортосунда, чыканагың денеңден ажырап, жерге тийбейт, ичиң санга тийбейт, буттун манжалары жерге тиреп, кыблага карайт.',
      en: 'Go down with “Allahu akbar”: knees first, then palms, then nose and forehead. Face between the palms, elbows away from the body and off the floor, belly off the thighs, toes pressed down and pointing to the qibla.',
    },
  },
  jalsa: {
    title: {
      ru: 'Сидение между саждами',
      ky: 'Эки сажданын ортосунда отуруу',
      en: 'Sitting between prostrations',
    },
    how: {
      ru: 'Со словами «Аллаху акбар» сядь на левую стопу, правую поставь вертикально, пальцами к кибле, руки на бёдрах. Посиди мгновение.',
      ky: '«Аллаху акбар» деп сол бутуңдун үстүнө отур, оң бутуңду тик кой, манжалары кыблага карап, колуң санда. Бир аз отур.',
      en: 'Sit up with “Allahu akbar” on your left foot, the right foot upright, toes to the qibla, hands on the thighs. Pause a moment.',
    },
  },
  sajda2: {
    title: { ru: 'Вторая сажда', ky: 'Экинчи сажда', en: 'Second prostration' },
    how: {
      ru: 'Со словами «Аллаху акбар» сделай вторую сажду так же, как первую.',
      ky: '«Аллаху акбар» деп экинчи сажданы биринчидей кыл.',
      en: 'With “Allahu akbar”, prostrate a second time, just like the first.',
    },
  },
  qada: {
    title: { ru: 'Первое сидение', ky: 'Биринчи отуруу (каада)', en: 'First sitting' },
    how: {
      ru: 'Сядь, как между саждами. Прочитай только ат-тахият и сразу вставай со словами «Аллаху акбар» на следующий ракаат.',
      ky: 'Эки сажданын ортосундагыдай отур. Аттахиятты гана окуп, «Аллаху акбар» деп кийинки ракаатка тур.',
      en: 'Sit as between the prostrations. Recite only the tashahhud, then rise with “Allahu akbar” for the next rakat.',
    },
  },
  qadaFinal: {
    title: { ru: 'Последнее сидение', ky: 'Акыркы отуруу (каада)', en: 'Final sitting' },
    how: {
      ru: 'Сядь так же. Прочитай ат-тахият, салават и дуа. При словах «ля иляха» подними указательный палец правой руки, при «илля-Ллах» опусти.',
      ky: 'Ошондой эле отур. Аттахият, салават жана дубаны оку. «Ля иляха» дегенде оң колдун сөөмөйүн көтөрүп, «илля-Ллах» дегенде түшүр.',
      en: 'Sit the same way. Recite the tashahhud, the salawat and a dua. Raise the right index finger at “la ilaha” and lower it at “illa-Llah”.',
    },
  },
  salamRight: {
    title: { ru: 'Салам направо', ky: 'Оңго салам', en: 'Salam to the right' },
    how: {
      ru: 'Поверни голову направо, смотри на плечо, и скажи слова салама.',
      ky: 'Башыңды оңго буруп, ийиниңе карап, салам сөзүн айт.',
      en: 'Turn your head to the right, looking at your shoulder, and say the salam.',
    },
  },
  salamLeft: {
    title: { ru: 'Салам налево', ky: 'Солго салам', en: 'Salam to the left' },
    how: {
      ru: 'Поверни голову налево и повтори. Намаз окончен.',
      ky: 'Башыңды солго буруп, кайтала. Намаз бүттү.',
      en: 'Turn to the left and say it again. The prayer is complete.',
    },
  },
};

export const WUDU: { title: L; steps: L[]; fard: L; breaks: L[] } = {
  title: { ru: 'Омовение (даарат)', ky: 'Даарат', en: 'Ablution (wudu)' },
  steps: [
    {
      ru: 'Намерение в сердце и «Бисмилляхи».',
      ky: 'Жүрөктө ниет жана «Бисмиллях».',
      en: 'Intention in the heart and “Bismillah”.',
    },
    {
      ru: 'Вымой руки до запястий — 3 раза.',
      ky: 'Колуңду билегиңе чейин жуу — 3 жолу.',
      en: 'Wash the hands up to the wrists — 3 times.',
    },
    {
      ru: 'Прополощи рот — 3 раза.',
      ky: 'Оозуңду чайка — 3 жолу.',
      en: 'Rinse the mouth — 3 times.',
    },
    {
      ru: 'Промой нос: втяни воду правой рукой, высморкай левой — 3 раза.',
      ky: 'Мурунуңа оң кол менен суу тартып, сол кол менен чыгар — 3 жолу.',
      en: 'Rinse the nose: draw water in with the right hand, blow it out with the left — 3 times.',
    },
    {
      ru: 'Умой лицо: от начала волос до подбородка, от уха до уха — 3 раза.',
      ky: 'Бетиңди жуу: чачтын башталышынан ээкке чейин, кулактан кулакка чейин — 3 жолу.',
      en: 'Wash the face, hairline to chin, ear to ear — 3 times.',
    },
    {
      ru: 'Вымой правую руку вместе с локтем, потом левую — по 3 раза.',
      ky: 'Оң колуңду чыканагың менен кошо, анан солду жуу — 3 жолудан.',
      en: 'Wash the right arm including the elbow, then the left — 3 times each.',
    },
    {
      ru: 'Проведи мокрыми руками по всей голове — 1 раз.',
      ky: 'Нымдуу колуң менен бүт башыңа мас тарт — 1 жолу.',
      en: 'Wipe the whole head with wet hands — once.',
    },
    {
      ru: 'Протри уши: внутри указательными пальцами, снаружи большими. Тыльной стороной пальцев протри шею.',
      ky: 'Кулагыңдын ичин сөөмөй менен, сыртын бармак менен сүрт. Манжалардын сырты менен моюнуңа мас тарт.',
      en: 'Wipe the ears, inside with the index fingers, behind with the thumbs; wipe the neck with the backs of the fingers.',
    },
    {
      ru: 'Вымой правую ногу вместе с щиколоткой, потом левую — по 3 раза, промой между пальцами.',
      ky: 'Оң бутуңду томугуң менен кошо, анан солду жуу — 3 жолудан, манжалардын арасын да жуу.',
      en: 'Wash the right foot including the ankle, then the left — 3 times each, between the toes too.',
    },
  ],
  fard: {
    ru: 'Обязательно (фард) только четыре: умыть лицо, вымыть руки с локтями, протереть четверть головы, вымыть ноги со щиколотками. Остальное — сунна.',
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
    ru: 'Если ошибся: сажда сахв',
    ky: 'Жаңылсаң: сахв саждасы',
    en: 'If you erred: sajda sahw',
  },
  when: {
    ru: 'Делают, если по забывчивости пропустил или задержал обязательное (ваджиб): например, забыл первое сидение, забыл суру после Фатихи в первых двух ракаатах фарда, забыл кунут в витре.',
    ky: 'Унутуп важибди калтырсаң же кечиктирсең кылынат: мисалы, биринчи отурууну унутсаң, парздын алгачкы эки ракаатында Фатихадан кийин сүрөнү унутсаң, витрде кунутту унутсаң.',
    en: 'Done when you forgot or delayed a wajib: e.g. forgot the first sitting, forgot the surah after the Fatiha in the first two rakats of a fard, forgot the qunut in witr.',
  },
  how: [
    {
      ru: 'В последнем сидении прочитай только ат-тахият.',
      ky: 'Акыркы отурууда аттахиятты гана оку.',
      en: 'In the final sitting recite only the tashahhud.',
    },
    {
      ru: 'Дай один салам направо.',
      ky: 'Оңго бир салам бер.',
      en: 'Give one salam to the right.',
    },
    {
      ru: 'Сделай две сажды с такбирами.',
      ky: 'Такбир менен эки сажда кыл.',
      en: 'Make two prostrations with takbirs.',
    },
    {
      ru: 'Сядь, прочитай ат-тахият, салават и дуа, дай салам в обе стороны.',
      ky: 'Отуруп, аттахият, салават жана дуба окуп, эки тарапка салам бер.',
      en: 'Sit, recite the tashahhud, salawat and dua, and give salam to both sides.',
    },
  ],
  doubt: {
    ru: 'Пропустил обязательное (фард), например сажду, — сажда сахв не помогает: это нужно восполнить, иначе намаз недействителен. Если усомнился, сколько ракаатов прочитал: впервые — начни заново; если сомнения часто — выбирай то, в чём уверен больше, а если не уверен ни в чём — меньшее число.',
    ky: 'Парзды, мисалы сажданы, калтырсаң, сахв саждасы жардам бербейт: аны толуктоо керек, болбосо намаз бузулат. Канча ракаат окуганыңдан шектенсең: биринчи жолу болсо — кайра башта; көп шектенсең — көбүрөөк ишенгениңди танда, такыр билбесең — азыраагын.',
    en: 'If you left out a fard, such as a prostration, sajda sahw does not fix it: make it up, or the prayer is invalid. If unsure how many rakats you prayed: the first time it happens, start again; if it happens often, go with what you think more likely, and if neither, the smaller number.',
  },
};

export const WITR: { title: L; text: L; qunut: L } = {
  title: { ru: 'Витр', ky: 'Витр', en: 'Witr' },
  text: {
    ru: 'Витр в ханафитском мазхабе — ваджиб: три ракаата одним саламом после ночного намаза и до рассвета. После второго ракаата — сидение с ат-тахият, как в магрибе. В каждом ракаате после Фатихи — сура. В третьем после суры — такбир с поднятием рук и дуа кунут, потом руку.',
    ky: 'Ханафий мазхабында витр — важиб: куптандан кийин таң атканга чейин бир салам менен үч ракаат. Экинчи ракааттан кийин шамдагыдай аттахият менен отуруу. Ар бир ракаатта Фатихадан кийин сүрө. Үчүнчүсүндө сүрөдөн кийин кол көтөрүп такбир, кунут дубасы, анан рукуу.',
    en: 'In the Hanafi school witr is wajib: three rakats with one salam after Isha and before dawn. After the second rakat, a sitting with the tashahhud, as in Maghrib. A surah after the Fatiha in every rakat. In the third, after the surah: takbir with raised hands and the qunut, then the bow.',
  },
  qunut: {
    ru: 'Ханафиты обычно читают «Аллахумма инна наста‘инука…» — её текста нет в сборниках, которые приложение может проверить, поэтому выучи её у имама и добавь в «Мои тексты». В приложении есть другая кунут-дуа: ей Пророк ﷺ научил аль-Хасана для витра (Абу Дауд, № 1425) — она во вкладке «Заучивание → Дуа». Пока не знаешь ни одной, ханафитские учёные разрешают читать «Раббана атина…» (аят 2:201).',
    ky: 'Ханафийлер адатта «Аллахумма инна настаъийнука…» дубасын окушат — анын тексти колдонмо текшере алган жыйнактарда жок, ошондуктан аны имамдан үйрөнүп, «Тексттериме» кош. Колдонмодо башка кунут дубасы бар: аны Пайгамбар ﷺ аль-Хасанга витр үчүн үйрөткөн (Абу Дауд, № 1425) — ал «Жаттоо → Дуба» өтмөгүндө. Бирөөнү да билбесең, ханафий аалымдар «Раббана атина…» (2:201 аят) окууга уруксат беришет.',
    en: 'Hanafis usually recite “Allahumma inna nasta‘inuka…” — its text is not in the collections the app can check, so learn it from an imam and add it to “My texts”. The app has another qunut: the one the Prophet ﷺ taught al-Hasan for witr (Abu Dawud, no. 1425) — under Memorize → Duas. Until you know either, Hanafi scholars allow “Rabbana atina…” (ayah 2:201).',
  },
};

export const GUIDE_NOTE: L = {
  ru: 'Порядок — по ханафитскому мазхабу, по книге «Нур аль-Изах» (аш-Шурунбуляли). Слова намаза — дословно из хадисов, номер указан под каждым. Где намаз женщины отличается, это показано при выборе «Женщина». Покажи эту страницу имаму своей мечети и уточни, если что-то не так.',
  ky: 'Тартиби — ханафий мазхабы боюнча, «Нур аль-Изах» (аш-Шурунбуляли) китебине ылайык. Намаздагы сөздөр — хадистерден сөзмө-сөз, ар биринин астында номери бар. Аялдын намазы айырмаланган жерлер «Аял» тандалганда көрсөтүлөт. Бул баракты мечитиңдин имамына көрсөтүп, тактап ал.',
  en: 'The order follows the Hanafi school, after «Nur al-Idah» (ash-Shurunbulali). The words of the prayer are verbatim from hadith, each with its number. Where the women’s prayer differs, choose “Women” to see it. Show this page to the imam of your mosque and check anything unclear.',
};

/**
 * Where a woman's prayer differs (Hanafi school, after «Нур аль-Изах» and
 * «Мараки аль-Фалах»): only the steps listed here; the rest is the same.
 */
export const STEP_HOW_WOMEN: Partial<Record<StepId | 'qiyamNext', L>> = {
  takbir: {
    ru: 'Подними руки до уровня плеч — не до ушей, можно не вынимая из рукавов — и скажи «Аллаху акбар». С этого момента ты в намазе.',
    ky: 'Колуңду ийиниңе чейин көтөр — кулагыңа чейин эмес, жеңиңден чыгарбасаң да болот — жана «Аллаху акбар» де. Ушул учурдан тартып намаздасың.',
    en: 'Raise your hands to the shoulders — not the ears, they may stay in the sleeves — and say “Allahu akbar”. From now on you are in the prayer.',
  },
  qiyam: {
    ru: 'Положи правую ладонь на левую на груди, не обхватывая запястье. Смотри на место сажды. Всё ниже читай про себя.',
    ky: 'Оң алаканыңды сол алаканыңдын үстүнө төшүңө кой, билекти кармабай. Сажда кыла турган жерди кара. Төмөнкүлөрдү ичиңден оку.',
    en: 'Place the right palm over the left on the chest, without holding the wrist. Look at the place of prostration. Recite all of the below silently.',
  },
  qiyamNext: {
    ru: 'Со словами «Аллаху акбар» встань и снова сложи руки на груди, как в первом ракаате. Читай про себя.',
    ky: '«Аллаху акбар» деп туруп, колуңду биринчи ракааттагыдай кайра төшүңө кой. Ичиңден оку.',
    en: 'Rise with “Allahu akbar” and fold your hands on the chest again, as in the first rakat. Recite silently.',
  },
  qunutTakbir: {
    ru: 'После суры третьего ракаата подними руки до плеч и скажи «Аллаху акбар».',
    ky: 'Үчүнчү ракааттагы сүрөдөн кийин колуңду ийиниңе чейин көтөрүп, «Аллаху акбар» де.',
    en: 'After the surah of the third rakat, raise your hands to the shoulders and say “Allahu akbar”.',
  },
  ruku: {
    ru: 'Со словами «Аллаху акбар» наклонись чуть меньше, чем мужчины: так, чтобы ладони легли на колени. Пальцы сомкнуты, локти прижаты к телу.',
    ky: '«Аллаху акбар» деп эркектерден бир аз азыраак эңкей: алаканың тизеңе жеткидей. Манжалар жабык, чыканактар денеге жабышкан.',
    en: 'Bow with “Allahu akbar” a little less than men: enough for the palms to rest on the knees. Fingers together, elbows close to the body.',
  },
  sajda: {
    ru: 'Со словами «Аллаху акбар» опустись собранно: живот прижат к бёдрам, предплечья лежат на полу и прижаты к телу, лоб и нос на полу.',
    ky: '«Аллаху акбар» деп жыйнакы түш: ичиң санга жабышкан, билегиң жерде жатып денеге жабышкан, маңдайың менен мурунуң жерде.',
    en: 'Go down with “Allahu akbar”, gathered: belly to the thighs, forearms on the floor close to the body, forehead and nose on the floor.',
  },
  jalsa: {
    ru: 'Со словами «Аллаху акбар» сядь на пол, выведя обе ступни вправо (таваррук), руки на бёдрах, пальцы сомкнуты. Посиди мгновение.',
    ky: '«Аллаху акбар» деп эки бутуңду оң жакка чыгарып жерге отур (таваррук), колуң санда, манжалар жабык. Бир аз отур.',
    en: 'Sit up with “Allahu akbar” on the floor with both feet out to the right (tawarruk), hands on the thighs, fingers together. Pause a moment.',
  },
  qada: {
    ru: 'Сядь так же, выведя ступни вправо. Прочитай только ат-тахият и вставай со словами «Аллаху акбар» на следующий ракаат.',
    ky: 'Ошондой эле бутуңду оңго чыгарып отур. Аттахиятты гана окуп, «Аллаху акбар» деп кийинки ракаатка тур.',
    en: 'Sit the same way, feet out to the right. Recite only the tashahhud, then rise with “Allahu akbar” for the next rakat.',
  },
  qadaFinal: {
    ru: 'Сядь так же, выведя ступни вправо. Прочитай ат-тахият, салават и дуа. При «ля иляха» подними указательный палец, при «илля-Ллах» опусти.',
    ky: 'Ошондой эле бутуңду оңго чыгарып отур. Аттахият, салават жана дубаны оку. «Ля иляха» дегенде сөөмөйүңдү көтөрүп, «илля-Ллах» дегенде түшүр.',
    en: 'Sit the same way, feet out to the right. Recite the tashahhud, salawat and a dua. Raise the index finger at “la ilaha”, lower it at “illa-Llah”.',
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
      ky: 'Бет, кол манжалары жана таман гана ачык, калган дене толук жабык.',
      en: 'The whole body is covered except the face, hands and feet.',
    },
    {
      ru: 'Во время месячных и послеродового кровотечения женщина не молится, и эти намазы потом не восполняются.',
      ky: 'Этек кир жана төрөттөн кийинки кан учурунда аял намаз окубайт, бул намаздар кийин толукталбайт.',
      en: 'During menstruation and post-natal bleeding a woman does not pray, and those prayers are not made up later.',
    },
  ],
};
