import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SURAH_INDEX } from '../../constants/surahIndex';
import type { AdhkarCategoryId } from '../../constants/adhkar';
import { useTranslation, type TranslationKey } from '../../locales';
import { LESSONS } from '../../services/course/content';
import type { PlanTask, TaskId } from '../../services/day/dayPlan';
import type { StudyRequest } from '../../services/study/queue';

import { Rise, Tap } from '../../components/motion';
import { PrayerGlyph } from '../../components/PrayerGlyph';
import { spacing, type, useColors } from '../../theme';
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
 * "Now", without a card: the one thing to do at this moment in large letters,
 * one button, and under it the day as five prayer circles — a tick where all
 * is done, gold on the prayer of now. Tapping a circle shows that prayer's
 * tasks; tapping it again hides them. Learning that belongs to a later prayer
 * can be started early; adhkar keep their times.
 */
export function NowBlock({ data, actions }: { data: DayPlanData; actions: DayActions }) {
  const { t } = useTranslation();
  const colors = useColors();
  const detail = useDetail();
  const [chosen, setChosen] = useState<string | null>(null);
  const task = data.plan.now;

  const title = task ? t(`day.task.${task.id}` as TranslationKey) : t('day.allDone');
  const line = task
    ? // Isolated, so an Arabic lesson title does not turn the whole line right-to-left.
      `\u2066${detail(task.id, data)}\u2069  ·  ${t('day.minutes', { n: minutes(task.id, data) })}`
    : t('day.allDoneHint');

  const counted = (slot: DayPlanData['plan']['slots'][number]) =>
    // Adhkar whose time has passed are not counted against the day.
    slot.tasks.filter((item) => item.state !== 'empty' && item.state !== 'missed');
  const selected = data.plan.slots.find((slot) => slot.prayer === chosen);

  return (
    <View style={styles.block}>
      <Rise index={0}>
        <Text style={[type.heading, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[type.small, styles.line, { color: colors.textSecondary }]} numberOfLines={1}>
          {line}
        </Text>
      </Rise>
      <Rise index={1}>
        <Tap
          onPress={task ? () => run(task.id, data, actions) : actions.continueReading}
          accessibilityRole="button"
          haptic="confirm"
          glow="rgba(255,255,255,0.55)"
          radius={28}
          style={[styles.start, { backgroundColor: colors.accent }]}
        >
          <Feather name={task ? 'play' : 'book-open'} size={18} color={colors.onAccent} />
          <Text style={[type.body, styles.startText, { color: colors.onAccent }]}>
            {task ? t('day.start') : t('home.continueReading')}
          </Text>
        </Tap>
      </Rise>
      <Rise index={2} style={styles.beads}>
        {data.plan.slots.map((slot) => {
          const tasks = counted(slot);
          const done = tasks.length > 0 && tasks.every((item) => item.state === 'done');
          const now = slot.prayer === data.plan.current;
          const missed = slot.tasks.some((item) => item.state === 'missed') && !done;
          const open = slot.prayer === chosen;
          return (
            <Tap
              key={slot.prayer}
              onPress={() => setChosen(open ? null : slot.prayer)}
              haptic="select"
              accessibilityRole="button"
              accessibilityState={{ selected: open }}
              accessibilityLabel={`${t(`prayer.${slot.prayer}`)} ${
                tasks.filter((item) => item.state === 'done').length
              }/${tasks.length}`}
              glow={now ? 'rgba(255,255,255,0.6)' : colors.accentSoft}
              radius={24}
              sink={0.9}
              style={styles.beadCell}
            >
              {/* Each circle says which prayer it is; "now" is a gold ring, not a filled
                  yellow disc, so the row reads as calm marks rather than buttons in a game. */}
              <View
                style={[
                  styles.bead,
                  done && !now ? { backgroundColor: colors.accentSoft } : null,
                  now && { borderWidth: 2, borderColor: colors.highlight },
                  open && !now && { borderWidth: 2, borderColor: colors.textSecondary },
                ]}
              >
                {done && !now ? (
                  <Feather name="check" size={22} color={colors.accent} />
                ) : (
                  <View style={missed && styles.quiet}>
                    <PrayerGlyph
                      name={slot.prayer}
                      size={22}
                      color={now ? colors.textPrimary : colors.textSecondary}
                    />
                  </View>
                )}
              </View>
              <Text
                style={[type.caption, { color: now ? colors.textPrimary : colors.textSecondary }]}
                numberOfLines={1}
              >
                {t(`prayer.${slot.prayer}`)}
              </Text>
            </Tap>
          );
        })}
      </Rise>
      {selected && (
        <Rise key={selected.prayer} distance={8} style={styles.tasks}>
          <Text style={[type.small, styles.strong, { color: colors.textSecondary }]}>
            {t(`prayer.${selected.prayer}`)}
          </Text>
          {selected.tasks.every((item) => item.state === 'empty') && (
            <Text style={[type.small, { color: colors.textSecondary }]}>{t('day.free')}</Text>
          )}
          {selected.tasks
            .filter((item) => item.state !== 'empty')
            .map((item) => {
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { rowGap: spacing.md },
  line: { marginTop: 2, writingDirection: 'ltr', textAlign: 'left' },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 10,
    minHeight: 56,
    borderRadius: 28,
  },
  startText: { fontWeight: '600' },
  beads: { flexDirection: 'row', justifyContent: 'space-between' },
  beadCell: { alignItems: 'center', rowGap: 4, flex: 1 },
  bead: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quiet: { opacity: 0.45 },
  tasks: { rowGap: 2 },
  strong: { fontWeight: '600' },
  task: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.sm, minHeight: 48 },
  taskTitle: { flex: 1 },
  taskDetail: { flexShrink: 1, maxWidth: '50%', textAlign: 'right' },
});
