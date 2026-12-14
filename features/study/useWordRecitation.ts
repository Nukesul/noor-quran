import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { clipWindow, fadeVolume } from '../../services/audio/clipWindow';
import { LOAD_TIMEOUT_MS } from '../../services/audio/recitation';
import { timedRecordingUrl } from '../../services/quran/wordTiming';

export interface WordPlaying {
  /** Index into `ayahs`. */
  ayah: number;
  /** Word sounding now, when timings are known. */
  word: number | null;
}

export interface WordRecitation {
  playing: WordPlaying | null;
  failed: boolean;
  /** All ayahs one after another, lighting each word as it sounds. */
  playAll: () => void;
  /** One word alone — when its timing is known. */
  playWord: (ayah: number, word: number) => void;
  stop: () => void;
}

type Mode = { kind: 'all'; ayah: number } | { kind: 'word'; ayah: number; word: number };

/**
 * Alafasy's recording of each ayah (the one the word timings were measured
 * on), played whole or word by word.
 */
export function useWordRecitation(
  surah: number,
  ayahs: readonly number[],
  timings: readonly ([number, number][] | null)[],
): WordRecitation {
  const player = useAudioPlayer(null, { updateInterval: 30 });
  const status = useAudioPlayerStatus(player);
  const [mode, setMode] = useState<Mode | null>(null);
  const [failed, setFailed] = useState(false);
  const loadedUrl = useRef<string | null>(null);
  const pendingSeek = useRef<number | null>(null);
  const key = `${surah}:${ayahs.join(',')}`;

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }, []);

  useEffect(() => {
    setMode(null);
    setFailed(false);
    try {
      player.pause();
    } catch {
      // Nothing loaded yet.
    }
  }, [key, player]);

  // Load the ayah the current mode needs, then seek and play.
  useEffect(() => {
    if (!mode) return;
    const url = timedRecordingUrl(surah, ayahs[mode.ayah]);
    const word = mode.kind === 'word' ? timings[mode.ayah]?.[mode.word] : undefined;
    const start = clipWindow(word?.[0], word?.[1]).fromMs;
    try {
      player.volume = 0;
      if (loadedUrl.current !== url) {
        loadedUrl.current = url;
        pendingSeek.current = start;
        player.replace(url);
      } else {
        void player.seekTo(start / 1000).then(() => player.play());
      }
    } catch {
      setFailed(true);
      setMode(null);
    }
    // `ayahs` and `timings` are stood for by `key` and the mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, surah, player]);

  useEffect(() => {
    if (!status.isLoaded || pendingSeek.current === null) return;
    const start = pendingSeek.current;
    pendingSeek.current = null;
    void player.seekTo(start / 1000).then(() => player.play());
  }, [status.isLoaded, player]);

  // Not loaded in time: offline or the host is down. Study goes on silently.
  useEffect(() => {
    if (!mode || status.isLoaded) return;
    const timer = setTimeout(() => {
      setFailed(true);
      setMode(null);
      loadedUrl.current = null;
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [mode, status.isLoaded]);

  // Soft in and out; a single word stops a little after its end.
  const ms = status.currentTime * 1000;
  useEffect(() => {
    if (!mode || !status.playing) return;
    const word = mode.kind === 'word' ? timings[mode.ayah]?.[mode.word] : undefined;
    const window = clipWindow(word?.[0], word?.[1]);
    if (window.toMs !== undefined && ms >= window.toMs) {
      player.pause();
      setMode(null);
      return;
    }
    player.volume = fadeVolume(window, ms);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms]);

  // The whole run: the next ayah after each one ends.
  useEffect(() => {
    if (!status.didJustFinish || !mode) return;
    if (mode.kind === 'all' && mode.ayah + 1 < ayahs.length)
      setMode({ kind: 'all', ayah: mode.ayah + 1 });
    else setMode(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.didJustFinish]);

  let word: number | null = null;
  if (mode?.kind === 'word') word = mode.word;
  else if (mode?.kind === 'all' && status.playing) {
    const found = timings[mode.ayah]?.findIndex(([start, end]) => ms >= start && ms < end);
    word = found !== undefined && found >= 0 ? found : null;
  }

  const playAll = useCallback(() => {
    if (ayahs.length === 0) return;
    setFailed(false);
    setMode({ kind: 'all', ayah: 0 });
  }, [ayahs.length]);

  const playWord = useCallback(
    (ayah: number, index: number) => {
      if (!timings[ayah]?.[index]) return;
      setFailed(false);
      setMode({ kind: 'word', ayah, word: index });
    },
    [timings],
  );

  const stop = useCallback(() => {
    setMode(null);
    try {
      player.pause();
    } catch {
      // Already released.
    }
  }, [player]);

  return { playing: mode ? { ayah: mode.ayah, word } : null, failed, playAll, playWord, stop };
}
