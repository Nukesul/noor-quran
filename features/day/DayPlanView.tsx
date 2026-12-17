import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SURAH_INDEX } from '../../constants/surahIndex';
import type { AdhkarCategoryId } from '../../constants/adhkar';
import { useTranslation, type TranslationKey } from '../../locales';
import { LESSONS } from '../../services/course/content';
import type { PlanTask, TaskId } from '../../services/day/dayPlan';
import type { StudyRequest } from '../../services/study/queue';
import { spacing, useColors, SERIF_FONT } from '../../theme';
import { lessonTitle } from '../course/labels';
import { clock } from '../prayer/format';
import { ADHKAR_OF, type DayPlanData } from './useDayPlan';

export interface DayActions {
  openAdhkar: (category: AdhkarCategoryId) => void;
  study: (request: StudyRequest) => void;
  openLesson: (id: string) => void;
  openCourse: () => void;
  continueReading: () => void;
}

/** Rough minutes, so a task never feels bigger than it is. */
function minutes(id: TaskId, data: DayPlanData): number {
  if (id === 'adhkarSleep') return 4;
  if (id in ADHKAR_OF) return 6;
  if (id === 'hifzNew') return data.newCount * 2;
  if (id === 'course') return 4;
  return Math.max(1, id === 'reviewRecent' ? data.due.recent : data.due.old);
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
  const { t, language, surahName } = useTranslation();
  return (id: TaskId, data: DayPlanData): string => {
    const adhkar = data.adhkar[id];
    if (adhkar) return t('day.adhkarCount', { done: adhkar.done, total: adhkar.total });
    if (id === 'hifzNew') {
      return data.newFrom
        ? t('day.newFrom', {
            surah: surahName(SURAH_INDEX[data.newFrom.surah - 1]),
            n: data.newCount,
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
    return count > 0 ? t('day.ayahsDue', { n: count }) : t('day.nothingDue');
  };
}

/**
 * "Now": the one thing to do at this moment, with one button. Learning that
 * belongs to a later prayer can be started early; adhkar keep their times.
 */
export function NowCard({ data, actions }: { data: DayPlanData; actions: DayActions }) {
  const { t } = useTranslation();
  const colors = useColors();
  const detail = useDetail();
  const task = data.plan.now;

  if (!task) {
    return (
      <View style={[styles.now, { backgroundColor: colors.surface }]}>
        <Text style={[styles.kicker, { color: colors.accent }]}>{t('day.now')}</Text>
        <Text style={[styles.nowTitle, { color: colors.textPrimary }]}>{t('day.allDone')}</Text>
        <Text style={[styles.nowDetail, { color: colors.textSecondary }]}>
          {t('day.allDoneHint')}
        </Text>
        <Pressable
          onPress={actions.continueReading}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.start,
            { backgroundColor: colors.textPrimary },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.startText, { color: colors.background }]}>
            {t('home.continueReading')}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.now, { backgroundColor: colors.surface }]}>
      <Text style={[styles.kicker, { color: colors.accent }]}>
        {task.early
          ? t('day.early', { name: t(`prayer.${task.prayer}`) })
          : t('day.nowAfter', { name: t(`prayer.${task.prayer}`) })}
      </Text>
      <View style={styles.nowHead}>
        <Text style={[styles.nowTitle, { color: colors.textPrimary }]}>
          {t(`day.task.${task.id}` as TranslationKey)}
        </Text>
        <Text style={[styles.minutes, { color: colors.textSecondary }]}>
          {t('day.minutes', { n: minutes(task.id, data) })}
        </Text>
      </View>
      <Text style={[styles.nowDetail, { color: colors.textSecondary }]} numberOfLines={2}>
        {detail(task.id, data)}
      </Text>
      <Pressable
        onPress={() => run(task.id, data, actions)}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.start,
          { backgroundColor: colors.textPrimary },
          pressed && styles.pressed,
        ]}
      >
        <Feather name="play" size={16} color={colors.background} />
        <Text style={[styles.startText, { color: colors.background }]}>{t('day.start')}</Text>
      </Pressable>
      <Text style={[styles.noPressure, { color: colors.textSecondary }]}>
        {t('day.noPressure')}
      </Text>
    </View>
  );
}

