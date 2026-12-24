/**
 * Is there a newer APK, and what is in it? CI publishes `version.json` next to
 * the APK on the latest-apk release (scripts/release/version-json.mjs) and
 * bakes the same build number into the app (EXPO_PUBLIC_BUILD_NUMBER).
 * Pure functions; the state and the download are in updateStore.
 */

const RELEASES = 'https://github.com/Nukesul/noor-quran/releases/download/';
export const APK_URL = `${RELEASES}latest-apk/NoorQuran.apk`;
export const VERSION_URL = `${RELEASES}latest-apk/version.json`;

export interface Release {
  build: number;
  /** "1.0.66" */
  version: string;
  /** Where this very build is, unlike APK_URL, which moves to the next one. */
  url: string;
  /** Bytes; null when the server did not say. */
  size: number | null;
  /** What is new, by language. */
  notes: Readonly<Record<string, readonly string[]>>;
}

export function ownBuild(value: string | undefined): number | null {
  const number = Number(value);
  return value && Number.isInteger(number) && number > 0 ? number : null;
}

/** "1.0.0" and build 66 → "1.0.66": the last number is the build's. Same as in app.config.js. */
export function versionName(base: string, build: number | null): string {
  return build === null ? base : base.replace(/\d+$/, String(build));
}

function notesOf(value: unknown): Release['notes'] {
  if (typeof value !== 'object' || value === null) return {};
  const notes: Record<string, string[]> = {};
  for (const [language, lines] of Object.entries(value)) {
    if (!Array.isArray(lines)) continue;
    notes[language] = lines.filter((line): line is string => typeof line === 'string');
  }
  return notes;
}

/** What version.json says, or null when it is not one. */
export function parseRelease(remote: unknown): Release | null {
  if (typeof remote !== 'object' || remote === null) return null;
  const { build, version, url, size, notes } = remote as Record<string, unknown>;
  if (typeof build !== 'number' || !Number.isInteger(build) || build <= 0) return null;
  return {
    build,
    version: typeof version === 'string' ? version : String(build),
    // The app installs what is behind this address: only this project's own releases.
    url: typeof url === 'string' && url.startsWith(RELEASES) && !url.includes('..') ? url : APK_URL,
    size: typeof size === 'number' && size > 0 ? size : null,
    notes: notesOf(notes),
  };
}

/** The server's release when it is newer than this build, else null. */
export function newerRelease(own: number | null, remote: unknown): Release | null {
  const release = parseRelease(remote);
  return own !== null && release !== null && release.build > own ? release : null;
}
