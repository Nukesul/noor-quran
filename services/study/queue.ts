/**
 * What can be studied, named by the id its progress is stored under:
 *  "2:255"               one ayah
 *  "dua:2:201-201"       a supplication from the Quran (a range of ayahs)
 *  "text:<id>"           an own text
 *  "h:bukhari:80:6405"   a short hadith (collection, book, number)
 */
export type StudyRef =
  | { kind: 'ayahs'; id: string; surah: number; from: number; to: number }
  | {
      kind: 'hadith';
      id: string;
      collection: 'bukhari' | 'muslim' | 'abudawud';
      book: number;
      number: number;
    }
  | { kind: 'text'; id: string; textId: string };

const HADITH_COLLECTIONS = ['bukhari', 'muslim', 'abudawud'] as const;

export function hadithStudyId(collection: string, book: number, number: number): string {
  return `h:${collection}:${book}:${number}`;
}

/** The reference behind a progress id, or null for one that no longer exists. */
export function refFromId(id: string, textIds: readonly string[]): StudyRef | null {
  let m = /^(\d+):(\d+)$/.exec(id);
  if (m) return { kind: 'ayahs', id, surah: Number(m[1]), from: Number(m[2]), to: Number(m[2]) };

  m = /^dua:(\d+):(\d+)-(\d+)$/.exec(id);
  if (m) return { kind: 'ayahs', id, surah: Number(m[1]), from: Number(m[2]), to: Number(m[3]) };

  m = /^h:(\w+):(\d+):(\d+)$/.exec(id);
  if (m) {
    const collection = HADITH_COLLECTIONS.find((item) => item === m?.[1]);
    if (!collection) return null;
    return { kind: 'hadith', id, collection, book: Number(m[2]), number: Number(m[3]) };
  }

  m = /^text:(.+)$/.exec(id);
  if (m && textIds.includes(m[1])) return { kind: 'text', id, textId: m[1] };

  return null;
}

export interface AyahRange {
  surah: number;
  from: number;
  to: number;
}

/**
 * The ayahs behind these ids, neighbours joined: 1:2 and 1:3 are 1:2–3.
 * Null when anything else is among them, which has no place in the Quran to name.
 */
export function rangesOf(ids: readonly string[]): AyahRange[] | null {
  const places: AyahRange[] = [];
  for (const id of ids) {
    const ref = refFromId(id, []);
    if (ref?.kind !== 'ayahs') return null;
    places.push({ surah: ref.surah, from: ref.from, to: ref.to });
  }
  places.sort((a, b) => a.surah - b.surah || a.from - b.from);
  const ranges: AyahRange[] = [];
  for (const place of places) {
    const last = ranges[ranges.length - 1];
    if (last && last.surah === place.surah && place.from <= last.to + 1) {
      last.to = Math.max(last.to, place.to);
    } else ranges.push(place);
  }
  return ranges;
}

/** What "Начать" or "Учить" asked for. */
export type StudyRequest =
  | { kind: 'surah'; surah: number; versesCount: number; newCount: number; fromAyah?: number }
  | { kind: 'item'; id: string }
  /** New ayahs only, for the day plan's "new" task. */
  | { kind: 'new'; surah: number; versesCount: number; newCount: number; fromAyah?: number }
  /** Due reviews only: all, recent (intervals of 1–3 days) or old (longer). */
  | { kind: 'review'; scope: 'all' | 'recent' | 'old' };

interface Entry {
  dueDay: number;
  stage?: number;
}

/** Same as RECENT_MAX_STAGE in services/day/dayPlan.ts. */
const RECENT_MAX_STAGE = 1;

/**
 * The ids of one session: everything due today, of every kind, oldest first —
 * then what was asked for (new ayahs of a surah, or one item).
 */
export function buildStudyQueue(
  progress: Readonly<Record<string, Entry>>,
  request: StudyRequest,
  today: number,
  textIds: readonly string[],
): string[] {
  // Same rule as isDue in services/hifz/schedule.ts.
  const due = Object.keys(progress)
    .filter((id) => progress[id].dueDay <= today && refFromId(id, textIds) !== null)
    .sort((a, b) => progress[a].dueDay - progress[b].dueDay);

  if (request.kind === 'review') {
    if (request.scope === 'all') return due;
    return due.filter((id) =>
      request.scope === 'recent'
        ? (progress[id].stage ?? 0) <= RECENT_MAX_STAGE
        : (progress[id].stage ?? 0) > RECENT_MAX_STAGE,
    );
  }
  const fresh = (surah: number, versesCount: number, from: number, count: number) => {
    const ids: string[] = [];
    for (let ayah = from; ayah <= versesCount && ids.length < count; ayah++) {
      const id = `${surah}:${ayah}`;
      if (!progress[id]) ids.push(id);
    }
    return ids;
  };
  if (request.kind === 'new') {
    const from = Math.max(1, request.fromAyah ?? 1);
    return fresh(request.surah, request.versesCount, from, request.newCount);
  }

  const extra: string[] = [];
  if (request.kind === 'surah') {
    const start = Math.max(1, request.fromAyah ?? 1);
    for (let ayah = start; ayah <= request.versesCount && extra.length < request.newCount; ayah++) {
      const id = `${request.surah}:${ayah}`;
      if (!progress[id]) extra.push(id);
    }
  } else if (!due.includes(request.id)) {
    extra.push(request.id);
  }

  return [...due, ...extra];
}
