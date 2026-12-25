/** Where the phone cannot tell when it is free: a part of a frame, the rest is for the screen. */
const PIECE_MS = 10;

/** Waits until nothing else is to be done, and gives a way to ask whether that is still so. */
const whenFree = (): Promise<() => boolean> =>
  new Promise((resolve) => {
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback((deadline) => resolve(() => deadline.timeRemaining() > 0));
      return;
    }
    setTimeout(() => {
      const end = performance.now() + PIECE_MS;
      resolve(() => performance.now() < end);
    }, 0);
  });

/**
 * Goes through thousands of texts without holding up the screen: works while
 * the phone is free, and gives way at once to a finger or a key.
 */
export async function inPieces<T>(items: Iterable<T>, work: (item: T) => void): Promise<void> {
  let isFree = await whenFree();
  for (const item of items) {
    if (!isFree()) isFree = await whenFree();
    work(item);
  }
}
