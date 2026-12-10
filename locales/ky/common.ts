import type { LanguagePack } from '../types';

/**
 * Kyrgyz.
 *
 * Surah and ayah numbers take the Kyrgyz ordinal form — "2-сүрө", "255-аят" —
 * rather than the Russian "Сура 2" word order, because that is how they are
 * read aloud.
 */
export const ky: LanguagePack = {
  strings: {
    'common.back': 'Артка',

    'home.continueReading': 'Окууну улантуу',
    'home.continueReadingA11y': 'Окууну улантуу: {name}, {surah}-сүрө, {ayah}-аят',
    'home.positionMeta': '{surah}-сүрө · {ayah}-аят',
    'home.allSurahs': 'Бардык сүрөлөр',
    'home.allSurahsA11y': 'Бардык сүрөлөрдүн тизмесин ачуу',
    'home.settings': 'Жөндөөлөр',
    'home.settingsA11y': 'Жөндөөлөрдү ачуу',

    'settings.title': 'Жөндөөлөр',
    'settings.language': 'Тил',
    'settings.about': 'Колдонмо жөнүндө',
    'settings.aboutDescription': 'Курандын тынч окулушу. Жарнаксыз жана ашыкчасыз.',
    'settings.quranTranslation': 'Курандын котормосу',
    'settings.translationRussian': 'Орусча',
    'settings.translationEnglish': 'Англисче',
    'settings.translationKyrgyz': 'Кыргызча',

    'settings.sources': 'Булактар',
    'settings.sourceArabic': 'Араб тексти',
    'settings.sourceTranslation': 'Котормо',
    'settings.version': 'Версия',

    'settings.theme': 'Тема',
    'settings.themeLight': 'Жарык',
    'settings.themeDark': 'Караңгы',
    'settings.themeSystem': 'Система',

    'surahList.title': 'Сүрөлөр',
    'surahList.searchPlaceholder': 'Сүрө издөө…',
    'surahList.itemA11y': '{surah}-сүрө, {name}, {verses}, {revelation}',

    'reader.backToList': 'Сүрөлөр тизмесине',
    'reader.loadFailed': 'Сүрөнү жүктөө мүмкүн болгон жок.\nИнтернет байланышын текшериңиз.',
    'reader.retry': 'Кайра аракет кылуу',
    'reader.verseA11y': '{ayah}-аят. {translation}',
    'reader.bismillahA11y': 'Бисмиллахи-р-Рахмани-р-Рахим',
    'reader.footnotes': 'Эскертүүлөр',

    'reader.readingControls': 'Окуу жөндөөлөрү',
    'reader.readingStyle': 'Окуу режими',
    'reader.modeVerse': 'Аят боюнча',
    'reader.modeBook': 'Китеп',
    'reader.arabicSize': 'Араб тексти',
    'reader.translationSize': 'Котормо',
    'reader.decrease': 'Кичирейтүү',
    'reader.increase': 'Чоңойтуу',
    'reader.flip': 'Бурап коюу',
    'reader.close': 'Жабуу',
    'reader.toolbar.bookmark': 'Кыстарма',
    'reader.toolbar.audio': 'Аудио',
    'reader.toolbar.translation': 'Котормо',
    'reader.toolbar.more': 'Дагы',

    'surah.numberLabel': '{number}-сүрө',

    'revelation.meccan': 'Меккелик',
    'revelation.medinan': 'Мединалык',

    'language.a11y': 'Интерфейс тили',

    'home.hifz': 'Жаттоо',
    'home.hifzA11y': 'Жаттоону ачуу',
    'home.hifzMeta': 'Кайталоо: {due} · эсте: {learned}',
    'hifz.back': 'Артка',
    'hifz.review': 'Кайталоо керек',
    'hifz.new': 'Бул сессияда жаңы',
    'hifz.learned': 'Эсте',
    'hifz.start': 'Баштоо',
    'hifz.nothingToday': 'Бүгүнкү иш бүттү. Эртең кайра келиңиз.',
    'hifz.loadError': 'Сүрөнү жүктөө мүмкүн болгон жок',
    'hifz.step.listen': 'Ук',
    'hifz.step.repeat': 'Үн чыгарып кайтала',
    'hifz.step.recall': 'Эсиңе сал',
    'hifz.next': 'Андан ары',
    'hifz.play': 'Угуу',
    'hifz.replay': 'Дагы бир жолу',
    'hifz.audioFailed': 'Үн жеткиликсиз. Үнсүз улантса болот.',
    'hifz.repeated': 'Кайталадым · {n}/{total}',
    'hifz.check': 'Текшерүү',
    'hifz.rateQuestion': 'Кандай болду?',
    'hifz.rate.forgot': 'Унуттум',
    'hifz.rate.unsure': 'Ишенбейм',
    'hifz.rate.know': 'Билем',
    'hifz.progress': '{n}/{total}',
    'hifz.ayahLabel': '{n}-аят',
    'hifz.hiddenWord': 'Жашырылган сөз',
    'hifz.doneTitle': 'Бүгүнкү иш бүттү',
    'hifz.doneSummary': 'Өтүлгөн аяттар: {count}',
    'hifz.close': 'Жабуу',
    'surahList.filterAll': 'Баары',
    'surahList.filterMeccan': 'Мекке',
    'surahList.filterMedinan': 'Медине',
    'hifz.newPerSession': 'Бир сессияда жаңы',
    'hifz.heard': 'Угулду: {n}',
  },

  /** Kyrgyz nouns take no plural ending after a numeral: 1 аят, 7 аят. */
  versesLabel: (count) => `${count} аят`,
};
