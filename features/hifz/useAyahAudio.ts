import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Where a recitation comes from, tried in order.
 *
 * PROTOTYPE: reciter (Mishary Alafasy) and hosts are a working choice, not a
 * cleared one. Rights vary by reciter and by host, so both need confirming
 * before this ships to anyone outside testing. The second host is a fallback in
 * case the first does not answer.
 */
const AUDIO_URLS: ReadonlyArray<(surah: number, ayah: number) => string> = [
  (surah, ayah) => `https://verses.quran.com/Alafasy/mp3/${pad(surah)}${pad(ayah)}.mp3`,
  (surah, ayah) => `https://everyayah.com/data/Alafasy_128kbps/${pad(surah)}${pad(ayah)}.mp3`,
];

/** How long a source gets to start before the next one is tried. */
const LOAD_TIMEOUT_MS = 8000;

function pad(n: number): string {
  return String(n).padStart(3, '0');
}

export interface AyahAudio {
  isPlaying: boolean;
  /** True once the current ayah has played to the end at least once. */
  hasFinished: boolean;
  /** How many times the current ayah has played to the end. */
  playCount: number;
  /** No source answered. The card must stay completable without sound. */
  failed: boolean;
  /** Plays from the start. Waits for the audio to load if it has not yet. */
  play: () => void;
  stop: () => void;
}

/**
 * One player for the whole session, pointed at whichever ayah is on screen.
 *
 * Failure is a normal state here, not an exception: the phone may be offline
 * or a host may be down. The hook reports it and the screen carries on.
 */
export function useAyahAudio(surahNumber: number, ayahNumber: number): AyahAudio {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);

  const [sourceIndex, setSourceIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [playCount, setPlayCount] = useState(0);

  // Set when play() is asked for before the audio has loaded.
  const playWhenLoaded = useRef(false);

  useEffect(() => {
    // Plays through the silent switch on iOS; harmless on Android.
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }, []);

  // New ayah: start again from the first source.
  useEffect(() => {
    setSourceIndex(0);
    setFailed(false);
    setPlayCount(0);
    playWhenLoaded.current = false;
  }, [surahNumber, ayahNumber]);

  // Point the player at the current source.
  useEffect(() => {
    const url = AUDIO_URLS[sourceIndex]?.(surahNumber, ayahNumber);
    if (!url) return;

    try {
      player.replace(url);
    } catch {
      setFailed(true);
    }
  }, [player, surahNumber, ayahNumber, sourceIndex]);

  // A source that never loads is treated as failed after a while.
  useEffect(() => {
    if (status.isLoaded || failed) return;

    const timer = setTimeout(() => {
      if (sourceIndex + 1 < AUDIO_URLS.length) setSourceIndex(sourceIndex + 1);
      else setFailed(true);
    }, LOAD_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [status.isLoaded, failed, sourceIndex, surahNumber, ayahNumber]);

  useEffect(() => {
    if (status.isLoaded && playWhenLoaded.current) {
      playWhenLoaded.current = false;
      player.play();
    }
  }, [status.isLoaded, player]);

  useEffect(() => {
    if (status.didJustFinish) setPlayCount((count) => count + 1);
  }, [status.didJustFinish]);

  const play = useCallback(() => {
    if (failed) return;

    if (!player.isLoaded) {
      playWhenLoaded.current = true;
      return;
    }

    void player.seekTo(0).then(() => player.play());
  }, [player, failed]);

  const stop = useCallback(() => {
    playWhenLoaded.current = false;
    try {
      player.pause();
    } catch {
      // Already released.
    }
  }, [player]);

  return { isPlaying: status.playing, hasFinished: playCount > 0, playCount, failed, play, stop };
}
