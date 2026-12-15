import { useEffect, useMemo, useState } from 'react';

import { ADHKAR_CATEGORIES, type AdhkarCategoryId } from '../../constants/adhkar';
import { SURAH_INDEX } from '../../constants/surahIndex';
import { loadAdhkarDay, countKey, type AdhkarDay } from '../../services/adhkar/adhkarProgress';
import { LESSONS } from '../../services/course/content';
import { nextLesson } from '../../services/course/engine';
import {
  buildDayPlan,
  currentSurahForNew,
  hifzStatus,
  type DayPlan,
  type Prayer,
  type TaskId,
  type TaskStatus,
} from '../../services/day/dayPlan';
import { useAssignment } from '../../services/day/planStore';
import type { HifzProgressMap } from '../../services/hifz/hifzStorage';
import { DEFAULT_NEW_PER_SESSION } from '../../services/hifz/queue';
import { dayNumber, isDue } from '../../services/hifz/schedule';
import { useNow, usePrayerState } from '../../services/prayer/prayerStore';
import { dayTimes } from '../../services/prayer/prayerTimes';
import { useCourseProgress, useLastLessonDay } from '../course/courseStore';

/** Same surahs the memorization tab offers, in its order. */
export const PLAN_SURAHS: readonly number[] = [1, 114, 113, 112, 111, 110, 109, 108, 107, 106, 105];

export const ADHKAR_OF: Partial<Record<TaskId, AdhkarCategoryId>> = {
  adhkarMorning: 'morning',
  adhkarEvening: 'evening',
  adhkarSleep: 'sleep',
};

/** Without a city: rough clock times, shown as approximate. */
function clockTimes(now: Date): Record<Prayer, Date> {
  const at = (hour: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour);
  return { fajr: at(5), dhuhr: at(12), asr: at(15), maghrib: at(18), isha: at(20) };
}

export interface DayPlanData {
  plan: DayPlan;
  now: Date;
  /** Times are rough: no city yet. */
  approximate: boolean;
  adhkar: Partial<Record<TaskId, { done: number; total: number }>>;
  newFrom: { surah: number; versesCount: number } | null;
  newCount: number;
  due: { recent: number; old: number };
  lessonId: string | null;
}

/** Everything the Home plan shows, recomputed as time passes and things get done. */
export function useDayPlan(progress: HifzProgressMap): DayPlanData {
  const now = useNow(30_000);
  const prayer = usePrayerState();
  const assignment = useAssignment();
  const lessonDay = useLastLessonDay();
  const course = useCourseProgress();
  const today = dayNumber(now);
  const [adhkarDay, setAdhkarDay] = useState<AdhkarDay | null>(null);

  // Adhkar counts are written by the adhkar screen: read them again as time ticks.
  useEffect(() => {
    let alive = true;
    void loadAdhkarDay(today).then((day) => alive && setAdhkarDay(day));
    return () => {
      alive = false;
    };
  }, [today, now]);

  return useMemo(() => {
    const times = prayer?.place ? dayTimes(prayer.place, now, prayer.settings) : clockTimes(now);
    const adhkar: DayPlanData['adhkar'] = {};
    const statuses: Record<string, TaskStatus> = { ...hifzStatus(progress, today) };
    for (const [task, categoryId] of Object.entries(ADHKAR_OF)) {
      const category = ADHKAR_CATEGORIES.find((item) => item.id === categoryId)!;
      const done = category.items.filter(
        (item) => (adhkarDay?.counts[countKey(category.id, item.id)] ?? 0) >= item.count,
      ).length;
      adhkar[task as TaskId] = { done, total: category.items.length };
      statuses[task] = done === category.items.length ? 'done' : 'todo';
    }
    const lesson = course ? nextLesson(course, LESSONS) : null;
    statuses.course = lessonDay === today ? 'done' : lesson ? 'todo' : 'empty';

    const surahs = PLAN_SURAHS.map((number) => ({
      number,
      versesCount: SURAH_INDEX[number - 1].versesCount,
    }));
    const newFrom = currentSurahForNew(progress, surahs);
    if (!newFrom && statuses.hifzNew === 'todo') statuses.hifzNew = 'empty';

    const due = { recent: 0, old: 0 };
    for (const entry of Object.values(progress)) {
      if (!isDue(entry, today) || entry.lastRatedDay === today) continue;
      if (entry.stage <= 1) due.recent += 1;
      else due.old += 1;
    }

    return {
      plan: buildDayPlan(times, now, statuses, assignment),
      now,
      approximate: !prayer?.place,
      adhkar,
      newFrom,
      newCount: DEFAULT_NEW_PER_SESSION,
      due,
      lessonId: lesson?.id ?? null,
    };
  }, [prayer, now, progress, today, adhkarDay, course, lessonDay, assignment]);
}
