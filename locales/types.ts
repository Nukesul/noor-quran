import type { RevelationPlace } from '../types/quran';

/**
 * UI localization.
 *
 * This layer localizes the *interface* only. Quran text and its translations
 * are a separate concern owned by the Quran data layer — changing the UI
 * language never changes which Quran edition is displayed. See docs/07_Data.md.
 */

export type AppLanguage = 'ru' | 'ky' | 'en';

export const APP_LANGUAGES: readonly AppLanguage[] = ['ru', 'ky', 'en'];

/** Russian, because the interface was written in Russian first. */
export const DEFAULT_LANGUAGE: AppLanguage = 'ru';

/**
 * Every user-visible string in the app.
 *
 * Declared as an exact interface so a language pack missing a key, or inventing
 * one, fails to compile. That is what guarantees all three languages stay in
 * step without a runtime check.
 *
 * `{placeholders}` are filled by `t(key, params)`.
 */
export interface AppStrings {
  'common.back': string;
  'tabs.quran': string;
  'tabs.dhikr': string;
  'tabs.hadith': string;
  'tabs.hifz': string;
  'sky.timeOf': string;
  'sky.forbidden.sunrise': string;
  'sky.forbidden.zenith': string;
  'sky.forbidden.sunset': string;
  'sky.forbiddenTitle': string;
  'sky.forbiddenNote': string;
  'sky.forbiddenSource': string;
  'day.now': string;
  'day.today': string;
  'day.free': string;
  'day.streak': string;
  'day.doneOf': string;
  'day.nowAfter': string;
  'day.early': string;
  'day.start': string;
  'day.minutes': string;
  'day.noPressure': string;
  'day.allDone': string;
  'day.allDoneHint': string;
  'day.missed': string;
  'day.adhkarCount': string;
  'day.newFrom': string;
  'day.allLearned': string;
  'day.ayahsDue': string;
  'day.nothingDue': string;
  'day.task.adhkarMorning': string;
  'day.task.adhkarEvening': string;
  'day.task.adhkarSleep': string;
  'day.task.hifzNew': string;
  'day.task.course': string;
  'day.task.reviewRecent': string;
  'day.task.reviewOld': string;
  'day.settingsTitle': string;
  'day.settingsHint': string;
  'prayer.notifyBodyWith': string;
  'prayer.title': string;
  'prayer.fajr': string;
  'prayer.sunrise': string;
  'prayer.dhuhr': string;
  'prayer.asr': string;
  'prayer.maghrib': string;
  'prayer.isha': string;
  'prayer.short.fajr': string;
  'prayer.short.dhuhr': string;
  'prayer.short.asr': string;
  'prayer.short.maghrib': string;
  'prayer.short.isha': string;
  'prayer.next': string;
  'prayer.nowShort': string;
  'prayer.noPrayerUntil': string;
  'prayer.inHours': string;
  'prayer.inWholeHours': string;
  'prayer.inMinutes': string;
  'prayer.needCity': string;
  'prayer.locate': string;
  'prayer.chooseCity': string;
  'prayer.denied': string;
  'prayer.unavailable': string;
  'prayer.noCity': string;
  'prayer.city': string;
  'prayer.locateAgain': string;
  'prayer.cityPlaceholder': string;
  'prayer.find': string;
  'prayer.notFound': string;
  'prayer.notifyDenied': string;
  'prayer.bellA11y': string;
  'prayer.notifyBody': string;
  'prayer.notifyTitle': string;
  'prayer.channel': string;
  'prayer.timesChannel': string;
  'prayer.timesTitle': string;
  'prayer.timesTitlePlace': string;
  'prayer.pinned': string;
  'prayer.pinnedHint': string;
  'prayer.alarm': string;
  'prayer.alarmHint': string;
  'prayer.alarmFailed': string;
  'prayer.asrTitle': string;
  'prayer.asrHanafi': string;
  'prayer.asrStandard': string;
  'prayer.method': string;
  'prayer.m.MuslimWorldLeague': string;
  'prayer.m.MoonsightingCommittee': string;
  'prayer.m.Turkey': string;
  'prayer.m.Karachi': string;
  'prayer.m.Egyptian': string;
  'prayer.m.UmmAlQura': string;
  'prayer.m.Dubai': string;
  'prayer.m.NorthAmerica': string;
  'prayer.note': string;
  'course.title': string;
  'course.back': string;
  'course.close': string;
  'course.progress': string;
  'course.lettersKnown': string;
  'course.startLesson': string;
  'guide.title': string;
  'guide.short': string;
  'guide.subtitle': string;
  'guide.subtitleWomen': string;
  'guide.men': string;
  'guide.women': string;
  'guide.entryHint': string;
  'guide.back': string;
  'guide.example': string;
  'guide.stepByStep': string;
  'guide.stepByStepHint': string;
  'guide.start': string;
  'guide.rakatsTitle': string;
  'guide.rakatsHint': string;
  'guide.legend': string;
  'guide.wuduBreaks': string;
  'guide.prayWitr': string;
  'guide.part.fard': string;
  'guide.part.sunnah': string;
  'guide.part.witr': string;
  'guide.rakatOf': string;
  'guide.prev': string;
  'guide.next': string;
  'guide.done': string;
  'guide.surahHint': string;
  'guide.listenAyah': string;
  'guide.openQuran': string;
  'guide.say.takbir': string;
  'guide.say.sana': string;
  'guide.say.taawwudh': string;
  'guide.say.basmala': string;
  'guide.say.fatiha': string;
  'guide.say.amin': string;
  'guide.say.surah': string;
  'guide.say.ruku': string;
  'guide.say.samia': string;
  'guide.say.rabbana': string;
  'guide.say.sujud': string;
  'guide.say.tahiyyat': string;
  'guide.say.shahada': string;
  'guide.say.salawat': string;
  'guide.say.dua': string;
  'guide.say.qunut': string;
  'guide.say.salam': string;
  'guide.sayHint.amin': string;
  'welcome.title': string;
  'welcome.hint': string;
  'welcome.beginner': string;
  'welcome.slow': string;
  'welcome.reader': string;
  'check.title': string;
  'check.hint': string;
  'check.sound': string;
  'check.play': string;
  'check.mic': string;
  'check.record': string;
  'check.stopRecording': string;
  'check.playBack': string;
  'check.notify': string;
  'check.sendNotice': string;
  'check.noticeWait': string;
  'check.noticeTitle': string;
  'check.noticeBody': string;
  'check.webNoNotice': string;
  'check.location': string;
  'check.findMe': string;
  'check.locationDenied': string;
  'check.locationFailed': string;
  'check.yes': string;
  'check.no': string;
  'check.result.unknown': string;
  'check.result.ok': string;
  'check.result.bad': string;
  'intro.skip': string;
  'intro.hello': string;
  'intro.lead': string;
  'intro.quran': string;
  'intro.quranText': string;
  'intro.read': string;
  'intro.readText': string;
  'intro.hifz': string;
  'intro.hifzText': string;
  'intro.prayer': string;
  'intro.prayerText': string;
  'intro.dhikr': string;
  'intro.dhikrText': string;
  'intro.hadith': string;
  'intro.hadithText': string;
  'intro.where': string;
  'intro.next': string;
  'intro.readLead': string;
  'intro.placeTitle': string;
  'intro.placeLead': string;
  'intro.placeLater': string;
  'intro.toCourse': string;
  'intro.begin': string;
  'intro.again': string;
  'home.sections': string;
  'home.tile.surahs': string;
  'home.tile.course': string;
  'home.tile.times': string;
  'home.tile.guide': string;
  'home.tile.bookmarks': string;
  'home.tile.searchTitle': string;
  'home.tile.search': string;
  'dial.h': string;
  'dial.hm': string;
  'dial.m': string;
  'dial.left': string;
  'dial.window': string;
  'dial.forbidden': string;
  'dial.dayNight': string;
  'update.title': string;
  'update.text': string;
  'update.download': string;
  'update.later': string;
  'offline.title': string;
  'offline.hint': string;
  'offline.count': string;
  'offline.ready': string;
  'offline.failed': string;
  'offline.download': string;
  'offline.resume': string;
  'offline.pause': string;
  'offline.remove': string;
  'offline.web': string;
  'backup.title': string;
  'backup.last': string;
  'backup.never': string;
  'backup.hint': string;
  'backup.save': string;
  'backup.restore': string;
  'backup.saved': string;
  'backup.saveFailed': string;
  'backup.notBackup': string;
  'backup.newer': string;
  'backup.restoreFailed': string;
  'backup.confirm': string;
  'backup.cancel': string;
  'backup.replace': string;
  'course.start': string;
  'course.next': string;
  'course.allDone': string;
  'course.new': string;
  'course.noJoin': string;
  'course.tapToHear': string;
  'course.continue': string;
  'course.readYourself': string;
  'course.readHint': string;
  'course.listen': string;
  'course.stop': string;
  'course.noSound': string;
  'course.again': string;
  'course.right': string;
  'course.q.letterName': string;
  'course.q.wordWithLetter': string;
  'course.q.wordWithMark': string;
  'course.q.firstLetter': string;
  'course.q.whichWord': string;
  'course.q.spotRule': string;
  'course.done': string;
  'course.noMistakes': string;
  'course.mistakes': string;
  'course.repeatNext': string;
  'course.toMap': string;
  'course.nextLesson': string;
  'settings.sourceTajweed': string;
  'study.next': string;
  'study.phase.listen': string;
  'study.phase.recall': string;
  'study.phase.say': string;
  'study.listen.hint': string;
  'study.listen.hintWords': string;
  'study.read.hint': string;
  'study.recall.question': string;
  'study.recall.done': string;
  'study.recall.mistakes': string;
  'study.recall.showMeaning': string;
  'study.part.round': string;
  'study.say.intro': string;
  'study.say.showAll': string;
  'study.say.hideAll': string;
  'study.say.record': string;
  'study.say.stopRecording': string;
  'study.say.mine': string;
  'study.say.reciter': string;
  'study.say.micDenied': string;
  'study.result.clean': string;
  'study.result.few': string;
  'study.result.again': string;
  'memo.fromSunnah': string;
  'memo.fromQuran': string;
  'study.layer.all': string;
  'study.layer.noTranslation': string;
  'study.layer.arabic': string;
  'study.layer.hidden': string;
  'study.kind.ayah': string;
  'study.kind.dua': string;
  'study.kind.hadith': string;
  'study.kind.text': string;
  'study.remember': string;
  'study.again': string;
  'study.undo': string;
  'study.listen': string;
  'study.stop': string;
  'study.noSound': string;
  'study.close': string;
  'study.recall': string;
  'study.peekHint': string;
  'study.peekA11y': string;
  'study.layersA11y': string;
  'study.loadError': string;
  'study.part.one': string;
  'study.part.joined': string;
  'study.part.whole': string;
  'study.end.title': string;
  'study.end.seen': string;
  'study.end.tomorrow': string;
  'study.end.nothingTomorrow': string;
  'study.end.more': string;
  'study.end.close': string;
  'study.exitQuestion': string;
  'study.stay': string;
  'study.exit': string;
  'study.learn': string;
  'dhikr.tasbih': string;
  'dhikr.adhkar': string;
  'dhikr.choose': string;
  'dhikr.hint': string;
  'dhikr.of': string;
  'dhikr.reached': string;
  'dhikr.round': string;
  'dhikr.total': string;
  'dhikr.resetDone': string;
  'dhikr.undo': string;
  'dhikr.listTitle': string;
  'dhikr.prophets': string;
  'dhikr.prophetDua': string;
  'dhikr.counterA11y': string;

