import { timedRecordingUrl } from '../quran/wordTiming';

/** The web version streams: the browser keeps its own cache. */
export const offlineSupported = false;

export function localAyahUri(_surah: number, _ayah: number): string | null {
  return null;
}

export function ayahSource(surah: number, ayah: number): string {
  return timedRecordingUrl(surah, ayah);
}

export function countDownloaded(_list: readonly { surah: number; ayah: number }[]): number {
  return 0;
}

export async function downloadAyahs(
  list: readonly { surah: number; ayah: number }[],
  _onProgress: (done: number) => void,
  _stopped: () => boolean,
): Promise<{ failed: number }> {
  return { failed: list.length };
}

export function deleteDownloaded(): void {}
