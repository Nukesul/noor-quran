import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SURAH_INDEX } from '../../constants/surahIndex';
import type { AdhkarCategoryId } from '../../constants/adhkar';
import { useTranslation, type TranslationKey } from '../../locales';
import { LESSONS } from '../../services/course/content';
import type { PlanTask, TaskId } from '../../services/day/dayPlan';
import type { StudyRequest } from '../../services/study/queue';
import Svg, { Circle, Path } from 'react-native-svg';

import { PrayerGlyph } from '../../components/PrayerGlyph';
import { SERIF_FONT, SERIF_SEMI, spacing, useColors, useTheme } from '../../theme';
import { lessonTitle } from '../course/labels';
import { useRaised } from '../prayer/NextPrayerCard';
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
 * The "now" card's colours: deep green on a plain page; on the sky, the same
 * glass as the other cards with a green button, so the sky stays the picture.
 */
function useNowPalette() {
  const { isDark, glass } = useTheme();
  const colors = useColors();
  if (glass) {
    return {
      bg: colors.surface,
      edge: colors.divider,
      ink: colors.textPrimary,
      soft: colors.textSecondary,
      mark: colors.accent,
      button: colors.accent,
      buttonInk: colors.onAccent,
    };
  }
  return {
    bg: isDark ? '#253B2D' : '#3E6B4B',
    edge: 'transparent',
    ink: '#F5F2E9',
    soft: 'rgba(245,242,233,0.72)',
    mark: '#F5F2E9',
    button: '#F1EEE4',
    buttonInk: '#21382A',
  };
}

/** A string of prayer beads, drawn: the sign of dhikr on the "now" card. */
function Beads({ color }: { color: string }) {
  const beads = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 13) * Math.PI * 2 - Math.PI / 2 + 0.24;
    return { x: 22 + Math.cos(a) * 13, y: 20 + Math.sin(a) * 13 };
  });
  return (
    <Svg width={44} height={48} viewBox="0 0 44 48">
      {beads.map((bead, i) => (
        <Circle
          key={i}
          cx={bead.x}
          cy={bead.y}
          r={3}
          fill="none"
          stroke={color}
          strokeWidth={1.8}
        />
      ))}
      <Path d="M22 33 L22 40" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path
        d="M18.5 46 L22 40 L25.5 46"
        stroke={color}
        strokeWidth={1.8}
        fill="none"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** A soft arch on the right of the green card, like a mihrab seen in the mist. */
function Arch({ color }: { color: string }) {
  return (
    <Svg width={150} height={190} viewBox="0 0 150 190" style={styles.arch} pointerEvents="none">
      <Path
        d="M20 190 L20 92 C20 54 52 34 75 6 C98 34 130 54 130 92 L130 190"
        fill="none"
        stroke={color}
        strokeWidth={2}
        opacity={0.16}
      />
      <Path
        d="M40 190 L40 98 C40 72 60 56 75 36 C90 56 110 72 110 98 L110 190"
        fill={color}
        opacity={0.06}
      />
    </Svg>
  );
}

/**
 * "Now": the one thing to do at this moment, with one button. Learning that
 * belongs to a later prayer can be started early; adhkar keep their times.
 */
export function NowCard({ data, actions }: { data: DayPlanData; actions: DayActions }) {
  const { t } = useTranslation();
  const p = useNowPalette();
  const detail = useDetail();
  const task = data.plan.now;

  const kicker = !task
    ? t('day.now')
    : task.early
      ? t('day.early', { name: t(`prayer.${task.prayer}`) })
      : t('day.nowAfter', { name: t(`prayer.${task.prayer}`) });
  const title = task ? t(`day.task.${task.id}` as TranslationKey) : t('day.allDone');
  const line = task
    ? // Isolated, so an Arabic lesson title does not turn the whole line right-to-left.
      `\u2066${detail(task.id, data)}\u2069  ·  ${t('day.minutes', { n: minutes(task.id, data) })}`
    : t('day.allDoneHint');

  return (
    <View
      style={[
        styles.now,
        { backgroundColor: p.bg, borderColor: p.edge, borderWidth: StyleSheet.hairlineWidth },
      ]}
    >
      <Arch color={p.mark} />
      <View style={styles.nowHead}>
        <Beads color={p.mark} />
        <View style={styles.nowText}>
          <Text style={[styles.kicker, { color: p.soft }]}>{kicker}</Text>
          <Text style={[styles.nowTitle, { color: p.ink }]}>{title}</Text>
          <Text style={[styles.nowDetail, { color: p.soft }]} numberOfLines={2}>
            {line}
          </Text>
        </View>
      </View>
      <Pressable
        onPress={task ? () => run(task.id, data, actions) : actions.continueReading}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.start,
          { backgroundColor: p.button },
          pressed && styles.pressed,
        ]}
      >
        {task && <Feather name="play" size={16} color={p.buttonInk} />}
        <Text style={[styles.startText, { color: p.buttonInk }]}>
          {task ? t('day.start') : t('home.continueReading')}
        </Text>
      </Pressable>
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
  const raised = useRaised();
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
    <View style={[styles.beadsCard, raised]}>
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
                    ? { backgroundColor: colors.accent }
                    : { backgroundColor: colors.background },
                  slot.prayer === data.plan.current &&
                    !isSelected && { borderWidth: 1.5, borderColor: colors.accent },
                ]}
              >
                <PrayerGlyph
                  name={slot.prayer}
                  size={20}
                  color={isSelected ? colors.onAccent : colors.accent}
                />
                <Text
                  style={[
                    styles.chipText,
                    { color: isSelected ? colors.onAccent : colors.textPrimary },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  maxFontSizeMultiplier={1.2}
                >
                  {t(`prayer.${slot.prayer}`)}
                </Text>
                {tasks.length > 0 && finished === tasks.length && (
                  <View
                    style={[
                      styles.chipDone,
                      { backgroundColor: colors.accent, borderColor: raised.backgroundColor },
                    ]}
                  >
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
  beadsCard: { borderRadius: 26, padding: 20, rowGap: spacing.md },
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
    alignItems: 'center',
    justifyContent: 'center',
    rowGap: 3,
    minHeight: 58,
    borderRadius: 18,
    paddingHorizontal: 2,
  },
  chipDone: {
    position: 'absolute',
    top: -3,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  free: { fontSize: 14, paddingVertical: spacing.sm },
  beadTasks: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  pressed: { opacity: 0.7 },
  now: { borderRadius: 26, padding: 20, rowGap: 18, overflow: 'hidden' },
  arch: { position: 'absolute', right: -24, bottom: -20 },
  kicker: { fontSize: 13, fontWeight: '600' },
  nowHead: { flexDirection: 'row', alignItems: 'center', columnGap: spacing.md },
  nowText: { flex: 1, rowGap: 2 },
  nowTitle: { fontFamily: SERIF_FONT, fontSize: 23, lineHeight: 29 },
  nowDetail: { fontSize: 14, lineHeight: 20, writingDirection: 'ltr', textAlign: 'left' },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    minHeight: 52,
    borderRadius: 26,
  },
  startText: { fontSize: 17, fontWeight: '700' },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: spacing.sm,
    minHeight: 36,
    paddingVertical: 2,
  },
  taskTitle: { fontSize: 15, flex: 1, minWidth: '38%' },
  taskDetail: { fontSize: 14, flexShrink: 1, maxWidth: '60%', textAlign: 'right' },
});
