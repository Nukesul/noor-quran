import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { clipWindow, fadeVolume } from '../../services/audio/clipWindow';
import { LOAD_TIMEOUT_MS } from '../../services/audio/recitation';
import { ayahSource } from '../../services/offline/offlineAudio';
import { pauseAfter, type Clip } from '../../services/study/learn';

export interface WordPlaying {
  /** Index into `ayahs`. */
  ayah: number;
  /** Word sounding now, when timings are known. */
  word: number | null;
  /** Which time of how many it is being said. */
  pass: number;
  passes: number;
  /** The reciter is silent: your turn to repeat aloud. */
  turn: boolean;
}

export interface WordRecitation {
  playing: WordPlaying | null;
  failed: boolean;
  /** These stretches one after another, `passes` times, with a pause to repeat after each. */
  play: (clips: readonly Clip[], passes: number) => void;
  /** One word alone — when its timing is known. */
  playWord: (ayah: number, word: number) => void;
  stop: () => void;
}

interface Mode {
  clips: readonly Clip[];
  at: number;
  pass: number;
  passes: number;
  turn: boolean;
  /** Set when a single word is played. */
  word?: number;
}

/**
 * Alafasy's recording of each ayah (the one the word timings were measured
 * on): whole, in part or word by word, as many times as asked.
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
  /** The stretch has been heard sounding, so its end may be believed. */
  const sounding = useRef(false);
  /** When this pass began to sound: the pause after it is as long. */
  const passStart = useRef(0);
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

  const clip = mode && !mode.turn ? mode.clips[mode.at] : undefined;

  // Load the ayah the current stretch needs, then seek and play.
  useEffect(() => {
    if (!clip) return;
    const url = ayahSource(surah, ayahs[clip.ayah]);
    const start = clipWindow(clip.fromMs, clip.toMs).fromMs;
    sounding.current = false;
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
    // `ayahs` is stood for by `key`; every new mode starts its stretch anew.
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

  /** The end of a stretch: the next one, or a pause and the next pass, or silence. */
  const advance = () => {
    if (!mode || mode.turn || !sounding.current) return;
    sounding.current = false;
    if (mode.at + 1 < mode.clips.length) setMode({ ...mode, at: mode.at + 1 });
    else if (mode.pass < mode.passes) setMode({ ...mode, turn: true });
    else setMode(null);
  };

  // Soft in and out; a part or a word stops a little after its end.
  const ms = status.currentTime * 1000;
  useEffect(() => {
    if (!mode || !clip || !status.playing) return;
    const window = clipWindow(clip.fromMs, clip.toMs);
    if (window.toMs !== undefined && ms >= window.toMs) {
      if (!sounding.current) return;
      player.pause();
      advance();
      return;
    }
    if (!sounding.current) {
      sounding.current = true;
      if (mode.at === 0) passStart.current = Date.now();
    }
    player.volume = fadeVolume(window, ms);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, status.playing]);

  useEffect(() => {
    if (status.didJustFinish) advance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.didJustFinish]);

  // Your turn: as long as it took the reciter, and a little more.
  useEffect(() => {
    if (!mode?.turn) return;
    const timer = setTimeout(
      () => setMode({ ...mode, at: 0, pass: mode.pass + 1, turn: false }),
      pauseAfter(Date.now() - passStart.current),
    );
    return () => clearTimeout(timer);
  }, [mode]);

  let word: number | null = null;
  if (mode?.word !== undefined) word = mode.word;
  else if (clip && status.playing) {
    const found = timings[clip.ayah]?.findIndex(([start, end]) => ms >= start && ms < end);
    word = found !== undefined && found >= 0 ? found : null;
  }

  const play = useCallback((clips: readonly Clip[], passes: number) => {
    if (clips.length === 0) return;
    setFailed(false);
    setMode({ clips, at: 0, pass: 1, passes, turn: false });
  }, []);

  const playWord = useCallback(
    (ayah: number, index: number) => {
      const time = timings[ayah]?.[index];
      if (!time) return;
      setFailed(false);
      const clips = [{ ayah, fromMs: time[0], toMs: time[1] }];
      setMode({ clips, at: 0, pass: 1, passes: 1, turn: false, word: index });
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

  return {
    playing: mode
      ? {
          ayah: mode.clips[mode.at].ayah,
          word,
          pass: mode.pass,
          passes: mode.passes,
          turn: mode.turn,
        }
      : null,
    failed,
    play,
    playWord,
    stop,
  };
}
