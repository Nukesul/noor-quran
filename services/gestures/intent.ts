/**
 * What a finished touch meant, from how far it moved.
 *
 * One touch is one thing: a tap, a swipe down, or a swipe to a side — never
 * two at once, so a quick swipe down in the tasbih cannot also count as a tap.
 * A diagonal is not guessed at; it does nothing.
 */
export type GestureIntent = 'tap' | 'down' | 'left' | 'right' | 'none';

/** Movement under this many points is still a tap (a finger is never perfectly still). */
export const TAP_SLOP = 10;
/** Distance a swipe must travel along its axis. */
export const SWIPE_DISTANCE = 30;
/** How much stronger the main axis must be than the other one. */
export const AXIS_RATIO = 1.5;

export function classifyGesture({ dx, dy }: { dx: number; dy: number }): GestureIntent {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < TAP_SLOP && ay < TAP_SLOP) return 'tap';
  if (ax >= SWIPE_DISTANCE && ax >= ay * AXIS_RATIO) return dx < 0 ? 'left' : 'right';
  if (dy >= SWIPE_DISTANCE && ay >= ax * AXIS_RATIO) return 'down';
  return 'none';
}

/** While the finger moves: is this clearly a sideways gesture yet? Used to take over from scrolling. */
export function isHorizontalIntent(dx: number, dy: number): boolean {
  return Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * AXIS_RATIO;
}
