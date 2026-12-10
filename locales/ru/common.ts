import type { LanguagePack } from '../types';

/**
 * Russian — the baseline.
 *
 * Every string here is the exact wording the interface already shipped with.
 * Nothing was reworded while extracting them.
 */
export const ru: LanguagePack = {
  strings: {
    'common.back': 'Назад',

    'home.continueReading': 'Продолжить чтение',
    'home.continueReadingA11y': 'Продолжить чтение: {name}, сура {surah}, аят {ayah}',
    'home.positionMeta': 'Сура {surah} · аят {ayah}',
    'home.allSurahs': 'Все суры',
    'home.allSurahsA11y': 'Открыть список всех сур',
    'home.settings': 'Настройки',
    'home.settingsA11y': 'Открыть настройки',

    'settings.title': 'Настройки',
    'settings.language': 'Язык',
    'settings.about': 'О приложении',
    'settings.aboutDescription': 'Спокойное чтение Корана. Без рекламы и лишнего.',
    'settings.quranTranslation': 'Перевод Корана',
    'settings.translationRussian': 'Русский',
    'settings.translationEnglish': 'Английский',
    'settings.translationKyrgyz': 'Кыргызский',

    'settings.sources': 'Источники',
    'settings.sourceArabic': 'Арабский текст',
    'settings.sourceTranslation': 'Перевод',
    'settings.version': 'Версия',

    'settings.theme': 'Тема',
    'settings.themeLight': 'Светлая',
    'settings.themeDark': 'Тёмная',
    'settings.themeSystem': 'Системная',

    'surahList.title': 'Суры',
    'surahList.searchPlaceholder': 'Поиск сур…',
    'surahList.itemA11y': 'Сура {surah}, {name}, {verses}, {revelation}',

    'reader.backToList': 'К списку сур',
    'reader.loadFailed': 'Не удалось загрузить суру.\nПроверьте подключение к интернету.',
    'reader.retry': 'Повторить',
    'reader.verseA11y': 'Аят {ayah}. {translation}',
    'reader.bismillahA11y': 'Бисмилляхи-р-Рахмани-р-Рахим',
    'reader.footnotes': 'Примечания',

    'reader.readingControls': 'Настройки чтения',
    'reader.readingStyle': 'Режим чтения',
    'reader.modeVerse': 'По аятам',
    'reader.modeBook': 'Книга',
    'reader.arabicSize': 'Арабский текст',
    'reader.translationSize': 'Перевод',
    'reader.decrease': 'Уменьшить',
    'reader.increase': 'Увеличить',
    'reader.flip': 'Перевернуть',
    'reader.close': 'Закрыть',
    'reader.toolbar.bookmark': 'Закладка',
    'reader.toolbar.audio': 'Аудио',
    'reader.toolbar.translation': 'Перевод',
    'reader.toolbar.more': 'Ещё',
    'reader.audio.listen': 'Слушать суру',
    'reader.audio.play': 'Воспроизвести',
    'reader.audio.pause': 'Пауза',
    'reader.audio.next': 'Следующий аят',
    'reader.audio.previous': 'Предыдущий аят',
    'reader.audio.speed': 'Скорость {rate}×',
    'reader.audio.repeat': 'Повторять аят',
    'reader.audio.close': 'Остановить и закрыть',
    'reader.audio.expand': 'Показать управление звуком',
    'reader.audio.ayahOf': 'Аят {ayah} из {total}',
    'reader.audio.ayahShort': 'Аят {ayah}',
    'reader.audio.loading': 'Загрузка…',
    'reader.audio.failed': 'Нет звука. Проверьте интернет.',
    'reader.toolbar.play': 'Слушать с этого аята',
    'reader.toolbar.memorize': 'Заучить этот аят',
    'reader.toolbar.copy': 'Копировать',
    'reader.toolbar.share': 'Поделиться',
    'reader.copied': 'Скопировано',

    'surah.numberLabel': 'Сура {number}',

    'revelation.meccan': 'Мекканская',
    'revelation.medinan': 'Мединская',

    'language.a11y': 'Язык интерфейса',

    'home.hifz': 'Заучивание',
    'home.hifzA11y': 'Открыть заучивание',
    'home.hifzMeta': 'Повторить: {due} · в памяти: {learned}',
    'hifz.back': 'Назад',
    'hifz.review': 'На повторение',
    'hifz.new': 'Новых в сессии',
    'hifz.learned': 'В памяти',
    'hifz.start': 'Начать',
    'hifz.nothingToday': 'На сегодня всё. Возвращайтесь завтра.',
    'hifz.loadError': 'Не удалось загрузить суру',
    'hifz.step.listen': 'Слушай',
    'hifz.step.repeat': 'Повтори вслух',
    'hifz.step.recall': 'Вспомни',
    'hifz.next': 'Дальше',
    'hifz.play': 'Слушать',
    'hifz.replay': 'Ещё раз',
    'hifz.audioFailed': 'Звук недоступен. Можно продолжить без него.',
    'hifz.repeated': 'Повторил вслух · {n} из {total}',
    'hifz.check': 'Проверить',
    'hifz.rateQuestion': 'Как получилось?',
    'hifz.rate.forgot': 'Забыл',
    'hifz.rate.unsure': 'Не уверен',
    'hifz.rate.know': 'Знаю',
    'hifz.progress': '{n} из {total}',
    'hifz.ayahLabel': 'Аят {n}',
    'hifz.hiddenWord': 'Скрытое слово',
    'hifz.doneTitle': 'Готово на сегодня',
    'hifz.doneSummary': 'Пройдено аятов: {count}',
    'hifz.close': 'Закрыть',
    'surahList.filterAll': 'Все',
    'surahList.filterMeccan': 'Мекканские',
    'surahList.filterMedinan': 'Мединские',
    'hifz.newPerSession': 'Новых за сессию',
    'hifz.heard': 'Прослушано: {n}',
    'hifz.streak': 'Дней подряд: {n}',
    'hifz.streakShort': '{n} дн. подряд',
    'hifz.surahProgress': 'Выучено {mastered} из {total}',
    'hifz.legend': 'В процессе: {learning} · ещё не начаты: {fresh}',
    'hifz.fromAyah': 'Новые аяты — начиная с {n}-го',
    'hifz.readSurah': 'Читать суру',
    'hifz.stageNew': 'Новый аят',
    'hifz.stage': 'Ступень {n} из {total}',
    'hifz.toMastered': 'До «выучено»: {n}',
    'hifz.feedback.up': 'Ступень {n} из {total} · повтор {when}',
    'hifz.feedback.same': 'Остаётся на ступени {n} · повтор {when}',
    'hifz.feedback.reset': 'Начнём заново · повтор завтра',
    'hifz.feedback.mastered': 'Выучен! Проверим {when}',
    'hifz.when.tomorrow': 'завтра',
    'hifz.when.days': 'через {n} дн.',
    'hifz.doneNewMastered': 'Выучено полностью: {n}',
    'hifz.doneStepsUp': 'Поднялись на ступень: {n}',
    'hifz.doneTomorrow': 'Завтра на повторение: {n}',
  },

  /** Three forms: 1 аят / 2 аята / 5 аятов, with 11–14 taking the last. */
  versesLabel: (count) => {
    const mod100 = count % 100;
    const mod10 = count % 10;

    if (mod100 >= 11 && mod100 <= 14) return `${count} аятов`;
    if (mod10 === 1) return `${count} аят`;
    if (mod10 >= 2 && mod10 <= 4) return `${count} аята`;
    return `${count} аятов`;
  },
};
