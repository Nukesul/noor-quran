import { Directory, File, Paths } from 'expo-file-system';

import { timedRecordingUrl } from '../quran/wordTiming';
import { audioFileName } from './packs';

export const offlineSupported = true;

/** The same recording word timings were made on, kept in the app's own folder. */
function folder(): Directory {
  return new Directory(Paths.document, 'audio', 'alafasy128');
}

export function localAyahUri(surah: number, ayah: number): string | null {
  try {
    const file = new File(folder(), audioFileName(surah, ayah));
    return file.exists ? file.uri : null;
  } catch {
    return null;
  }
}

/** Where to play an ayah from: the phone when it is downloaded, the internet otherwise. */
export function ayahSource(surah: number, ayah: number): string {
  return localAyahUri(surah, ayah) ?? timedRecordingUrl(surah, ayah);
}

export function countDownloaded(list: readonly { surah: number; ayah: number }[]): number {
  return list.filter(({ surah, ayah }) => localAyahUri(surah, ayah) !== null).length;
}

/** Downloads what is missing, one file at a time; stops early when `stopped()` says so. */
export async function downloadAyahs(
  list: readonly { surah: number; ayah: number }[],
  onProgress: (done: number) => void,
  stopped: () => boolean,
): Promise<{ failed: number }> {
  const dir = folder();
  dir.create({ intermediates: true, idempotent: true });
  let done = 0;
  let failed = 0;
  for (const { surah, ayah } of list) {
    if (stopped()) break;
    const file = new File(dir, audioFileName(surah, ayah));
    if (!file.exists) {
      try {
        await File.downloadFileAsync(timedRecordingUrl(surah, ayah), file);
      } catch {
        failed += 1;
      }
    }
    done += 1;
    onProgress(done);
  }
  return { failed };
}

export function deleteDownloaded(): void {
  try {
    const dir = folder();
    if (dir.exists) dir.delete();
  } catch {
    // Nothing to delete.
  }
}
