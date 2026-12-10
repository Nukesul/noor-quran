/**
 * Where per-ayah recitations come from, tried in order.
 *
 * PROTOTYPE: the reciter (Mishary Alafasy) and the hosts are a working choice,
 * not a cleared one. Rights vary by reciter and host, so both need confirming
 * before this ships outside testing. The second host is a fallback for when the
 * first does not answer.
 */
export const RECITATION_URLS: ReadonlyArray<(surah: number, ayah: number) => string> = [
  (surah, ayah) => `https://verses.quran.com/Alafasy/mp3/${pad(surah)}${pad(ayah)}.mp3`,
  (surah, ayah) => `https://everyayah.com/data/Alafasy_128kbps/${pad(surah)}${pad(ayah)}.mp3`,
];

/** How long a source gets to load before the next one is tried. */
export const LOAD_TIMEOUT_MS = 8000;

/** Speeds offered, slowest first. 1 is the default. */
export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;

function pad(n: number): string {
  return String(n).padStart(3, '0');
}
