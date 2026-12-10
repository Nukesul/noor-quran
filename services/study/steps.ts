/**
 * The steps of one item. A short item is a single step. A long one (Ayat
 * al-Kursi, a long supplication) is learned the classic way inside the same
 * card: a part, the next part, both joined, the next part, all joined… The last
 * step is the whole text — only that one is rated into the schedule.
 */
export interface StudyStep {
  /** Indexes of the parts shown in this step. */
  parts: number[];
  whole: boolean;
}

/** Items with more Arabic words than this are learned in parts. */
export const LONG_ITEM_WORDS = 14;

export function stepsFor(partCount: number): StudyStep[] {
  if (partCount <= 1) return [{ parts: [0], whole: true }];
  const steps: StudyStep[] = [];
  for (let part = 0; part < partCount; part++) {
    steps.push({ parts: [part], whole: false });
    if (part >= 1) {
      steps.push({
        parts: Array.from({ length: part + 1 }, (_, index) => index),
        whole: part === partCount - 1,
      });
    }
  }
  return steps;
}
