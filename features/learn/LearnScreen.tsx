import { ScrollView, StyleSheet, Text } from 'react-native';

import { NavRow } from '../../components/NavRow';
import { SafeArea } from '../../components/SafeArea';
import { useScreenEdges } from '../../components/TabBar';
import { HIFZ_SURAHS } from '../../constants/hifzSurahs';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { useTranslation } from '../../locales';
import { LESSONS } from '../../services/course/content';
import { currentSurahForNew } from '../../services/day/dayPlan';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { useHifzPlan } from '../../services/hifz/plan';
import { verseId } from '../../services/hifz/queue';
import { dayNumber, isDue, isKnown } from '../../services/hifz/schedule';
import { buildStudyQueue, type StudyRequest } from '../../services/study/queue';
import { screenPadding, spacing, type, useColors } from '../../theme';
import { useCourseProgress } from '../course/courseStore';
import type { HifzTab } from '../hifz/HifzScreen';
import { TaskCard, type HowLine } from './TaskCard';

/** How a text is learned, told once: the same four steps the study screen walks. */
const HOW: readonly HowLine[] = [
  { icon: 'volume-2', text: 'learn.how1' },
  { icon: 'mic', text: 'learn.how2' },
  { icon: 'eye-off', text: 'learn.how3' },
  { icon: 'check', text: 'learn.how4' },
];

const SURAHS = HIFZ_SURAHS.map((number) => ({
  number,
  versesCount: SURAH_INDEX[number - 1].versesCount,
}));

/**
 * Learning. At the top one card with one button: what is to be done today and
 * nothing to decide — what is due comes back first, then the next ayahs. Under
 * it what there is to learn, each in a line that says what it is.
 */
export function LearnScreen({
  progress,
  onStudy,
  onOpenCourse,
  onOpenSection,
  onOpenPrayerGuide,
  onOpenHadith,
}: {
  progress: HifzProgressMap;
  onStudy: (request: StudyRequest) => void;
  onOpenCourse: () => void;
  onOpenSection: (section: HifzTab) => void;
  onOpenPrayerGuide: () => void;
  onOpenHadith: () => void;
}) {
  const { t, surahName } = useTranslation();
  const colors = useColors();
  const edges = useScreenEdges();
  const [plan] = useHifzPlan();
  const course = useCourseProgress();
  const today = dayNumber(new Date());

  const entries = Object.values(progress);
  const review = entries.filter((entry) => isDue(entry, today)).length;
  const tomorrow = entries.filter((entry) => entry.dueDay === today + 1).length;
  /** How many new ayahs a day holds, and what is left of them. */
  const daily = plan?.newCount ?? 3;
  const left = daily - entries.filter((entry) => entry.firstDay === today).length;

  /** The next new ayahs: of the surah being learned, or of the next one when it is all begun. */
  const newOf = (surah: number) => {
    const { versesCount } = SURAH_INDEX[surah - 1];
    const request: StudyRequest = {
      kind: 'new',
      surah,
      versesCount,
      newCount: left > 0 ? left : daily,
    };
    const ayahs = buildStudyQueue(progress, request, today, []).map((id) =>
      Number(id.split(':')[1]),
    );
    return ayahs.length > 0 ? { request, surah, ayahs } : null;
  };
  const chosen = plan?.surah ?? 1;
  const following = currentSurahForNew(progress, SURAHS)?.surah;
  const fresh = newOf(chosen) ?? (following ? newOf(following) : null);
  const freshLine = fresh
    ? `${surahName(SURAH_INDEX[fresh.surah - 1])}, ${fresh.ayahs[0]}${
        fresh.ayahs.length > 1 ? `–${fresh.ayahs[fresh.ayahs.length - 1]}` : ''
      }`
    : '';

  const known = Array.from({ length: SURAH_INDEX[chosen - 1].versesCount }, (_, i) =>
    verseId(chosen, i + 1),
  ).filter((id) => isKnown(progress[id])).length;
  const lessons = course?.done.length ?? 0;

  const card =
    review > 0
      ? {
          title: t('learn.review', { n: review }),
          sub: t('learn.reviewSub'),
          button: t('learn.start'),
          go: () => onStudy({ kind: 'review', scope: 'all' }),
        }
      : fresh && left > 0
        ? {
            title: t('learn.new'),
            sub: freshLine,
            button: t('learn.start'),
            go: () => onStudy(fresh.request),
          }
        : {
            title: t('learn.done'),
            sub: tomorrow > 0 ? t('learn.doneSub', { n: tomorrow }) : t('learn.doneFree'),
            button: fresh ? t('learn.more') : null,
            go: () => fresh && onStudy(fresh.request),
          };

  return (
    <SafeArea style={[styles.container, { backgroundColor: colors.background }]} edges={edges}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[type.title, styles.title, { color: colors.textPrimary }]}>
          {t('tabs.learn')}
        </Text>

        <TaskCard
          kicker={t('home.today')}
          title={card.title}
          sub={card.sub}
          how={entries.length === 0 ? HOW : undefined}
          button={card.button}
          quiet={review === 0 && left <= 0}
          onPress={card.go}
        />

        <NavRow
          icon="edit-3"
          accent
          title={t('learn.letters')}
          sub={
            lessons > 0
              ? t('learn.lessons', { n: lessons, total: LESSONS.length })
              : t('learn.lettersSub')
          }
          onPress={onOpenCourse}
        />
        <NavRow
          icon="book-open"
          accent
          title={t('learn.surahs')}
          sub={`${surahName(SURAH_INDEX[chosen - 1])}: ${t('hifz.surahProgress', {
            mastered: known,
            total: SURAH_INDEX[chosen - 1].versesCount,
          }).toLowerCase()}`}
          onPress={() => onOpenSection('quran')}
        />
        <NavRow
          icon="heart"
          accent
          title={t('learn.duas')}
          sub={t('learn.duasSub')}
          onPress={() => onOpenSection('duas')}
        />
        <NavRow
          icon="compass"
          accent
          title={t('learn.prayer')}
          sub={t('prayer.howSub')}
          onPress={onOpenPrayerGuide}
        />
        <NavRow
          icon="feather"
          title={t('tabs.hadith')}
          sub={t('learn.hadithSub')}
          onPress={onOpenHadith}
        />
        <NavRow
          icon="plus-circle"
          title={t('learn.texts')}
          sub={t('learn.textsSub')}
          onPress={() => onOpenSection('texts')}
        />
      </ScrollView>
    </SafeArea>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing.xl },
  title: { marginTop: spacing.md, marginBottom: spacing.md },
});