const STATE_ICON: Record<PlanTask['state'], 'check' | 'circle' | 'minus' | 'clock'> = {
  done: 'check',
  empty: 'minus',
  todo: 'circle',
  missed: 'minus',
  upcoming: 'clock',
};

/** The day at a glance: five prayers, each with its few tasks; tap any to do it. */
export function DayTimeline({ data, actions }: { data: DayPlanData; actions: DayActions }) {
  const { t } = useTranslation();
  const colors = useColors();
  const detail = useDetail();

  return (
    <View style={[styles.timeline, { backgroundColor: colors.surface }]}>
      {data.plan.slots.map((slot, index) => {
        const current = slot.prayer === data.plan.current;
        return (
          <View
            key={slot.prayer}
            style={[
              styles.slot,
              index > 0 && {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderColor: colors.divider,
              },
            ]}
          >
            <View style={styles.slotHead}>
              <Text
                style={[styles.slotName, { color: current ? colors.accent : colors.textPrimary }]}
              >
                {t(`prayer.${slot.prayer}`)}
              </Text>
              <Text style={[styles.slotTime, { color: colors.textSecondary }]}>
                {data.approximate ? '≈ ' : ''}
                {clock(slot.at)}
              </Text>
            </View>
            {slot.tasks.map((task) => {
              const finished = task.state === 'done' || task.state === 'empty';
              const quiet = finished || task.state === 'missed';
              const tappable = task.state !== 'missed' && task.state !== 'empty';
              return (
                <Pressable
                  key={task.id}
                  onPress={tappable ? () => run(task.id, data, actions) : undefined}
                  disabled={!tappable}
                  accessibilityRole="button"
                  accessibilityState={{ checked: finished, disabled: !tappable }}
                  style={({ pressed }) => [styles.task, pressed && styles.pressed]}
                >
                  <Feather
                    name={STATE_ICON[task.state]}
                    size={15}
                    color={finished ? colors.accent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.taskTitle,
                      { color: quiet ? colors.textSecondary : colors.textPrimary },
                    ]}
                    numberOfLines={2}
                  >
                    {t(`day.task.${task.id}` as TranslationKey)}
                  </Text>
                  <Text
                    style={[styles.taskDetail, { color: colors.textSecondary }]}
                    numberOfLines={2}
                  >
                    {task.state === 'missed' ? t('day.missed') : detail(task.id, data)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  now: { borderRadius: 24, padding: spacing.lg, rowGap: 6 },
  kicker: { fontSize: 13, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  nowHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.sm,
  },
  nowTitle: { fontFamily: SERIF_FONT, fontSize: 24, lineHeight: 30, flexShrink: 1 },
  minutes: { fontSize: 15 },
  nowDetail: { fontSize: 16, lineHeight: 22 },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    minHeight: 54,
    borderRadius: 18,
    marginTop: spacing.sm,
  },
  startText: { fontSize: 17, fontWeight: '700' },
  noPressure: { fontSize: 13, textAlign: 'center', marginTop: 2 },
  timeline: { borderRadius: 24, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  slot: { paddingVertical: spacing.sm, rowGap: 2 },
  slotHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  slotName: { fontSize: 16, fontWeight: '700' },
  slotTime: { fontSize: 14, fontVariant: ['tabular-nums'] },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 36,
    paddingVertical: 2,
  },
  taskTitle: { fontSize: 15, flexShrink: 1 },
  taskDetail: { fontSize: 14, flexGrow: 1, flexShrink: 0, maxWidth: '45%', textAlign: 'right' },
});
