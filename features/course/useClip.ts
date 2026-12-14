import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { clipWindow, fadeVolume, type ClipWindow } from '../../services/audio/clipWindow';
import { LOAD_TIMEOUT_MS } from '../../services/audio/recitation';
import type { CourseAyah } from '../../services/course/engine';
import { timedRecordingUrl } from '../../services/quran/wordTiming';

/** A piece of Alafasy's recording of one ayah: a word, a few words, or all of it. */
export interface Clip {
  surah: number;
  ayah: number;
  startMs?: number;
  endMs?: number;
}

/** Words `from`…`to` of an ayah, as a clip. */
export function wordsClip(ayah: CourseAyah, from: number, to = from): Clip {
  const timings = ayah.timings;
  if (!timings?.[from] || !timings[to]) return { surah: ayah.surah, ayah: ayah.ayah };
  return { surah: ayah.surah, ayah: ayah.ayah, startMs: timings[from][0], endMs: timings[to][1] };
}

export interface ClipPlayer {
  clip: Clip | null;
  /** Position in the ayah recording, ms. */
  ms: number;
  failed: boolean;
  play: (clip: Clip) => void;
  stop: () => void;
}

export function useClip(): ClipPlayer {
  const player = useAudioPlayer(null, { updateInterval: 30 });
  const status = useAudioPlayerStatus(player);
  const [clip, setClip] = useState<Clip | null>(null);
  const [failed, setFailed] = useState(false);
  const loadedUrl = useRef<string | null>(null);
  const pendingStart = useRef<number | null>(null);
  const windowRef = useRef<ClipWindow>({ fromMs: 0, toMs: undefined });

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }, []);

  const play = useCallback(
    (next: Clip) => {
      setFailed(false);
      setClip(next);
      const url = timedRecordingUrl(next.surah, next.ayah);
      // A little before the word, fading in: no click, no cut-off breath.
      const window = clipWindow(next.startMs, next.endMs);
      windowRef.current = window;
      const start = window.fromMs / 1000;
      try {
        player.volume = 0;
        if (loadedUrl.current !== url) {
          loadedUrl.current = url;
          pendingStart.current = start;
          player.replace(url);
        } else {
          void player.seekTo(start).then(() => player.play());
        }
      } catch {
        setFailed(true);
        setClip(null);
      }
    },
    [player],
  );

  // A new recording: seek and play once it is loaded (duration changes with it).
  useEffect(() => {
    if (!status.isLoaded || pendingStart.current === null) return;
    const start = pendingStart.current;
    pendingStart.current = null;
    void player.seekTo(start).then(() => player.play());
  }, [status.isLoaded, status.duration, player]);

  // Not loaded in time: offline. The lesson goes on without sound.
  useEffect(() => {
    if (!clip || status.isLoaded) return;
    const timer = setTimeout(() => {
      setFailed(true);
      setClip(null);
      loadedUrl.current = null;
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [clip, status.isLoaded]);

  const ms = status.currentTime * 1000;
  useEffect(() => {
    if (!clip || !status.playing) return;
    const window = windowRef.current;
    if (window.toMs !== undefined && ms >= window.toMs) {
      player.pause();
      setClip(null);
      return;
    }
    player.volume = fadeVolume(window, ms);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms]);

  useEffect(() => {
    if (status.didJustFinish) setClip(null);
  }, [status.didJustFinish]);

  const stop = useCallback(() => {
    setClip(null);
    try {
      player.pause();
    } catch {
      // Nothing loaded.
    }
  }, [player]);

  return { clip, ms, failed, play, stop };
}
