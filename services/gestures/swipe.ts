/** Share of the width a card must travel to be swiped away. */
export const SWIPE_FRACTION = 0.3;
/** Speed (points per ms) that counts as a flick. */
export const FLICK_VELOCITY = 0.8;

/**
 * Where a dragged card ends up when the finger lifts: off to a side, or back
 * to the middle. A fast flick goes even if short; a flick back against the
 * drag means the person changed their mind.
 */
export function swipeOutcome(dx: number, vx: number, width: number): 'left' | 'right' | 'back' {
  const far = Math.abs(dx) > width * SWIPE_FRACTION;
  const flick = Math.abs(vx) > FLICK_VELOCITY && Math.sign(vx) === Math.sign(dx);
  const against = Math.abs(vx) > FLICK_VELOCITY && Math.sign(vx) !== Math.sign(dx);
  if (against || !(far || flick) || dx === 0) return 'back';
  return dx > 0 ? 'right' : 'left';
}

/** The card to open on: the first not yet done, or the first when all are. */
export function firstUnfinished(done: readonly boolean[]): number {
  const index = done.indexOf(false);
  return index < 0 ? 0 : index;
}