  'home.continueReading': string;
  'home.read': string;
  /** "{name}, сура {surah}, аят {ayah}" */
  'home.continueReadingA11y': string;
  /** "Сура {surah} · аят {ayah}" */
  'home.positionMeta': string;
  'home.allSurahs': string;
  'home.allSurahsA11y': string;
  'home.settings': string;
  'home.settingsA11y': string;

  'settings.title': string;
  'settings.language': string;
  'settings.about': string;
  'settings.aboutDescription': string;
  'settings.quranTranslation': string;
  /** Language names for the Quran-translation picker, not the interface. */
  'settings.translationRussian': string;
  'settings.translationEnglish': string;
  'settings.translationKyrgyz': string;

  'settings.sources': string;
  'settings.sourceArabic': string;
  'settings.sourceTranslation': string;
  'settings.sourceTranslit': string;
  'settings.sourceTimings': string;
  'settings.version': string;

  'settings.theme': string;
  'settings.themeLight': string;
  'settings.themeDark': string;
  'settings.themeSky': string;
  'settings.themeSkyHint': string;
  'prayer.forbiddenLine': string;
  'prayer.forbiddenNext': string;
  'prayer.forbiddenName.sunrise': string;
  'prayer.forbiddenName.zenith': string;
  'prayer.forbiddenName.sunset': string;
  'prayer.calc': string;
  'settings.themeSystem': string;
  'settings.themeSepia': string;
  'settings.themeNight': string;
  'settings.themeSystemHint': string;
  'settings.themeSepiaHint': string;
  'settings.themeNightHint': string;

