import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, Text } from 'react-native';

import { SURAH_INDEX } from '../../constants/surahIndex';
import type { AdhkarCategoryId } from '../../constants/adhkar';
import { useTranslation, type TranslationKey } from '../../locales';
import { LESSONS } from '../../services/course/content';
import type { PlanTask, TaskId } from '../../services/day/dayPlan';
import type { StudyRequest } from '../../services/study/queue';

import { Rise, Tap } from '../../components/motion';
import { spacing, type, useColors } from '../../theme';
import { lessonTitle } from '../course/labels';
import { ADHKAR_OF, type DayPlanData } from './useDayPlan';

export interface DayActions {
  openAdhkar: (category: AdhkarCategoryId) => void;
  study: (request: StudyRequest) => void;
  openLesson: (id: string) => void;
  openCourse: () => void;
}

function run(id: TaskId, data: DayPlanData, actions: DayActions) {
  const category = ADHKAR_OF[id];
  if (category) actions.openAdhkar(category);
  else if (id === 'course') {
    if (data.lessonId) actions.openLesson(data.lessonId);
    else actions.openCourse();
  } else if (id === 'hifzNew' && data.newFrom) {
    actions.study({ kind: 'new', ...data.newFrom, newCount: data.newCount });
  } else if (id === 'reviewRecent') actions.study({ kind: 'review', scope: 'recent' });
  else if (id === 'reviewOld') actions.study({ kind: 'review', scope: 'old' });
}

function useDetail() {
  const { t, language, surahName, versesLabel } = useTranslation();
  return (id: TaskId, data: DayPlanData): string => {
    const adhkar = data.adhkar[id];
    if (adhkar) return t('day.adhkarCount', { done: adhkar.done, total: adhkar.total });
    if (id === 'hifzNew') {
      return data.newFrom
        ? t('day.newFrom', {
            surah: surahName(SURAH_INDEX[data.newFrom.surah - 1]),
            verses: versesLabel(data.newCount),
          })
        : t('day.allLearned');
    }
    if (id === 'course') {
      const lesson = LESSONS.find((item) => item.id === data.lessonId);
      return lesson
        ? lessonTitle(lesson, language, (n) => surahName(SURAH_INDEX[n - 1]))
        : t('course.allDone');
    }
    const count = id === 'reviewRecent' ? data.due.recent : data.due.old;
    return count > 0 ? t('day.ayahsDue', { verses: versesLabel(count) }) : t('day.nothingDue');
  };
}

const STATE_ICON: Record<PlanTask['state'], 'check' | 'circle' | 'minus' | 'clock'> = {
  done: 'check',
  empty: 'minus',
  todo: 'circle',
  missed: 'minus',
  upcoming: 'clock',
};

/**
 * What there is to do after one prayer: opened by a tap on that prayer's row.
 * Learning can be started early; adhkar keep their times.
 */
export function SlotTasks({
  slot,
  data,
  actions,
}: {
  slot: DayPlanData['plan']['slots'][number];
  data: DayPlanData;
  actions: DayActions;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const detail = useDetail();
  const tasks = slot.tasks.filter((item) => item.state !== 'empty');
  return (
    <Rise distance={8} style={styles.tasks}>
      {tasks.length === 0 && (
        <Text style={[type.small, styles.free, { color: colors.textSecondary }]}>
          {t('day.free')}
        </Text>
      )}
      {tasks.map((item) => {
        const finished = item.state === 'done';
        const quiet = finished || item.state === 'missed';
        const tappable = item.state !== 'missed';
        return (
          <Tap
            key={item.id}
            onPress={tappable ? () => run(item.id, data, actions) : undefined}
            disabled={!tappable}
            accessibilityRole="button"
            accessibilityState={{ checked: finished, disabled: !tappable }}
            glow={colors.accentSoft}
            sink={0.99}
            radius={12}
            style={styles.task}
          >
            <Feather
              name={STATE_ICON[item.state]}
              size={18}
              color={finished ? colors.accent : colors.textSecondary}
            />
            <Text
              style={[
                type.body,
                styles.taskTitle,
                { color: quiet ? colors.textSecondary : colors.textPrimary },
              ]}
              numberOfLines={1}
            >
              {t(`day.task.${item.id}` as TranslationKey)}
            </Text>
            <Text
              style={[type.small, styles.taskDetail, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {item.state === 'missed' ? t('day.missed') : detail(item.id, data)}
            </Text>
          </Tap>
        );
      })}
    </Rise>
  );
}

const styles = StyleSheet.create({
  tasks: { paddingLeft: 26, paddingRight: 14, paddingBottom: spacing.sm },
  free: { paddingVertical: spacing.sm },
  task: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm, minHeight: 48 },
  taskTitle: { flex: 1 },
  taskDetail: { flexShrink: 1, maxWidth: '50%', textAlign: 'right' },
});
