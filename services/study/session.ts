/**
 * A study session as a value: the queue of item ids, where we are, and what
 * was answered. Every answer returns a new value, so undo is just keeping the
 * previous one.
 *
 * "Again" puts the item at the end of this session: it comes back before the
 * session ends. "Remember" moves on.
 */
export interface Session {
  readonly queue: readonly string[];
  readonly position: number;
}

export type Answer = 'remember' | 'again';

export function createSession(ids: readonly string[]): Session {
  return { queue: [...ids], position: 0 };
}

export function current(session: Session): string | null {
  return session.queue[session.position] ?? null;
}

export function isFinished(session: Session): boolean {
  return session.position >= session.queue.length;
}

export function answer(session: Session, value: Answer): Session {
  const id = current(session);
  if (id === null) return session;
  if (value === 'remember') return { ...session, position: session.position + 1 };
  return { queue: [...session.queue, id], position: session.position + 1 };
}

/** What was studied, each item once however often it came back. */
export function studied(session: Session): string[] {
  return [...new Set(session.queue)];
}