  'surahList.title': string;
  'surahList.searchPlaceholder': string;
  /** "Сура {surah}, {name}, {verses}, {revelation}" */
  'surahList.itemA11y': string;

  'reader.backToList': string;
  'reader.loadFailed': string;
  'reader.retry': string;
  /** "Аят {ayah}. {translation}" */
  'reader.verseA11y': string;
  'reader.bismillahA11y': string;
  /** Toggle for the translator's footnotes under an ayah. */
  'reader.footnotes': string;

  'reader.readingControls': string;
  'reader.readingStyle': string;
  'reader.modeVerse': string;
  'reader.modeBook': string;
  'reader.arabicSize': string;
  'reader.translationSize': string;
  'reader.decrease': string;
  'reader.increase': string;
  /** Turns the reading page 180°, for reading the phone the other way up. */
  'reader.flip': string;
  'reader.close': string;
  'reader.toolbar.bookmark': string;
  'reader.toolbar.audio': string;
  'reader.toolbar.translation': string;
  'reader.toolbar.more': string;
  'reader.audio.listen': string;
  'reader.audio.play': string;
  'reader.audio.pause': string;
  'reader.audio.next': string;
  'reader.audio.previous': string;
  'reader.audio.speed': string;
  'reader.audio.repeat': string;
  'reader.audio.close': string;
  'reader.audio.expand': string;
  'reader.audio.ayahOf': string;
  'reader.audio.ayahShort': string;
  'reader.audio.loading': string;
  'reader.audio.failed': string;
  'reader.toolbar.play': string;
  'reader.toolbar.memorize': string;
  'reader.toolbar.copy': string;
  'reader.toolbar.share': string;
  'reader.copied': string;
  'reader.action.listen': string;
  'reader.action.memorize': string;
  'reader.action.save': string;
  'reader.action.saved': string;
  'reader.action.more': string;
  'reader.menu.repeat': string;
  'reader.menu.save': string;
  'reader.menu.unsave': string;
  'reader.audio.collapse': string;
  'reader.audio.repeatOn': string;
  'reader.audio.repeatShort': string;
  'reader.audio.failedShort': string;
  'bookmarks.title': string;
  'bookmarks.empty': string;
  'hifz.heardShort': string;
  'hifz.saidShort': string;
  'hifz.saidAloud': string;
  'hifz.newHint': string;
  'hifz.masteredKeep': string;
  'hifz.backToReading': string;
  'hifz.moreNew': string;
  'search.placeholder': string;
  'search.homeHint': string;
  'search.scope.all': string;
  'search.scope.quran': string;
  'search.scope.hadith': string;
  'search.quran': string;
  'search.surahs': string;
  'search.needTexts': string;
  'search.topics': string;
  'search.topicBooks': string;
  'search.refine': string;
  'search.nothing': string;
  'search.downloadsTitle': string;
  'search.downloadsNote': string;
  'search.quranText': string;
  'search.mb': string;
  'hifz.nextPart': string;
  'hifz.recallParts': string;
  'hadith.title': string;
  'hadith.collections': string;
  'hadith.topics': string;
  'hadith.intro': string;
  'hadith.collectionMeta': string;
  'hadith.sourceNote': string;
  'hadith.range': string;
  'hadith.book': string;
  'hadith.loadError': string;
  'hadith.showArabic': string;
  'hadith.hideArabic': string;
  'hadith.showChain': string;
  'hadith.hideChain': string;
  'adhkar.meaning': string;
  'adhkar.arabic': string;
  'adhkar.howToSay': string;
  'adhkar.inRussian': string;
  'adhkar.stop': string;
  'adhkar.listenFailed': string;
  'adhkar.title': string;
  'adhkar.more': string;
  'adhkar.restart': string;
  'adhkar.counterShort': string;
  'adhkar.cat.morning': string;
  'adhkar.cat.evening': string;
  'adhkar.cat.sleep': string;
  'adhkar.cat.waking': string;
  'adhkar.cat.prayer': string;
  'adhkar.cat.day': string;
  'adhkar.progress': string;
  'adhkar.allDone': string;
  'adhkar.counter': string;
  'adhkar.counterA11y': string;
  'adhkar.markRead': string;
  'adhkar.done': string;
  'adhkar.reset': string;
  'adhkar.openSource': string;
  'adhkar.basis': string;
  'adhkar.loadError': string;
  'adhkar.retry': string;
  'adhkar.note': string;
  'home.adhkar': string;
  'home.adhkarMeta': string;
  'home.hadithOfDay': string;
  'home.today': string;
  'reminders.title': string;
  'reminders.morning': string;
  'reminders.evening': string;
  'reminders.hifz': string;
  'reminders.hadith': string;
  'reminders.hint': string;
  'reminders.denied': string;
  'reminders.web': string;
  'reminders.earlier': string;
  'reminders.later': string;
  'notify.morningTitle': string;
  'notify.morningBody': string;
  'notify.eveningTitle': string;
  'notify.eveningBody': string;
  'notify.hifzTitle': string;
  'notify.hifzBody': string;
  'notify.hadithTitle': string;
  'notify.hadithFallback': string;
  'memo.tab.quran': string;
  'memo.tab.duas': string;
  'memo.tab.texts': string;
  'memo.duaIntro': string;
  'memo.addText': string;
  'memo.editText': string;
  'memo.edit': string;
  'memo.textsEmpty': string;
  'memo.field.title': string;
  'memo.field.titleHint': string;
  'memo.field.text': string;
  'memo.field.textHint': string;
  'memo.field.translation': string;
  'memo.field.source': string;
  'memo.field.sourceHint': string;
  'memo.partsPreview': string;
  'memo.save': string;
  'memo.delete': string;
  'memo.whole': string;
  'memo.part': string;
  'memo.join': string;
  'memo.stepOf': string;
  'memo.readAloud': string;
  'memo.recallPart': string;
  'memo.recallJoined': string;
  'memo.compare': string;
  'memo.rateWhole': string;
  'memo.toCheck': string;
  'memo.again': string;
  'memo.gotIt': string;
  'memo.status.new': string;
  'memo.status.due': string;
  'memo.status.learned': string;

