/**
 * Is there a newer APK? CI publishes `version.json` ({ build, sha }) next to
 * the APK on the latest-apk release and bakes the same build number into the
 * app (EXPO_PUBLIC_BUILD_NUMBER). Pure functions; the fetch is in useUpdate.
 */

export const APK_URL =
  'https://github.com/Nukesul/noor-quran/releases/download/latest-apk/NoorQuran.apk';
export const VERSION_URL =
  'https://github.com/Nukesul/noor-quran/releases/download/latest-apk/version.json';

export function ownBuild(value: string | undefined): number | null {
  const number = Number(value);
  return value && Number.isInteger(number) && number > 0 ? number : null;
}

/** The server's build number when it is newer than this one, else null. */
export function newerBuild(own: number | null, remote: unknown): number | null {
  if (own === null || typeof remote !== 'object' || remote === null) return null;
  const build = (remote as { build?: unknown }).build;
  return typeof build === 'number' && build > own ? build : null;
}
