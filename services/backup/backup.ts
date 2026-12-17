/**
 * A backup of everything the learner made: progress, plans, settings,
 * bookmarks. Downloaded caches (surahs, hadiths, timings, transliteration)
 * are left out — they come back from the network by themselves.
 *
 * Pure functions only; reading and writing storage and files is done by the screen.
 */

const APP = 'noor-quran';
const VERSION = 1;
/** Keys of this app: the current style, and two older ones still used by some settings. */
const PREFIXES = ['noorquran.', 'noor-quran:', '@noorquran/'];
const CACHES = [
  'noorquran.surahCache.',
  'noorquran.hadith.v1:',
  'noorquran.timing.',
  'noorquran.translit.',
];

export function isUserData(key: string): boolean {
  return (
    PREFIXES.some((prefix) => key.startsWith(prefix)) &&
    !CACHES.some((cache) => key.startsWith(cache))
  );
}

export function makeBackup(
  entries: readonly (readonly [string, string | null])[],
  now: Date,
): string {
  const data: Record<string, string> = {};
  for (const [key, value] of entries) if (isUserData(key) && value !== null) data[key] = value;
  return JSON.stringify({ app: APP, version: VERSION, savedAt: now.toISOString(), data });
}

export type BackupError = 'notBackup' | 'newerVersion';

export function readBackup(
  text: string,
): { entries: [string, string][]; savedAt: string } | { error: BackupError } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: 'notBackup' };
  }
  if (typeof parsed !== 'object' || parsed === null) return { error: 'notBackup' };
  const file = parsed as { app?: unknown; version?: unknown; savedAt?: unknown; data?: unknown };
  if (file.app !== APP || typeof file.data !== 'object' || file.data === null)
    return { error: 'notBackup' };
  if (typeof file.version !== 'number' || file.version > VERSION) return { error: 'newerVersion' };
  const entries = Object.entries(file.data as Record<string, unknown>).filter(
    (entry): entry is [string, string] => isUserData(entry[0]) && typeof entry[1] === 'string',
  );
  return { entries, savedAt: typeof file.savedAt === 'string' ? file.savedAt : '' };
}

export function backupFileName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `noor-quran-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}