  /** "Сура {number}" */
  'surah.numberLabel': string;

  'revelation.meccan': string;
  'revelation.medinan': string;

  'language.a11y': string;

  'home.hifz': string;
  'hifz.undo': string;
  'hifz.swipeHint': string;
  'hifz.showTranslation': string;
  'home.hifzA11y': string;
  'home.hifzMeta': string;
  'hifz.back': string;
  'hifz.review': string;
  'hifz.new': string;
  'hifz.learned': string;
  'hifz.start': string;
  'hifz.nothingToday': string;
  'hifz.loadError': string;
  'hifz.step.listen': string;
  'hifz.step.repeat': string;
  'hifz.step.recall': string;
  'hifz.next': string;
  'hifz.play': string;
  'hifz.replay': string;
  'hifz.audioFailed': string;
  'hifz.repeated': string;
  'hifz.check': string;
  'hifz.rateQuestion': string;
  'hifz.rate.forgot': string;
  'hifz.rate.unsure': string;
  'hifz.rate.know': string;
  'hifz.progress': string;
  'hifz.ayahLabel': string;
  'hifz.hiddenWord': string;
  'hifz.doneTitle': string;
  'hifz.doneSummary': string;
  'hifz.close': string;
  'surahList.filterAll': string;
  'surahList.filterMeccan': string;
  'surahList.filterMedinan': string;
  'hifz.newPerSession': string;
  'hifz.todayPlan': string;
  'hifz.reviewAll': string;
  'hifz.heard': string;
  'hifz.streak': string;
  'hifz.streakShort': string;
  'hifz.surahProgress': string;
  'hifz.legend': string;
  'hifz.ring.due': string;
  'hifz.ring.learning': string;
  'hifz.ring.learned': string;
  'hifz.ring.new': string;
  'hifz.fromAyah': string;
  'hifz.readSurah': string;
  'hifz.stageNew': string;
  'hifz.stage': string;
  'hifz.toMastered': string;
  'hifz.feedback.up': string;
  'hifz.feedback.same': string;
  'hifz.feedback.reset': string;
  'hifz.feedback.mastered': string;
  'hifz.when.tomorrow': string;
  'hifz.when.days': string;
  'hifz.doneNewMastered': string;
  'hifz.doneStepsUp': string;
  'hifz.doneTomorrow': string;
}

export type TranslationKey = keyof AppStrings;

export interface LanguagePack {
  strings: AppStrings;
  /**
   * Ayah count with the right plural form.
   *
   * A function rather than a string because the rule is genuinely
   * language-specific: Russian has three forms, English two, Kyrgyz none.
   */
  versesLabel: (count: number) => string;
}

/** Maps a revelation place to its key, so lookups stay literal-typed. */
export const REVELATION_KEY: Record<RevelationPlace, TranslationKey> = {
  meccan: 'revelation.meccan',
  medinan: 'revelation.medinan',
};

/**
 * Language names, always written in their own language.
 *
 * Endonyms are not translated, so these are shared rather than repeated in each
 * pack — "English" stays "English" in the Russian interface.
 */
export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  ru: 'Русский',
  ky: 'Кыргызча',
  en: 'English',
};
