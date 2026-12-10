import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { LOAD_TIMEOUT_MS, RECITATION_URLS } from '../../services/audio/recitation';

export interface AyahSequence {
  /** Index into `ayahs` of the ayah sounding now, or null when silent. */
  playing: number | null;
  /** No source answered — offline or the host is down. Study goes on without sound. */
  failed: boolean;
  play: () => void;
  stop: () => void;
}

/**
 * Plays a run of ayahs one after another, reporting which one sounds, so the
 * screen can light it. Tries the next recitation host when one does not load.
 */
export function useAyahSequence(surah: number, ayahs: readonly number[]): AyahSequence {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [index, setIndex] = useState<number | null>(null);
  const [host, setHost] = useState(0);
  const [failed, setFailed] = useState(false);
  const key = `${surah}:${ayahs.join(',')}`;
  const wantPlay = useRef(false);

  useEffect(() => {
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }, []);

  // A new item starts silent and from the first host.
  useEffect(() => {
    wantPlay.current = false;
    setIndex(null);
    setHost(0);
    setFailed(false);
    try {
      player.pause();
    } catch {
      // Not loaded yet.
    }
  }, [key, player]);

  // Point the player at the ayah that should sound.
  useEffect(() => {
    if (index === null) return;
    const ayah = ayahs[index];
    const url = RECITATION_URLS[host]?.(surah, ayah);
    if (!url) {
      setFailed(true);
      setIndex(null);
      return;
    }
    try {
      wantPlay.current = true;
      player.replace(url);
    } catch {
      setFailed(true);
      setIndex(null);
    }
    // `ayahs` is stood for by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, host, key, player, surah]);

  useEffect(() => {
    if (status.isLoaded && wantPlay.current) {
      wantPlay.current = false;
      player.play();
    }
  }, [status.isLoaded, player]);

  // A host that does not load in time: the next one, then give up quietly.
  useEffect(() => {
    if (index === null || status.isLoaded || failed) return;
    const timer = setTimeout(() => {
      if (host + 1 < RECITATION_URLS.length) setHost(host + 1);
      else {
        setFailed(true);
        setIndex(null);
      }
    }, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [index, status.isLoaded, failed, host]);

  // One ayah ends: the next one, or silence after the last.
  useEffect(() => {
    if (!status.didJustFinish || index === null) return;
    setIndex(index + 1 < ayahs.length ? index + 1 : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.didJustFinish]);

  const play = useCallback(() => {
    if (ayahs.length === 0) return;
    setFailed(false);
    setIndex((current) => {
      if (current === 0) {
        // Already on the first ayah: start it over.
        void player.seekTo(0).then(() => player.play());
        return 0;
      }
      return 0;
    });
  }, [ayahs.length, player]);

  const stop = useCallback(() => {
    wantPlay.current = false;
    setIndex(null);
    try {
      player.pause();
    } catch {
      // Already released.
    }
  }, [player]);

  return { playing: index, failed, play, stop };
}
