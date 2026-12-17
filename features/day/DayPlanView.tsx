import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SURAH_INDEX } from '../../constants/surahIndex';
import type { AdhkarCategoryId } from '../../constants/adhkar';
import { useTranslation, type TranslationKey } from '../../locales';
import { LESSONS } from '../../services/course/content';
import type { PlanTask, TaskId } from '../../services/day/dayPlan';
import type { StudyRequest } from '../../services/study/queue';
import { SERIF_FONT, SERIF_SEMI, spacing, useColors } from '../../theme';
import { lessonTitle } from '../course/labels';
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

/**
 * The day as five prayer tabs instead of a long list: a tick when a prayer's
 * tasks are all done, a dot on the current one. Only the tasks of the chosen prayer are shown —
 * the current one to begin with — so the screen never asks for everything at once.
 */
export function DayBeads({
  data,
  actions,
  streak = 0,
}: {
  data: DayPlanData;
  actions: DayActions;
  streak?: number;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const detail = useDetail();
  const [chosen, setChosen] = useState<string | null>(null);
  const counted = (slot: DayPlanData['plan']['slots'][number]) =>
    // Adhkar whose time has passed are not counted against the day: no red marks for what is gone.
    slot.tasks.filter((task) => task.state !== 'empty' && task.state !== 'missed');
  const total = data.plan.slots.reduce((sum, slot) => sum + counted(slot).length, 0);
  const done = data.plan.slots.reduce(
    (sum, slot) => sum + counted(slot).filter((task) => task.state === 'done').length,
    0,
  );
  const selectedPrayer = chosen ?? data.plan.current;
  const selected = data.plan.slots.find((slot) => slot.prayer === selectedPrayer);

  return (
    <View style={[styles.beadsCard, { backgroundColor: colors.surface }]}>
      <View style={styles.beadsHead}>
        <View style={styles.beadsTitleBox}>
          <Text style={[styles.beadsTitle, { color: colors.textPrimary }]}>{t('day.today')}</Text>
          {streak >= 2 && (
            <View style={[styles.streak, { backgroundColor: colors.background }]}>
              <Feather name="zap" size={12} color={colors.accent} />
              <Text style={[styles.streakText, { color: colors.accent }]}>
                {t('day.streak', { n: streak })}
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.beadsCount, { color: colors.textSecondary }]}>
          {t('day.doneOf', { done, total })}
        </Text>
      </View>
      <View style={styles.beads}>
        {data.plan.slots.map((slot) => {
          const tasks = counted(slot);
          const finished = tasks.filter((task) => task.state === 'done').length;
          const isSelected = slot.prayer === selectedPrayer;
          return (
            <Pressable
              key={slot.prayer}
              onPress={() => setChosen(slot.prayer)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${t(`prayer.${slot.prayer}`)} ${finished}/${tasks.length}`}
              style={({ pressed }) => [styles.bead, pressed && styles.pressed]}
            >
              <View
                style={[
                  styles.chip,
                  isSelected
                    ? { backgroundColor: colors.textPrimary }
                    : { backgroundColor: colors.background },
                  slot.prayer === data.plan.current &&
                    !isSelected && { borderWidth: 1.5, borderColor: colors.accent },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: isSelected ? colors.background : colors.textPrimary },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {t(`prayer.${slot.prayer}`)}
                </Text>
                {tasks.length > 0 && finished === tasks.length && (
                  <View style={[styles.chipDone, { backgroundColor: colors.accent }]}>
                    <Feather name="check" size={10} color="#FFFFFF" />
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
      {selected && (
        <View style={[styles.beadTasks, { borderColor: colors.divider }]}>
          {selected.tasks.every((task) => task.state === 'empty') && (
            <Text style={[styles.free, { color: colors.textSecondary }]}>{t('day.free')}</Text>
          )}
          {selected.tasks
            .filter((task) => task.state !== 'empty')
            .map((task) => {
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  beadsCard: { borderRadius: 24, padding: spacing.md, rowGap: spacing.sm, marginTop: spacing.md },
  beadsHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: spacing.xs,
  },
  beadsTitle: { fontFamily: SERIF_SEMI, fontSize: 19 },
  beadsTitleBox: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.xs },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  streakText: { fontSize: 12, fontWeight: '700' },
  beadsCount: { fontSize: 14 },
  beads: { flexDirection: 'row', columnGap: 6 },
  bead: { flex: 1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 4,
    minHeight: 38,
    borderRadius: 19,
    paddingHorizontal: 3,
  },
  chipDone: {
    position: 'absolute',
    top: -3,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontSize: 12.5, fontWeight: '600', flexShrink: 1 },
  free: { fontSize: 14, paddingVertical: spacing.sm },
  beadTasks: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  pressed: { opacity: 0.7 },
  now: { borderRadius: 24, padding: spacing.lg, rowGap: 6 },
  kicker: { fontSize: 14, fontWeight: '600' },
  nowHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.sm,
  },
  nowTitle: { fontFamily: SERIF_FONT, fontSize: 23, lineHeight: 29, flexShrink: 1 },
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
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 36,
    paddingVertical: 2,
  },
  taskTitle: { fontSize: 15, flex: 1 },
  taskDetail: { fontSize: 14, flexShrink: 1, maxWidth: '50%', textAlign: 'right' },
});
