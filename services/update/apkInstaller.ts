import { Directory, File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';

import type { Release } from './update';

function folder(): Directory {
  return new Directory(Paths.cache, 'update');
}

function apk(build: number): File {
  return new File(folder(), `NoorQuran-${build}.apk`);
}

/** Only a complete file gets this name, so its presence is enough. */
export function isDownloaded(build: number): boolean {
  try {
    return apk(build).exists;
  } catch {
    return false;
  }
}

/** Removes the downloads of other versions: each is some 60 MB. */
export function clearOthers(build: number | null) {
  try {
    const dir = folder();
    if (!dir.exists) return;
    for (const item of dir.list()) {
      if (build === null || item.name !== `NoorQuran-${build}.apk`) item.delete();
    }
  } catch {
    // The system clears the cache by itself in the end.
  }
}

/** Rejects once the signal is aborted; never settles otherwise. */
function aborted(signal: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    const stop = () => reject(new Error('cancelled'));
    if (signal.aborted) stop();
    else signal.addEventListener('abort', stop, { once: true });
  });
}

/** Downloads the release; throws when it is cut short, cancelled or not what was announced. */
export async function downloadApk(
  release: Release,
  onProgress: (share: number) => void,
  signal: AbortSignal,
): Promise<void> {
  folder().create({ intermediates: true, idempotent: true });
  clearOthers(null);
  const part = new File(folder(), `${release.build}.part`);
  let expected = release.size;
  const download = File.createDownloadTask(release.url, part, {
    signal,
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (expected === null && totalBytes > 0) expected = totalBytes;
      if (expected !== null) onProgress(Math.min(1, bytesWritten / expected));
    },
  }).downloadAsync();
  // Cancelled between two reads, expo-file-system 57 stops but never answers.
  await Promise.race([download, aborted(signal)]);
  if (!part.exists || (expected !== null && part.size !== expected)) {
    throw new Error('incomplete download');
  }
  await part.move(apk(release.build));
}

const FLAG_GRANT_READ_URI_PERMISSION = 1;

/**
 * Hands the file to Android's own installer. It asks the person, checks that
 * the signature is the same as this app's, and keeps the data. The first time
 * it also asks to allow installs from here.
 */
export async function installApk(build: number): Promise<void> {
  await startActivityAsync('android.intent.action.VIEW', {
    data: apk(build).contentUri,
    type: 'application/vnd.android.package-archive',
    flags: FLAG_GRANT_READ_URI_PERMISSION,
  });
}
